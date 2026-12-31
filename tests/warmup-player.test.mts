import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { defaultCopy, factoryStep, inspectPlan, newFreePlan, savePlan, snapshotMental, type WarmupCopy } from '../src/modules/warmup-plan.ts'
import { programIds } from '../src/modules/warmup-data.ts'
import { check, samples, script } from '../src/modules/audio/script.ts'
import { rate, clipKey, factoryId } from '../src/modules/audio/speech.ts'
import { levels } from '../src/modules/audio/mixer.ts'
import { timeline } from '../src/modules/audio/timeline.ts'
import { reviewScript, reviewTracks } from '../src/modules/audio/review.ts'
import { mentalKey } from '../src/modules/audio/review-mix.ts'
import { assess, training, editRun, execution, phaseAt, estimate, checkBudget, type Training } from '../src/modules/audio/training.ts'
import { access, rememberTimeline, saveMix } from '../src/modules/audio/storage.ts'
import { lastRun, Session, recover } from '../src/modules/audio/session.ts'

const env={szpada:true,ściana:true,partnerka:true,space:true,cold:false,tired:false}
const wav=(id:string)=>readFileSync('public/r08/clips/'+id+'.wav')
function tracks(t:Training,music=true){
  if(t.review){
    const blocks=reviewScript(t.review)
    const clips=new Map<string,Int16Array>()
    for(const {events} of blocks)for(const e of events)if(e.text){
      const pcm=new Int16Array(Uint8Array.from(wav(mentalKey(e.text).split(':')[1])).buffer,44)
      let end=pcm.length
      while(end&&Math.abs(pcm[end-1])<65)end--
      clips.set(e.text,pcm.subarray(0,end))
    }
    return reviewTracks(blocks,clips,music)
  }
  return timeline(script(t.request),(text,count)=>(wav(factoryId(clipKey(text,count,'physical'))!).length-44)/2,music)
}
function custom(ids:string){
  const plan=newFreePlan()
  plan.kroki=ids.split(' ').map(factoryStep)
  return training(plan.id,savePlan(defaultCopy(),plan),'female')
}
test('7 scenarios × both forms × music on/off use approved speech and measured durations',()=>{
  for(const form of ['female','male'] as const)for(const id of programIds)for(const music of [true,false]){
    const t=training(id,defaultCopy(),form)
    const list=tracks(t,music),main=list.at(-1)!
    const duration=t.request.autoSolo?list[0].end:list.reduce((n,x)=>n+x.end,0)
    assert.equal(Math.ceil(duration/rate),estimate(id,form,levels({enabled:music},!!t.review)))
    assert.equal(main.fade,music?samples(1.2):0)
    assert.equal(list.filter(x=>x.board).length,id==='mind'?3:0)
    if(t.review)assert.ok(list.every(track=>track.cues.every(c=>!c.count)))
    if(t.request.autoSolo){
      const offer=list[0].chapters.find(c=>c.id==='offer')!
      assert.equal(phaseAt(list[0],offer.end-1,false).chapter?.id,'offer')
      assert.equal(phaseAt(list[0],offer.end,false).chapter?.name,'Zmiana dystansu')
    }
    if(music)console.log(id,form,(duration/rate).toFixed(3))
  }
})
test('Mental plan follows frozen thoughts, current language and approved order',()=>{
  const copy:WarmupCopy=defaultCopy()
  copy.ustawienia.aktywne=['prowadzenie','walka']
  const plan=snapshotMental(copy,'Trening')
  copy.ustawienia.aktywne=['walka']
  const review=training(plan.id,savePlan(copy,plan),'male').review!
  assert.deepEqual(review.draft.ustawienia.aktywne,['prowadzenie','walka'])
  assert.equal(review.form,'male')
  assert.equal(tracks(training(plan.id,savePlan(copy,plan),'male')).length,4)
})
test('A05 • skipping W10 fails, instructions and partial movement preserve UID and remaining movement',()=>{
  const t=custom('PRE W10 W12'),[track]=tracks(t)
  const start=track.chapters[1].start
  assert.throws(()=>editRun(t,track,start,env),/Najpierw/)
  assert.throws(()=>editRun(t,track,0,env))
  const w=track.windows.find(w=>w.kind==='move')!
  const log=execution(track,w.start+rate)
  assert.equal(log[0].equipment,samples(30))
  assert.equal(log[1].uid,t.request.plan.kroki[1].uid)
  assert.equal(log[1].move,rate)
  assert.equal(log[1].remaining,w.end-w.start-rate)
  assert.throws(()=>editRun(t,track,w.start+rate,env))
  assert.equal(execution(track,start)[1].move,0)
})
test('T067/T068 • scoped repeat, separate consent, replay and refusal',()=>{
  for(const [ids,n] of [['F02 F06 F08',4],['F02 F06 F04 F05 F04',8]] as const){
    const t=custom(ids),[track]=tracks(t)
    const plan=t.request.plan,uid=plan.kroki[2].uid
    const action=()=>editRun(t,track,n===4?track.hold:track.chapters[4].start,env,uid)
    const dismissed=action().change
    dismissed.cancel()
    assert.equal(dismissed.commit(dismissed.original).applied,false)
    const {change,next}=action()
    assert.equal(change.pending?.rule,'D05')
    const q=change.pending!.id
    assert.ok(change.approve(q,'first',change.original))
    assert.ok(!change.approve(q,'first',change.original))
    if(change.pending)assert.ok(change.approve(change.pending.id,'second',change.original))
    assert.ok(change.commit(change.original).applied)
    assert.ok(!change.commit(change.original).applied)
    const values=inspectPlan(next.request.plan).values
    assert.equal(n===4?values.fast:values.lunges,n)
    assert.equal(plan.kroki.length+1,next.request.plan.kroki.length)
    assert.equal(tracks(next)[0].chapters.length,plan.kroki.length+1)
  }
})
test('Current equipment, space, fatigue and actual audio + break duration gate resume',()=>{
  const t=custom('PRE W10 W12'),list=tracks(t)
  const set={tracks:list,blobs:[],stats:{saved:true,fresh:0,hits:0}}
  const gate=(values:Partial<typeof env>)=>check({...t.request,...assess(t.request.plan,{...env,...values},1200)})
  assert.throws(()=>gate({szpada:false}))
  assert.throws(()=>gate({space:false}))
  assert.ok(gate({tired:true}).pending)
  checkBudget(t,set,samples(3600)-list[0].end)
  assert.throws(()=>checkBudget(t,set,samples(3600)-list[0].end+1))
  for(const flag of ['stop','pain','lostControl'])assert.throws(()=>check({...t.request,context:{[flag]:true}}))
})
test('Timeline metadata expires with its mix, clip storage is independent',async()=>{
  const signal=new AbortController().signal
  await saveMix('one',new Blob(['abc']),signal,4)
  await rememberTimeline('one','manifest',{id:1},signal)
  assert.deepEqual(await access('mix','manifest'),{id:1})
  await saveMix('two',new Blob(['def']),signal,4)
  assert.equal(await access('mix','manifest'),undefined)
})
test('Partial series, durable pause and emergency stop without private reasons or automatic restart',()=>{
  const data=new Map<string,string>()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(k:string,v:string)=>data.set(k,v),getItem:(k:string)=>data.get(k)}})
  try {
    const t=custom('F02 F06 F08'),plan=t.request.plan
    plan.kroki[0].serie=2
    plan.kroki[0].między_s=12
    const list=tracks(t),track=list[0]
    const session=new Session(t,levels({},false),()=>{})
    session.ready={tracks:list,blobs:[],stats:{saved:true,fresh:0,hits:0}}
    session.position=track.windows.find(w=>w.kind==='move'&&w.start>=track.chapters[1].start)!.start+rate
    session.started=Date.now()
    session.state='playing'
    session.pause()
    const saved=recover(t)!
    assert.equal(saved.position,session.position)
    const trace=JSON.parse(data.get(lastRun)!)
    assert.equal(trace.steps[0].uid,trace.steps[1].uid)
    assert.equal(trace.steps[0].rest,12*rate)
    assert.equal(trace.steps[1].series,2)
    assert.equal(trace.steps[1].move,rate)
    assert.equal(trace.steps[2].move,0)
    session.finish()
    session.finish('complete')
    assert.equal(recover(t),undefined)
    assert.equal(JSON.parse(data.get(lastRun)!).state,'stopped')
    assert.ok(!/pain|lostControl|tired/.test(data.get(lastRun)!))
  } finally {Reflect.deleteProperty(globalThis,'localStorage')}
})
