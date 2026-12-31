import { asset, rate, type Progress } from './speech.ts'
import { toneLength, type Track } from './timeline.ts'
import { access } from './storage.ts'

export type Levels = {voice:number; music:number; bed:'bed0'|'bed1'|'bed2'|'bed3'; enabled:boolean}
export function levels(input:Partial<Levels>,mental:boolean):Levels {
  const valid = (value:unknown,fallback:number) =>
    typeof value==='number' && value>=0 && value<=1 ? value : fallback
  return {voice:valid(input.voice,.7),music:valid(input.music,.4),
    enabled:typeof input.enabled==='boolean'?input.enabled:true,
    bed:mental ? input.bed==='bed3'?'bed3':'bed1' : input.bed==='bed2'?'bed2':'bed0'}
}

export async function bedOf(name:Levels['bed'],signal:AbortSignal) {
  const key = 'bed-v1-'+name
  const size = {bed0:6144044,bed1:6144044,bed2:1455344,bed3:1461614}[name]
  const length = size===6144044 ? 32*rate : (size-44)/2
  const cached = await access<Float32Array>('clips',key,undefined,signal)
  if (cached instanceof Float32Array && Math.abs(cached.length-length)<=10) return cached
  const response = await fetch(asset(name+'.wav'),{signal})
  if (!response.ok) throw Error('Brak podkładu muzycznego. Sprawdź połączenie.')
  const context = new OfflineAudioContext(1,1,rate)
  const bytes = await response.arrayBuffer()
  if (bytes.byteLength!==size) throw Error('Niepełny plik muzyczny.')
  const audio = await context.decodeAudioData(bytes)
  const bed = audio.getChannelData(0)
  if (Math.abs(bed.length-length)>10) throw Error('Niepełny podkład muzyczny.')
  await access('clips',key,bed,signal)
  return bed
}

export function header(n:number) {
  const words = new Uint32Array([0x46464952,n*2+36,0x45564157,0x20746d66,16,65537,rate,rate*2,1048578,0x61746164,n*2])
  return words.buffer
}
const tone = Int16Array.from({length:toneLength},(_,i)=>
  Math.round(11500*Math.sin(i*2*Math.PI*880/rate)*Math.min(1,i/180,(toneLength-i)/350)))

export function duck(i:number,previousEnd:number,nextStart:number,hold:number) {
  return i>=hold ? .22 : .22+.78*Math.min(1,Math.max(0,(i-previousEnd)/rate),Math.max(0,(nextStart-i)/(rate*.25)))
}
export function loop(bed:Float32Array,i:number) {
  const period = bed.length-rate
  const j = i%period
  return j<rate ? bed[j]*j/rate+bed[j+period]*(1-j/rate) : bed[j]
}

// R06 method B. Build immutable slices, never allocate a program-length Float32Array.
export async function mix(track:Track,clips:Map<string,Int16Array>,count:Int16Array|undefined,
  levels:Levels,bed:Float32Array|undefined,signal:AbortSignal,progress:Progress) {
  const chunks:BlobPart[] = [header(track.end)]
  const cues = track.cues.map(c=>({at:c.at,length:c.length,pcm:c.count?count!:c.text===undefined?tone:clips.get(c.text)!}))
  const music=bed && levels.enabled && levels.music ? 32767*levels.music : 0
  let index = 0, lastYield = performance.now()
  const size = rate*8
  // Blob snapshots its input synchronously. Reuse this scratch buffer on each pass.
  const scratch = new Int16Array(size)
  for (let start=0;start<track.end;start+=size) {
    signal.throwIfAborted()
    const out = scratch.subarray(0,Math.min(size,track.end-start))
    for (let j=0;j<out.length;j++) {
      const i = start+j
      if (index+1<cues.length && i>=cues[index+1].at) index++
      const c = cues[index]
      const k = i-c.at
      let value = k>=0 && k<c.length ? c.pcm[k]*levels.voice : 0
      if (bed && music) {
        const gain = duck(i,k<0?-Infinity:c.at+c.length,k<0?c.at:cues[index+1]?.at??Infinity,track.hold)
        const envelope = Math.min(1,i/rate,(track.end-1-i)/track.fade)
        value+=music*gain*loop(bed,i)*envelope
      }
      out[j]=Math.max(-32768,Math.min(32767,Math.round(value)))
    }
    chunks.push(new Blob([out]))
    if (performance.now()-lastYield>14) {
      progress(Math.floor((start+out.length)/track.end*100)+'%')
      await new Promise(resolve=>setTimeout(resolve,0))
      lastYield=performance.now()
    }
  }
  signal.throwIfAborted()
  return new Blob(chunks,{type:'audio/wav'})
}
