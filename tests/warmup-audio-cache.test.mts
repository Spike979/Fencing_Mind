import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { programIds } from '../src/modules/warmup-data.ts'
import { catalog, customStep, defaultCopy, newFreePlan, newPlan, pauseExercise } from '../src/modules/warmup-plan.ts'
import { levels, loop } from '../src/modules/audio/mixer.ts'
import { applyPlaybackVolume, playbackGain, readSound, saveSound } from '../src/modules/audio/preferences.ts'
import { clipKey, library, pcmOf, rate, validated } from '../src/modules/audio/speech.ts'
import { access, clearAudio, saveMix } from '../src/modules/audio/storage.ts'
import { script, proposal, type Request } from '../src/modules/audio/script.ts'
import { timeline } from '../src/modules/audio/timeline.ts'

function storage() {
  const values=new Map<string,string>()
  return {getItem:(key:string)=>values.get(key)??null,setItem:(key:string,v:string)=>values.set(key,v)} as Storage
}

test('Shared levels, separate beds, explicit silence and old preferences',()=>{
  const s=storage()
  const physical=readSound(false,s), mental=readSound(true,s)
  assert.deepEqual(physical,{voice:.7,music:.4,enabled:true,bed:'bed0'})
  assert.equal(mental.bed,'bed1')
  saveSound(false,{...physical,voice:0,music:0,bed:'bed2'},s)
  assert.deepEqual(readSound(true,s),{...mental,voice:0,music:0})
  saveSound(true,{...mental,enabled:false,bed:'bed3'},s)
  assert.deepEqual(readSound(false,s),{...physical,bed:'bed2'})
  assert.equal(readSound(true,s).enabled,false)
  assert.equal(levels({bed:'bed2'},true).bed,'bed1')
  assert.equal(levels({bed:'bed3'},false).bed,'bed0')
  const old=storage()
  old.setItem('fm.r081.ruch',JSON.stringify({voice:0,music:.28,enabled:false}))
  old.setItem('fm.r081.mental',JSON.stringify({voice:.85,music:.62}))
  assert.deepEqual(readSound(true,old),{...mental,voice:0,music:.62})
  assert.deepEqual(readSound(false,old),{...physical,voice:0,music:.62,enabled:false})
  assert.ok(old.getItem('fm.r081.ruch'))
  assert.equal(playbackGain(physical,{...physical,voice:.35,music:.2}),.5)
  assert.equal(playbackGain(physical,{...physical,voice:0,music:0}),0)
  assert.equal(playbackGain(physical,{...physical,voice:.4}),undefined)
  assert.equal(playbackGain(physical,mental),undefined)
  const audio={volume:1}
  assert.ok(applyPlaybackVolume(audio,physical,{...physical,voice:.35,music:.2}))
  assert.equal(audio.volume,.5)
  assert.equal(applyPlaybackVolume(audio,physical,mental),false)
  assert.equal(applyPlaybackVolume(Object.freeze(audio),physical,physical),false)
})

test('All factory texts, R08.1B, sparring and both forms have exact, unique Matcha WAVs',()=>{
  const lengths=new Map<string,number>()
  for(const [key,name] of Object.entries(library)){
    const bytes=readFileSync('public/r08/clips/'+name+'.wav')
    assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,24),name)
    const wav=Uint8Array.from(bytes).buffer
    const count=key.includes('align-v1')
    lengths.set(key,pcmOf(wav,count).length)
    assert.equal(validated({id:'factory:old',wav},key,count),undefined)
  }
  assert.equal(new Set(Object.values(library)).size,lengths.size)
  const used=new Set<string>()
  function verify(request:Request) {
    const source=script(request)
    const tracks=timeline(source,(text,count)=>{
      const key=clipKey(text,count)
      const n=lengths.get(key)
      assert.ok(n,text)
      used.add(key)
      return n
    },true)
    const t=tracks.at(-1)!
    if(request.autoSolo)assert.equal(tracks.length,2)
    else if(request.plan.sparing)assert.equal(t.closing,undefined)
    else {
      assert.equal(t.hold+3*rate,t.zero)
      assert.equal(t.cues.at(-1)!.at,t.zero+.6*rate)
      assert.equal(t.end,t.cues.at(-1)!.at+t.cues.at(-1)!.length+1.2*rate)
    }
  }
  for(const form of ['female','male'] as const){
    const copy=defaultCopy()
    for(const id of programIds){
      const plan=newPlan(id)
      verify({plan,copy,form})
      if(plan.kroki.some(k=>k.id==='WYB_B'))for(const sparing of Object.keys(catalog.sparing))
        verify({plan:{...plan,sparing},copy,form})
    }
    verify({plan:proposal(newPlan('full_weapon')).candidate!,copy,form,proposal:true})
    verify({plan:proposal(newPlan('full_weapon')).candidate!,copy,form,proposal:true,autoSolo:true})
    verify({plan:newPlan('short_weapon'),copy,form,autoSolo:true})
  }
  assert.equal(used.size,lengths.size)
})

test('Only the oldest derived mix leaves the byte budget',async()=>{
  await clearAudio()
  const signal=new AbortController().signal
  await access('clips','keep',123)
  const blob=new Blob(['123456'])
  for(const k of ['A','B','C'])await saveMix(k,blob,signal,12)
  assert.equal(await access('mix','A'),undefined)
  assert.ok(await access('mix','B'))
  assert.ok(await access('mix','C'))
  assert.equal(await access('clips','keep'),123)
})

test('Both new music beds stay continuous through the overlap',()=>{
  for(const name of ['bed2','bed3']){
    const bytes=readFileSync('public/r08/'+name+'.wav')
    const samples=new Int16Array(Uint8Array.from(bytes).buffer,44)
    const bed=Float32Array.from(samples,x=>x/32768)
    assert.ok(bed.some(x=>Math.abs(x)>.1))
    const n=bed.length-rate
    // Compare with the actual adjacent source samples, even at a percussion attack.
    assert.equal(loop(bed,n-1),bed[n-1])
    assert.equal(loop(bed,n),loop(bed,0))
    assert.equal(loop(bed,rate),bed[rate])
    assert.ok(Math.abs(loop(bed,rate-1)-bed[rate-1])<=2/rate)
    assert.equal(loop(bed,n+rate/2),(bed[rate/2]+bed[n+rate/2])/2)
  }
})

test('Changing the motion window reuses instructions, changing the count replaces only the dose',()=>{
  function keys(seconds:number,reps:number) {
    const exercise={...pauseExercise(seconds+10),kategoria:'Aktywacja',nazwa:'Dłonie',powtórzenia:reps+' razy',
      zdarzenia:[{od_ms:0,typ:'mowa' as const,tekst:'Dłonie. Poruszaj palcami.'},{od_ms:5000,typ:'sygnał' as const},
        {od_ms:5000+seconds*1000,typ:'mowa' as const,tekst:'Zatrzymaj się.'}],
      okna:[{od_ms:5000,do_ms:5000+seconds*1000,rola:'ruch'}]}
    const plan={...newFreePlan(),kroki:[customStep(exercise)]}
    return [...script({plan,copy:defaultCopy(),form:'female'}).texts].map(text=>clipKey(text))
  }
  const first=keys(20,4)
  assert.deepEqual(first,keys(30,4))
  assert.equal(keys(30,5).filter(key=>!first.includes(key)).length,1)
})
