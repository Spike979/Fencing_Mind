import { speechCacheKey, userText } from '../warmup-plan.ts'
import factory from './factory.json' with {type:'json'}
import physical from './physical.json' with {type:'json'}
import { narration, type Profile } from './narration.ts'
import { access } from './storage.ts'

export const rate = 22050
export const countText = 'Trzy… Dwa… Jeden.'
const settings = 'matcha-pl-edge-v2/f5/int8-sdp0.667/ode2/voc-fp32/ort1.30/wasm1/t0.8-speed0.8/43-16-12/trz-v2/pcm16-22050'
export function clipKey(text:string,count=false,profile?:Profile) {
  const config=profile && !count
    ? settings.replace('speed0.8','B-v1')+JSON.stringify([profile,narration(text,profile)])
    : settings + (count ? '/align-v1' : '/raw')
  return speechCacheKey(text,'male_voxcpm_2',config)
}

export function pcmOf(wav:ArrayBuffer, count=false) {
  if (wav.byteLength<=44 || wav.byteLength%2) throw Error('Niepełny WAV')
  const h = new DataView(wav)
  const u = (n:number) => h.getUint32(n,true)
  if (u(0)!==0x46464952 || u(4)!==wav.byteLength-8 || u(8)!==0x45564157 ||
    u(12)!==0x20746d66 || u(16)!==16 || u(20)!==65537 || u(24)!==rate ||
    u(28)!==rate*2 || u(32)!==1048578 || u(36)!==0x61746164 || u(40)!==wav.byteLength-44)
    throw Error('Nieprawidłowy format nagrania')
  const pcm = new Int16Array(wav,44)
  if (!pcm.some(x=>Math.abs(x)>32)) throw Error('Brak mowy')
  if (count && (pcm.length!==3*rate || ![0,1,2].every(i=>
    pcm.subarray(i*rate,(i+1)*rate).some(x=>Math.abs(x)>327)))) throw Error('Wadliwe odliczanie')
  return pcm
}

export const asset = (file:string) => import.meta.env.BASE_URL+'r08/'+file
let worker:Worker | undefined
let idle:ReturnType<typeof setTimeout> | undefined
function release() {
  worker?.terminate()
  worker = undefined
}
export type Phase = 'modelRead'|'download'|'initialize'|'synthesis'
export type Progress = (message:string,phase?:Phase)=>void
export const library:Readonly<Record<string,string>> = factory
const physicalLibrary=new Map(Object.entries(physical).map(([text,id])=>[clipKey(text,false,'physical'),id]))
export const factoryId=(key:string)=>physicalLibrary.get(key)??library[key]
export function validated(cached:Clip|undefined,key:string,count:boolean) {
  if (!cached?.id || !(cached.wav instanceof ArrayBuffer)) return
  if (cached.id.startsWith('factory:') && cached.id!=='factory:'+factoryId(key)) return
  try { return {id:cached.id,pcm:pcmOf(cached.wav,count),fresh:false} }
  catch { return }
}

export async function downloadClip(key:string,count:boolean,signal:AbortSignal) {
  const name=factoryId(key)
  const response=await fetch(asset('clips/'+name+'.wav'),{signal})
  if (!response.ok) throw Error('Brak nagrania. Sprawdź połączenie z aplikacją i ponów próbę.')
  const wav=await response.arrayBuffer()
  const pcm=pcmOf(wav,count)
  const id='factory:'+name
  await access('clips',key,{wav,id},signal)
  return {id,pcm,fresh:false}
}
function generate(text:string,count:boolean,signal:AbortSignal,progress:Progress,profile?:Profile) {
  signal.throwIfAborted()
  clearTimeout(idle)
  if (!worker) progress('Przygotowuję syntezator','initialize')
  worker ??= new Worker(asset('voice.js'))
  const active = worker
  let stop:()=>void
  return new Promise<ArrayBuffer>((resolve,reject)=>{
    const fail = (error:Error) => { release(); reject(error) }
    stop = () => fail(signal.reason)
    signal.addEventListener('abort',stop,{once:true})
    active.onerror = () => fail(Error('Brak silnika mowy. Sprawdź połączenie.'))
    active.onmessage = ({data}) => {
      if (data.progress) progress(data.progress,data.phase)
      else if (data.error) fail(Error(data.error))
      else resolve(data.wav)
    }
    active.postMessage({text,count,profile:profile&&!count?narration(text,profile):undefined})
  }).finally(()=>{
    signal.removeEventListener('abort',stop)
    active.onmessage = active.onerror = null
    if (worker === active) idle = setTimeout(release,120000)
  })
}

export type Clip = {wav:ArrayBuffer; id:string}
type Source = typeof generate
async function load(text:string,count:boolean,signal:AbortSignal,progress:Progress,source:Source,profile?:Profile) {
  if (!userText(text)) throw Error('Uzupełnij tekst wypowiedzi.')
  const key = clipKey(text,count,profile)
  const cached = await access<Clip>('clips',key,undefined,signal)
  const hit=validated(cached,key,count)
  if (hit) return hit
  if (factoryId(key) && source===generate) return downloadClip(key,count,signal)
  let wav:ArrayBuffer | undefined
  for (let attempt=0;attempt<(count?2:1);attempt++) {
    try {
      const bytes = await source(text,count,signal,progress,profile)
      pcmOf(bytes,count)
      wav = bytes
      break
    } catch (error) {
      signal.throwIfAborted()
      if (!count) throw error
    }
  }
  wav ??= await (await fetch(asset('count-safe.wav'),{signal})).arrayBuffer()
  const pcm = pcmOf(wav,count)
  const id = crypto.getRandomValues(new Uint32Array(4)).join('-')
  signal.throwIfAborted()
  progress('Zapisuję wypowiedź')
  await access('clips',key,{wav,id})
  return {id,pcm,fresh:true}
}

let queue = Promise.resolve()
export function recording(text:string,count:boolean,signal:AbortSignal,progress:Progress,source:Source=generate,profile?:Profile) {
  const job = queue.then(()=>load(text,count,signal,progress,source,profile))
  queue = job.then(()=>{},()=>{})
  return job
}
