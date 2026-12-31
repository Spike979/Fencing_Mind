import { access, readClips, saveMix } from './storage.ts'
import { check, script, type Request } from './script.ts'
import { clipKey, downloadClip, factoryId, recording, validated, type Clip, type Phase, type Progress } from './speech.ts'
import { timeline } from './timeline.ts'
import { bedOf, mix, levels, type Levels } from './mixer.ts'

type Compilation = {key:string; blob:Blob}
export function errorMessage(error:unknown) {
  if (error instanceof DOMException && error.name==='QuotaExceededError')
    return 'Brakuje miejsca na dźwięk. Zwolnij miejsce lub wyczyść wyłącznie pamięć audio.'
  if (error instanceof TypeError && /fetch|network|load failed/i.test(error.message))
    return 'Nie udało się pobrać dźwięku. Sprawdź połączenie i spróbuj ponownie.'
  return error instanceof Error ? error.message : 'Błąd pamięci audio. Sprawdź dostępne miejsce.'
}

const now=()=>performance.now()
async function assemble(input:Request,options:Levels,signal:AbortSignal,progress:Progress,onlyCached:boolean) {
  signal.throwIfAborted()
  const began=now()
  const request=structuredClone(input)
  const program=script(request)
  const mental=request.plan.rodzaj==='mental'
  const settings=levels(options,mental)
  const music=settings.enabled && settings.music>0
  const lines=[...program.texts].map(text=>({text,count:false}))
  if (program.count) lines.push({text:program.countdown,count:true})
  const total=lines.length
  const timings={script:now()-began,read:0,library:0,modelRead:0,download:0,initialize:0,synthesis:0,
    speechOther:0,timeline:0,mixRead:0,bed:0,mix:0,save:0}
  let fresh=0,bytes=0,hits=0,downloaded=0,saved=true
  let started=now()
  progress('Odczytuję zapisane nagrania')
  // Legacy preview only. The session uses the approved mental script and reviewMix.
  const profiles=lines.map(({text,count})=>request.profile ??
    (mental && !factoryId(clipKey(text,count))?'mental':undefined))
  const keys=lines.map((l,i)=>clipKey(l.text,l.count,profiles[i]))
  const stored=await readClips<Clip>(keys,signal)
  const results=stored.map((c,i)=>validated(c,keys[i],lines[i].count))
  const missing=lines.map((_,i)=>i).filter(i=>!results[i])
  timings.read=now()-started
  signal.throwIfAborted()
  if (onlyCached && missing.length) return
  const cached=total-missing.length
  const report=(stage:string)=>progress(stage+' • gotowe '+(cached+downloaded+fresh)+' z '+total)
  const files=missing.filter(i=>factoryId(keys[i]))
  if (files.length) {
    started=now()
    const label='Pobieram gotowe wypowiedzi'
    report(label)
    let next=0
    // Limit in-flight WAV buffers and keep every completed write on cancellation.
    const group=new AbortController()
    const stop=()=>group.abort()
    signal.addEventListener('abort',stop,{once:true})
    try {
      await Promise.all(Array.from({length:Math.min(files.length,4)},async()=>{
        while (next<files.length) {
          const i=files[next++]
          results[i]=await downloadClip(keys[i],lines[i].count,group.signal)
          downloaded++
          report(label)
        }
      }))
    } finally { stop(); signal.removeEventListener('abort',stop) }
    timings.library=now()-started
  }
  for(const i of missing) {
    if (results[i]) continue
    const {text,count}=lines[i]
    let phase:Phase|'speechOther'='speechOther'
    started=now()
    const mark:Progress=(message,p)=>{
      const time=now()
      timings[phase]+=time-started
      started=time
      phase=p??'speechOther'
      report(message)
    }
    try {
      const result=await recording(text,count,signal,mark,undefined,profiles[i])
      results[i]=result
      if (result.fresh) fresh++
      else downloaded++
      mark('Gotowe nagranie')
    } catch (error) {
      signal.throwIfAborted()
      throw Error('Nagranie „'+text.slice(0,55)+'” • '+errorMessage(error),{cause:error})
    }
  }
  signal.throwIfAborted()
  const speechMs=now()-began
  started=now()
  const clips=new Map<string,Int16Array>()
  const ids=new Map<string,string>()
  let countId:string|undefined
  let count:Int16Array|undefined
  for (const [i,line] of lines.entries()) {
    const {id,pcm}=results[i]!
    bytes+=pcm.byteLength+44
    if (line.count) { count=pcm; countId=id }
    else { clips.set(line.text,pcm); ids.set(line.text,id) }
  }
  report('Układam harmonogram')
  const tracks=timeline(program,(text,aligned)=>aligned?count!.length:clips.get(text)!.length,music)
  timings.timeline=now()-started
  const blobs:Blob[]=[]
  const mixKeys:string[]=[]
  let bed:Float32Array|undefined
  for (const track of tracks) {
    signal.throwIfAborted()
    started=now()
    const key=JSON.stringify(['mix-v1',settings.voice,music?[settings.bed,settings.music]:null,
      track.end,track.fade,track.hold,track.cues.map(c=>[c.at,c.length,c.count?countId:c.text?ids.get(c.text):'tone'])])
    const legacy=track.board?'board'+track.board:mental?'mental':'physical'
    mixKeys.push(key)
    const found=await access<Compilation>('mix',key,undefined,signal) ??
      await access<Compilation>('mix',legacy,undefined,signal)
    timings.mixRead+=now()-started
    if (found?.key===key && found.blob instanceof Blob && found.blob.size===44+track.end*2) {
      hits++
      blobs.push(found.blob)
      continue
    }
    if (onlyCached) return
    if (music && !bed) {
      started=now()
      progress('Przygotowuję muzykę')
      bed=await bedOf(settings.bed,signal)
      timings.bed+=now()-started
    }
    started=now()
    const label='Przygotowuję ścieżkę dźwiękową'+(tracks.length>1?' • '+(blobs.length+1)+' z '+tracks.length:'')
    progress(label)
    const blob=await mix(track,clips,count,settings,bed,signal,m=>progress(label+' • '+m))
    timings.mix+=now()-started
    started=now()
    progress('Zapisuję trening')
    try { await saveMix(key,blob,signal) }
    catch (e) {
      signal.throwIfAborted()
      if (!(e instanceof DOMException && e.name==='QuotaExceededError')) throw e
      saved=false
    }
    timings.save+=now()-started
    blobs.push(blob)
  }
  signal.throwIfAborted()
  const ms=now()-began
  return {tracks,blobs,mixKeys,request,settings,stats:{total,fresh,bytes,hits,ms,speechMs,assemblyMs:ms-speechMs,
    downloaded,cached,timings,saved}}
}

export async function prepare(input:Request,options:Levels,signal:AbortSignal,progress:Progress) {
  return (await assemble(input,options,signal,progress,false))!
}
export function restore(input:Request,options:Levels,signal:AbortSignal) {
  return assemble(input,options,signal,()=>{},true)
}
export type Prepared = Awaited<ReturnType<typeof prepare>>

export function playbackGate(ready:Prepared,current:Request) {
  const gate = check(current)
  if (JSON.stringify(ready.request)!==JSON.stringify(current)) throw Error('Plan lub warunki się zmieniły. Przygotuj ponownie.')
  return gate
}
