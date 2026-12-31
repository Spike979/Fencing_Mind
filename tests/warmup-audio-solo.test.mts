import {test} from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {newPlan,defaultCopy} from '../src/modules/warmup-plan.ts'
import {script,proposal} from '../src/modules/audio/script.ts'
import {timeline} from '../src/modules/audio/timeline.ts'
import {invitation,farewell,finishSolo} from '../src/modules/audio/ending.ts'
import {clipKey,library,rate} from '../src/modules/audio/speech.ts'

const length=(text:string,count=false)=>
  (statSync('public/r08/clips/'+library[clipKey(text,count)]+'.wav').size-44)/2

for(const form of ['female','male'] as const)for(const short of [true,false]){
  test('Solo and optional sparring '+form+' '+(short?'short':'full'),()=>{
    const plan=short?newPlan('short_weapon'):proposal(newPlan('full_weapon')).candidate
    const base={form,plan,copy:defaultCopy(),proposal:!short}
    const request={...base,autoSolo:true}
    for(const context of [{stop:true},{pain:true},{lostControl:true},{space:false}])
      assert.throws(()=>script({...request,context}))
    const [old]=timeline(script(base),length,true)
    const program=script(request)
    const [solo,outro]=timeline(program,length,true)
    const offer=solo.chapters.find(c=>c.id==='offer')!
    assert.equal(offer.start,old.chapters.at(-5)!.start)
    assert.deepEqual(solo.cues.filter(c=>c.at<offer.start),old.cues.filter(c=>c.at<offer.start))
    assert.deepEqual(solo.windows.filter(w=>w.start<offer.start),old.windows.filter(w=>w.start<offer.start))
    assert.equal(offer.end-offer.start,length(invitation)+12*rate)
    assert.equal(solo.cues.find(c=>c.at===offer.start)?.text,invitation)
    const moves=solo.windows.filter(w=>w.start>=offer.end && w.kind==='move')
    assert.deepEqual(moves.map(w=>w.end-w.start),short?[18*rate,18*rate]:[27*rate,27*rate,27*rate])
    for(const w of moves){
      assert.ok(solo.cues.some(c=>c.at===w.start && !c.text))
      assert.ok(solo.cues.some(c=>c.at===w.end && c.text))
    }
    assert.ok(!solo.cues.some(c=>c.at>=offer.start && (c.count || /odłóż|bez szpady/i.test(c.text??''))))
    assert.equal(solo.cues.at(-1)!.at,solo.zero)
    assert.equal(solo.closing,finishSolo(form))
    assert.deepEqual(outro.cues.map(c=>c.text),[farewell])
    for(const [i,t] of [solo,outro].entries()){
      assert.ok(t.cues.every((c,j)=>!j || c.at>=t.cues[j-1].at+t.cues[j-1].length))
      const last=t.cues.at(-1)!
      assert.equal(t.end,last.at+last.length+1.2*rate)
      assert.equal(timeline(program,length,false)[i].end,t.end-t.fade)
    }
  })
}
