import { admission } from '../src/modules/warmup-operation.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { defaultCopy, factoryStep, newFreePlan, savePlan } from '../src/modules/warmup-plan.ts'
import { programIds } from '../src/modules/warmup-data.ts'
import { script } from '../src/modules/audio/script.ts'
import { rate, clipKey, factoryId } from '../src/modules/audio/speech.ts'
import { levels } from '../src/modules/audio/mixer.ts'
import { timeline } from '../src/modules/audio/timeline.ts'
import { reviewScript, reviewTracks } from '../src/modules/audio/review.ts'
import { mentalKey } from '../src/modules/audio/review-mix.ts'
import { editRun, training, motionTime, plannedMotion, type Training } from '../src/modules/audio/training.ts'
import { lastRun, recover, Session } from '../src/modules/audio/session.ts'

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

test('UI04E • both forms, all physical timelines and repeated custom movements',()=>{
  for(const form of ['female','male'] as const){
    for(const t of [...programIds.map(id=>training(id,defaultCopy(),form)),custom('F01 F02 F02 F03')]){
      if(t.review){
        assert.equal(plannedMotion(t),undefined)
        continue
      }
      const track=tracks(t)[0]
      const session=new Session(t,levels({},false),()=>{})
      session.ready={tracks:[track],blobs:[],stats:{saved:true,fresh:0,hits:0}}
      const active=motionTime(track.windows)
      assert.ok(active>0&&active<track.end)
      assert.equal(plannedMotion(t),active)
      console.log([form,t.title,Math.ceil(track.end/rate),Math.ceil(active/rate)].join('|'))
      for(const i of [0,Math.floor(track.chapters.length/2),track.chapters.length-1]){
        const c=track.chapters[i]
        session.anchor=c.start
        session.position=c.end
        const log=session.performed()
        assert.ok(log.slice(0,i).every(x=>!x.played&&!x.move))
        assert.equal(log[i].played,c.end-c.start)
        assert.equal(log[i].remaining,0)
        assert.equal(motionTime(track.windows,c.start),log.slice(i).reduce((n,x)=>n+x.move+x.remaining,0))
        session.ranges=[[c.start,c.end]]
        assert.equal(session.performed()[i].move,2*log[i].move)
        session.ranges=[]
      }
    }
  }
})
test('UI04E • overlapping movement, equipment and rest',()=>{
  assert.equal(motionTime([
    {kind:'rest',start:0,end:90},{kind:'equipment',start:90,end:120},
    {kind:'move',start:120,end:160},{kind:'move',start:155,end:175}
  ],135),40)
})

test('UI04E • a paused jump keeps the recording, earlier effort and checkpoint',()=>{
  const t=custom('F01 F02 F02 F03')
  const track=tracks(t)[0]
  const set={tracks:[track],blobs:[],stats:{saved:true,fresh:0,hits:0}}
  const session=new Session(t,levels({},false),()=>{})
  const data=new Map<string,string>()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(k:string,v:string)=>data.set(k,v),getItem:(k:string)=>data.get(k)}})
  try{
    session.ready=set
    session.selectStart(track.chapters[2].start)
    assert.equal(session.state,'setup')
    assert.equal(session.ready,set)
    session.position=track.chapters[2].end
    session.started=Date.now()
    session.state='playing'
    session.pause()
    const previous=session.performed()[2].move
    assert.ok(previous>0)
    session.selectStart(track.chapters[1].start)
    assert.equal(session.state,'paused')
    assert.equal(session.playedSteps().length,1)
    assert.equal(session.performed()[2].move,previous)
    assert.equal(session.performed()[0].move,0)
    const saved=recover(t)!
    assert.equal(saved.position,track.chapters[1].start)
    assert.deepEqual(saved.ranges,session.ranges)
    assert.equal(JSON.parse(data.get(lastRun)!).steps[0].move,0)
  }finally{Reflect.deleteProperty(globalThis,'localStorage')}
})

test('R09 • chronological load, skip, rewind and distinct repeat',()=>{
  const t=custom('F01 F02 F03 F06 F08')
  const track=tracks(t)[0]
  const s=new Session(t,levels({},false),()=>{})
  s.ready={tracks:[track],blobs:[],stats:{saved:true,fresh:0,hits:0}}
  const [first,second,third]=track.chapters
  s.anchor=second.start
  s.position=third.start
  const edit=(uid?:string)=>editRun(t,track,s.position,s.env,uid,s.editHistory())
  assert.throws(()=>edit(first.uid),/wykonany/)
  const skip=edit()
  assert.ok(!skip.next.request.plan.kroki.some(x=>x.uid===third.uid))
  assert.deepEqual(skip.change.candidate.kroki.map(x=>x.id),['F02','F06','F08'])
  s.ranges=[[second.start,third.start]]
  s.anchor=s.position=first.start
  const op=edit(second.uid)
  const next=tracks(op.next)[0]
  assert.notEqual(next.chapters[0].uid,second.uid)
  const ranges=s.remapRanges(next,op.offset)
  s.training=op.next
  s.ready.tracks=[next]
  s.ranges=ranges
  s.position=s.anchor=op.offset
  assert.deepEqual(s.editHistory().finished,[second.uid])
  assert.equal(s.performed()[0].move,0)
  assert.equal(s.playedSteps().length,1)
  s.ranges.push([next.chapters[1].start,next.chapters[1].end-1])
  assert.throws(()=>edit())
  assert.ok(!s.editHistory().finished.includes(first.uid))
  assert.equal(s.editHistory().done.length,2)
  assert.equal(s.editHistory().incomplete.length,1)
})

test('R09 • partial W10 counts towards load but cannot unlock W12',()=>{
  const t=custom('PRE W10 W12')
  const track=tracks(t)[0]
  const s=new Session(t,levels({},false),()=>{})
  s.ready={tracks:[track],blobs:[],stats:{saved:true,fresh:0,hits:0}}
  const [,hand,attack]=track.chapters
  s.ranges=[[0,hand.end-1]]
  s.position=s.anchor=attack.start
  const history=s.editHistory()
  assert.equal(history.done.at(-1)?.id,'W10')
  assert.throws(()=>editRun(t,track,s.position,s.env,hand.uid,history),/wykonany/)
  const plan=t.request.plan
  const gate=admission(plan,{incomplete:history.incomplete},{done:history.done,remaining:plan.kroki.slice(2)})
  assert.match(gate.error,/Najpierw/)
})
