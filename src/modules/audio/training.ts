import type { LanguageForm } from '../../language.ts'
import type { ProgramId } from '../warmup-data.ts'
import { catalog, defaultCopy, newPlan, planTime, reopenMental, sourceId, withPlanConditions,
  type Conditions, type Plan, type WarmupCopy } from '../warmup-plan.ts'
import { admission } from '../warmup-operation.ts'
import { isPhysical, type Context } from '../warmup-load.ts'
import { check, proposal, samples, script, type Request } from './script.ts'
import { prepare, restore } from './prepare.ts'
import { mentalKey, reviewMix } from './review-mix.ts'
import { access, rememberTimeline } from './storage.ts'
import { reviewScript, type Review } from './review.ts'
import { clipKey, factoryId, rate, type Progress } from './speech.ts'
import type { Levels } from './mixer.ts'
import type { Track } from './timeline.ts'
import durations from './durations.json' with {type:'json'}

export const titles:Record<ProgramId,string>={
  full_weapon:'Pełna rozgrzewka',short_weapon:'Skrócona rozgrzewka',
  re5:'Dogrzewanie 5 min',re10:'Dogrzewanie 10 min',re15:'Dogrzewanie 15 min',
  mind:'Mental przed walką',reset:'Mental po stracie trafienia',
}

export function estimate(id:ProgramId,form:LanguageForm,sound:Levels) {
  const withMusic=id==='mind'?(form==='female'?342.074:340.093):
    id==='reset'?(form==='female'?295.452:294.450):durations[form][id]
  return Math.ceil(withMusic-(sound.enabled && sound.music?0:1.2))
}

export function personalized(copy:WarmupCopy){
  const settings=copy.ustawienia
  return settings.aktywne.join()!==defaultCopy().ustawienia.aktywne.join()||
    settings.aktywne.some(role=>settings.role[role]!==role)
}

export type Training={id:string;title:string;request:Request;review?:Review}
export type AudioSet={tracks:Track[];blobs:Blob[];stats:{saved:boolean;hits:number;fresh:number}}

export function training(id:string,copy:WarmupCopy,form:LanguageForm):Training {
  const saved=copy.plany.find(p=>p.id===id)
  const program=saved?.szablon??(id==='defaultMind'?'mind':id) as ProgramId
  if(!Object.hasOwn(titles,program))throw Error('Nie znaleziono planu.')
  const title=saved?.nazwa??titles[program]
  const original=saved??{...newPlan(program),nazwa:title}
  if(program==='mind'||program==='reset'){
    const draft=program==='reset'||id==='defaultMind'?defaultCopy():saved?reopenMental(copy,saved):copy
    const review={program,form,draft} as Review
    reviewScript(review)
    return {id,title,review,request:{copy,plan:original,form}}
  }
  const upgraded=!saved&&program==='full_weapon'
  const plan=upgraded?proposal(original).candidate:original
  const autoSolo=!saved&&(program==='full_weapon'||program==='short_weapon')
  return {id,title,request:{copy,plan,form,autoSolo,proposal:upgraded,profile:'physical'}}
}

export async function compile(t:Training,sound:Levels,signal:AbortSignal,progress:Progress,cached=false):Promise<AudioSet|undefined>{
  if(t.review)check(t.request)
  const program=t.review?undefined:script(t.request)
  const mental=t.review&&reviewScript(t.review)
  const blocks=mental??program!.blocks
  const ids=program?[...program.texts,program.countdown].map(text=>{
    const key=clipKey(text,text===program.countdown,program.profile)
    return factoryId(key)??key
  }):mental!.flatMap(b=>b.events.map(e=>e.text&&mentalKey(e.text)))
  const manifest=JSON.stringify(['training-v1',sound.voice,sound.enabled&&sound.music?[sound.bed,sound.music]:null,
    program?.rhythm,program?.extra,blocks,ids],(key,v)=>key==='uid'?undefined:v)
  const saved=await access<{tracks:Track[];mixKeys:string[]}>('mix',manifest,undefined,signal)
  if(saved&&saved.tracks.length&&saved.tracks.length===saved.mixKeys.length){
    const blobs:Blob[]=[]
    for(const [i,key] of saved.mixKeys.entries()){
      const item=await access<{blob:Blob;key:string}>('mix',key,undefined,signal)
      if(item?.key!==key||!(item.blob instanceof Blob)||item.blob.size!==44+2*saved.tracks[i].end)break
      blobs.push(item.blob)
    }
    if(blobs.length===saved.tracks.length){
      if(program)saved.tracks[0].chapters.forEach((c,i)=>{c.uid=program.blocks[i].uid})
      return {tracks:saved.tracks,blobs,stats:{saved:true,fresh:0,hits:blobs.length}}
    }
  }
  const result=t.review?await reviewMix(t.review,sound,signal,progress,cached):
    cached?await restore(t.request,sound,signal):await prepare(t.request,sound,signal,progress)
  if(result?.stats.saved){
    const {tracks,mixKeys}=result
    // Older preview mixes can be used even if there is no space for metadata.
    await rememberTimeline(mixKeys.at(-1)!,manifest,{tracks,mixKeys},signal).catch(()=>signal.throwIfAborted())
  }
  return result
}

export function total(set:AudioSet,t:Training) {
  return t.request.autoSolo?set.tracks[0].end:set.tracks.reduce((n,x)=>n+x.end,0)
}

export function phaseAt(track:Track,pos:number,mental:boolean) {
  const chapter=track.chapters.find(c=>pos>=c.start&&pos<c.end)
  const part=track.windows.find(w=>pos>=w.start&&pos<w.end)
  const cue=track.cues.find(c=>pos>=c.at&&pos<c.at+c.length)
  const ending=!track.board && pos>=(mental?track.hold:track.zero)
  const label=ending?'Zakończenie':part?({
    move:'Ćwiczenie',rest:'Odpoczynek',change:'Przejście',equipment:'Przygotowanie sprzętu',answer:'Odpowiedź w myślach',
  })[part.kind]:mental&&!cue?'Czas na zadanie':cue?.count?'Odliczanie':'Instrukcja'
  const next=chapter&&track.chapters[track.chapters.indexOf(chapter)+1]
  const boundary=part?.end??(mental&&!cue?track.cues.find(c=>c.at>pos)?.at:track.windows.find(w=>w.start>pos)?.start)
  const end=Math.min(chapter?.end??track.zero,boundary??Infinity)
  return {chapter,next,label,ending,cue,left:Math.max(0,end-pos)}
}

export type Environment=Conditions & {space:boolean;tired:boolean;cold:boolean}
export function assess(plan:Plan,env:Environment,pauseMs:number,elapsed?:number) {
  const context:Context={tired:env.tired,cold:env.cold,space:env.space,longPause:pauseMs>0,elapsed}
  if(plan.sparing&&!env.partnerka)throw Error('Sprawdź dostępność osoby do sparingu lub wróć do planu solo.')
  return {plan:withPlanConditions(plan,env),context}
}

// Only the unstarted suffix may change. A partially performed series stays on
// its original timeline, with the original UID and all remaining windows.
export function editRun(t:Training,track:Track,pos:number,env:Environment,repeatUid?:string,history?:{done:Plan['kroki'];finished:string[];started:string[];incomplete:string[]}){
  const {plan,context}=assess(t.request.plan,env,0)
  const c=phaseAt(track,pos,false).chapter
  const index=c?plan.kroki.findIndex(s=>s.uid===c.uid):plan.kroki.length
  const step=plan.kroki[index]
  const window=c&&track.windows.find(w=>w.kind==='move'&&w.start>=c.start&&w.start<c.end)
  const tail=plan.kroki.findIndex(s=>sourceId(s)==='WYB_B')
  if(t.review||index<0||tail>=0&&index>=tail||pos>=track.zero||
    c&&(!step||c.series!==1||window&&pos>=window.start)||
    !c&&track.hold>pos)throw Error('Dokończ bieżące ćwiczenie. Zmień plan przed następnym ruchem.')
  const prefix=plan.kroki.slice(0,index)
  const done=history?.done??prefix
  const repeat=repeatUid?plan.kroki.find(s=>s.uid===repeatUid&&isPhysical(s)&&(history?history.finished.includes(s.uid):prefix.includes(s))):undefined
  if(repeatUid&&!repeat)throw Error('Możesz powtórzyć tylko wykonany ruch.')
  if(!repeat&&(!step||history?.started.includes(step.uid)||!isPhysical(step)||!window||step.blokada||step.serie!==1||step.przerwa_po_s))
    throw Error('Tego kroku nie można pominąć.')
  const remaining=plan.kroki.slice(index+(repeat?0:1))
  const actual={...context,incomplete:history?.incomplete}
  const change=admission(plan,actual,{done,remaining,repeat})
  if(change.error||change.scope)throw Error(change.error||'Sprawdź plan.')
  // Evaluate the chronological load separately from the recording's stable chapter IDs.
  check({...t.request,plan:change.candidate,context:actual})
  const nextPlan={...plan,kroki:[...prefix,...change.candidate.kroki.slice(done.length)]}
  const next={...t,request:{...t.request,plan:nextPlan,context}}
  check(next.request)
  return {change,next,offset:c?.start??track.hold,skipped:repeat?undefined:step.uid}
}

export type Break={at:number;ms:number}
export function execution(track:Track,pos:number) {
  return track.chapters.map(({uid,id,series,start,end})=>{
    const windows=track.windows.filter(w=>w.start>=start&&w.start<end)
    const played=(kind:string,at:number)=>windows.reduce((sum,w)=>sum+(w.kind===kind?Math.max(0,Math.min(w.end,at)-w.start):0),0)
    const move=played('move',pos)
    return {uid,id,series,start,end,played:Math.max(0,Math.min(end,pos)-start),move,
      remaining:played('move',end)-move,rest:played('rest',pos),equipment:played('equipment',pos)}
  })
}

export function checkBudget(t:Training,set:AudioSet,extra:number) {
  const duration=planTime(t.request.plan)
  if(!t.review && t.request.copy.plany.some(p=>p.id===t.id) && total(set,t)+extra+samples(duration.seconds-duration.base)>samples(3600))throw Error('Z przerwami plan przekracza godzinę. Zakończ sesję i wybierz krótszą rozgrzewkę.')
}

export const seconds=(n:number)=>Math.ceil(n/rate)
export const physicalDose=(plan:Plan,uid:string)=> {
  const step=plan.kroki.find(s=>s.uid===uid)
  return step?.migawka?.powtórzenia??(step&&catalog.indeks[step.id]?.dawka_na_ekran)
}

export function motionTime(windows:Track['windows'],offset=0){
  // Windows can overlap. Count only the part not covered by a previous interval.
  let edge=offset
  let duration=0
  for(const w of windows.filter(w=>w.kind==='move').sort((a,b)=>a.start-b.start)){
    duration+=Math.max(0,w.end-Math.max(edge,w.start))
    edge=Math.max(edge,w.end)
  }
  return duration
}

export function plannedMotion(t:Training){
  if(t.review)return
  try{
    return script(t.request).blocks.reduce((sum,b)=>sum+motionTime(b.windows),0)
  }catch{return}
}
