import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { programIds, type ProgramId } from '../src/modules/warmup-data.ts'
import { catalog, customStep, defaultCopy, factoryStep, inspectPlan, legacy, newFreePlan, newPlan, pauseExercise,
  snapshotMental, withPlanConditions, type Plan } from '../src/modules/warmup-plan.ts'
import { admission } from '../src/modules/warmup-operation.ts'
import { SchulteSeries } from '../src/modules/schulte-engine.ts'
import { script, check, samples, proposal, warning, type Request } from '../src/modules/audio/script.ts'
import { countText, rate, recording, clipKey, pcmOf } from '../src/modules/audio/speech.ts'
import { levels, loop, duck, header, mix } from '../src/modules/audio/mixer.ts'
import { timeline, nextSegment } from '../src/modules/audio/timeline.ts'
import { access, clearAudio } from '../src/modules/audio/storage.ts'
import { prepare, playbackGate, errorMessage } from '../src/modules/audio/prepare.ts'
import { pronunciation } from '../public/r08/pronunciation.js'
import { align } from '../public/r08/align.js'
import vectors from '../docs/R07B_v1.0/Testy/Wektory.json' with {type:'json'}

const req=(plan:Plan):Request=>({plan,copy:defaultCopy(),form:'female'})
const make=(id:ProgramId)=>req(newPlan(id))
const raw=(ids:string)=>({...newFreePlan(),kroki:ids.split(' ').map(factoryStep)})
const length=(_text:string,count?:boolean)=>count?3*rate:rate
const main=(r:Request,measure=length)=>timeline(script(r),measure,true).at(-1)!
const controller=()=>new AbortController()
const silent=()=>{}
function fakeWav(n=rate){
  const buffer=new ArrayBuffer(44+n*2)
  new Uint8Array(buffer).set(new Uint8Array(header(n)))
  new Int16Array(buffer,44).fill(1000)
  return buffer
}

test('M01 • seven programs preserve every occurrence, cue, motion window and dose',()=>{
  for (const id of programIds) {
    const input=make(id),program=script(input),t=main(input)
    const source=input.plan.kroki.flatMap(step=>catalog.bloki[step.id].zdarzenia)
    assert.equal(t.cues.filter(c=>!c.text).length,source.filter(c=>c.typ==='sygnał').length)
    assert.deepEqual(t.cues.filter(c=>c.text&&!c.count&&c.text!==warning&&c.text!==program.finish).map(c=>c.text),
      program.blocks.flatMap(b=>b.lines.flatMap(l=>l.text?[l.text]:[])))
    assert.equal(t.windows.filter(w=>w.kind==='move').reduce((n,w)=>n+w.end-w.start,0),samples(inspectPlan(input.plan).values.M))
    assert.ok(t.cues.every((c,i)=>!i||c.at>=t.cues[i-1].at+t.cues[i-1].length))
    assert.equal(t.cues.at(-1)?.text,catalog.finał.zdanie[input.plan.rodzaj])
    assert.equal(t.cues.at(-2)!.at+3*rate,t.zero)
    assert.equal(t.end,t.zero+samples(2.8))
    assert.deepEqual(t.chapters.map(c=>c.uid),input.plan.kroki.map(k=>k.uid))
  }
  const csv=readFileSync('docs/R07B_v1.0/Dane/Os_solo.csv','utf8').trim().split(/\r?\n/).slice(1)
  for(const id of ['mind','reset'] as const){
    const events=script(make(id)).blocks.flatMap((b,i)=>b.lines.map(l=>[b.id,l.at/rate+legacy.programy[id].kroki[i].od_s]))
    assert.deepEqual(events,csv.filter(l=>l.startsWith(id+';') && ['mowa','sygnał'].includes(l.split(';')[5])).map(l=>[l.split(';')[2],Number(l.split(';')[3])]))
  }
})

test('M02 • actual PRE and answers replace estimates, including all reset examples',()=>{
  for (const vector of vectors.montaż) {
    if (vector.blok==='PRE') {
      const t=main(req(raw('PRE W10')),text=>text.startsWith('Weź szpadę')?samples(vector.mowa_ms!/1000):rate)
      assert.equal(t.chapters[0].end,samples(vector.koniec_ms!/1000))
      assert.equal(t.windows[0].end-t.windows[0].start,30*rate)
      assert.equal(t.cues[1].at,t.windows[0].end)
    } else {
      const t=main(make('mind'),text=>text.startsWith('Teraz ty.')?samples(4.7):rate)
      assert.equal(t.windows[0].end-t.chapters.find(c=>c.id==='P04')!.start,samples(vector.do_ms!/1000))
    }
  }
  const t=main(make('reset'))
  assert.equal(t.windows.length,3)
  for(const w of t.windows) {
    assert.equal(w.end-w.start,5*rate)
    assert.ok(t.cues.some(c=>c.at===w.end))
    assert.ok(t.cues.some(c=>c.at+c.length===w.start))
  }
})

test('M03 • long cues never displace a protected change or borrow rest',()=>{
  const t=main(req(raw('G08 G09 A03')),text=>text.startsWith('Krok od')?20*rate:text.startsWith('Zmień nogę')?5*rate:rate)
  const moves=t.windows.filter(w=>w.kind==='move')
  assert.deepEqual(moves.map(w=>(w.end-w.start)/rate),[15,15,30,15,15,15,15])
  assert.equal(moves[0].end,moves[1].start)
  assert.ok(moves[4].start-moves[3].end>=5*rate)
  assert.throws(()=>main(req(raw('G08')),text=>text.startsWith('Na sygnał')?16*rate:rate),/Krok odstawno/)
  const p=raw('F02 F06 F08')
  Object.assign(p.kroki[2],{serie:2,między_s:20,przerwa_po_s:10})
  const repeats=main(req(p))
  assert.deepEqual(repeats.windows.filter(w=>w.kind==='rest').map(w=>(w.end-w.start)/rate),[8,20,8,10])
  assert.equal(repeats.chapters.at(-1)?.series,2)
})

test('M04 • personal thought repeated verbatim, one new key regardless of profile, caption or mix',()=>{
  const copy=defaultCopy()
  const t={id:'user.t',nazwa:'T',zdanie:'Jestem spokojna.',kategoria:'A',kiedy_stosować:'A',co_ci_to_daje:'B'}
  copy.myśli.push(t)
  copy.ustawienia.role.walka=t.id
  const get=()=>script({plan:snapshotMental(copy,'Test'),copy,form:'male'})
  const a=get()
  assert.equal(a.blocks.flatMap(b=>b.lines).filter(l=>l.text===t.zdanie).length,2)
  t.zdanie='Jestem gotowa.'
  const b=get()
  assert.deepEqual([...b.texts].filter(s=>!a.texts.has(s)),[t.zdanie])
  t.kiedy_stosować='Inny opis'
  copy.ustawienia.muzyka=true
  assert.deepEqual(b.texts,get().texts)
  assert.notDeepEqual(script(make('reset')).texts,script({...make('reset'),form:'male'}).texts)
})

test('M05 • serial jobs, no Auto reuse, invalid WAV, retries and late cancellation',async()=>{
  await clearAudio()
  let calls=0,active=0
  const source=async()=>{
    assert.equal(++active,1)
    calls++
    await new Promise(r=>setTimeout(r,5))
    active--
    return fakeWav()
  }
  const c=controller()
  const get=(text='Trzy.')=>recording(text,false,c.signal,silent,source)
  await access('clips','auto|Trzy.',{id:'bad',wav:fakeWav()})
  await access('clips',clipKey('Trzy.'),{id:'bad',wav:new ArrayBuffer(8)})
  const [a,b]=await Promise.all([get(),get(),get('Dwa.')])
  assert.equal(a.id,b.id)
  assert.equal(calls,2)
  assert.equal(b.fresh,false)
  assert.notEqual(clipKey(countText),clipKey(countText,true))
  await assert.rejects(recording('Późno.',false,c.signal,silent,async()=>{c.abort();return fakeWav()}),/abort/i)
  assert.equal(await access('clips',clipKey('Późno.')),undefined)
  await assert.rejects(prepare(make('re5'),levels({},false),c.signal,silent),/abort/i)
})

test('M06 • six endings, countdown ends at zero, no music tail at volume zero',()=>{
  for (const v of vectors.finał) {
    const program=script(make(v.rodzaj==='mental'?'reset':v.rodzaj==='rozgrzewka'?'full_weapon':'re5'))
    const t=timeline(program,(text,count)=>samples((count?v.odliczanie_ms:text===program.finish?v.zdanie_ms:1000)/1000),v.muzyka).at(-1)!
    assert.equal(t.cues.at(-2)!.at+samples(2.8),t.zero)
    assert.equal(t.cues.at(-1)!.at,t.zero+samples(.6))
    assert.equal(t.end-t.zero,samples((v.oczekiwany_koniec_ms-v.baza_ms-v.odliczanie_ms)/1000))
  }
  const jog=main(req(raw('G07')))
  assert.equal(jog.cues.find(c=>c.text===warning)!.at,jog.windows[0].end-10*rate)
  assert.equal(jog.cues.find(c=>c.count)!.at,jog.windows[0].end-3*rate)
})

test('M07 • all 20 handoffs use the selected cue and stop before contact',()=>{
  for(const id of ['full_weapon','short_weapon'] as const)for(const [key,option] of Object.entries(catalog.sparing)){
    const r=make(id)
    r.plan.sparing=key
    const t=main(r)
    assert.equal(t.chapters.at(-1)?.id,'WYB_B')
    assert.equal(t.cues.at(-2)?.text,option.wymiana_zdania_w_WYB_B)
    assert.equal(t.cues.at(-1)?.text,catalog.bloki.WYB_B.zdarzenia[2].tekst)
    assert.ok(t.end>=t.cues.at(-1)!.at+rate+t.fade)
    assert.equal(t.closing,undefined)
  }
})

test('M08 • invalid speech, synthesis failure and storage quota are visible',async()=>{
  const bad=async()=>{throw Error('Brak modelu')}
  await assert.rejects(recording('!!!',false,controller().signal,silent,bad),/tekst/)
  await assert.rejects(recording('Nowa kwestia',false,controller().signal,silent,bad),/Brak modelu/)
  const put=IDBObjectStore.prototype.put
  IDBObjectStore.prototype.put=()=>{throw new DOMException('Quota','QuotaExceededError')}
  try {
    await assert.rejects(recording('Brak miejsca.',false,controller().signal,silent,async()=>fakeWav()),
      e=>errorMessage(e).includes('Brakuje miejsca'))
  } finally {IDBObjectStore.prototype.put=put}
  assert.equal(await access('clips',clipKey('Brak miejsca.')),undefined)
})

test('R06 • pronunciation, original aligned take and validated fallback',()=>{
  assert.equal(pronunciation('Trzy czy trzy','tʃˈɨ tʃɨ tʃɨ'),'t ʃˈɨ tʃɨ t ʃɨ')
  assert.equal(pronunciation('Czas','tʃas'),'tʃas')
  const wav=readFileSync('public/r08/count-safe.wav')
  const pcm=pcmOf(Uint8Array.from(wav).buffer,true)
  assert.equal(align(Float32Array.from(pcm,x=>x/32768)).length,rate*3)
  assert.equal(align(new Float32Array(rate)),null)
})

test('R06 • loop boundary, duck attack, return, closing hold, fade and intentional silence',async()=>{
  const bed=Float32Array.from({length:32*rate},(_,i)=>.1+.4*i/(32*rate))
  assert.ok(Math.abs(loop(bed,31*rate-1)-loop(bed,31*rate))<.001)
  assert.equal(loop(bed,0),bed[31*rate])
  assert.deepEqual([duck(0,-rate,rate,Infinity),duck(rate,rate,Infinity,Infinity),duck(rate*2,rate,Infinity,Infinity),duck(rate*2,rate,Infinity,rate)],[1,.22,1,.22])
  const t=main(req(raw('G08')))
  const clips=new Map(t.cues.flatMap(c=>c.text?[[c.text,new Int16Array(c.length).fill(5000)] as const]:[]))
  for (const music of [0,.5]) {
    const prefs=levels({music,voice:0},false)
    const blob=await mix(t,clips,new Int16Array(rate*3),prefs,bed,controller().signal,silent)
    const pcm=new Int16Array(await blob.arrayBuffer(),44)
    assert.equal(pcm.length,t.end)
    assert.equal(pcm.at(-1),0)
    assert.equal(pcm.some(Boolean),!!music)
  }
})

test('Schulte • three real series results gate audio before P01 without shortening it',()=>{
  const tracks=timeline(script(make('mind')),length,true)
  const series=new SchulteSeries({boardSize:4,boardCount:3,showTimer:false})
  assert.equal(tracks.length,4)
  for(let i=0;i<3;i++){
    series.start(0)
    assert.equal(nextSegment(tracks[i],series.frame()),undefined)
    for(let n=1;n<=16;n++)series.press(n,n*(i+1)*2000)
    assert.equal(nextSegment(tracks[i],series.frame()),i+1)
    assert.equal(nextSegment(tracks[i+1],series.frame()),undefined)
    series.next()
  }
  assert.equal(tracks[3].chapters[0].id,'P01')
  assert.equal(tracks[3].chapters[0].end,rate*20)
  assert.equal(timeline(script(make('reset')),length,true).length,1)
})

test('R07 • invalid counters, missing W10, conditions, changed plans and measured limit block playback',()=>{
  assert.throws(()=>script(req(raw('PRE W12'))))
  assert.throws(()=>script(req(withPlanConditions(raw('PRE W10'),{szpada:false,ściana:true,partnerka:true}))))
  const own=customStep({...pauseExercise(30),nazwa:'Test',kategoria:'Aktywacja',liczniki:[1e9],okna:[{od_ms:0,do_ms:30000,rola:'ruch'}]})
  assert.throws(()=>script(req({...newFreePlan(),kroki:[own]})))
  const input=make('re5')
  const ready={request:structuredClone(input)} as Awaited<ReturnType<typeof prepare>>
  for(const k of ['pain','lostControl','stop','space'])assert.throws(()=>playbackGate(ready,{...input,context:{[k]:k!=='space'}}))
  input.plan.rewizja++
  assert.throws(()=>playbackGate(ready,input),/zmieniły/)
  assert.throws(()=>main(make('re5'),t=>t.startsWith('Dogrzanie.')?samples(3600):rate),/godzinę/)
})

test('R07 • instruction is dose-neutral, accepted second F08 and T068 keep the full ledger',()=>{
  for(const ids of ['F02 F06 F08','F02 F06 F04 F05 F04']){
    const p=raw(ids),done=p.kroki.slice(0,ids.endsWith('8')?3:4),remaining=p.kroki.slice(done.length),repeat=done[2]
    const before=JSON.stringify(p)
    main(req(p))
    assert.equal(JSON.stringify(p),before)
    const change=admission(p,{},{done,remaining,repeat})
    for(const q of change.questions)assert.ok(change.approve(q.id,q.id,p))
    const result=change.commit(p)
    assert.ok(result.applied)
    const t=main(req(result.plan))
    assert.equal(t.chapters.length,p.kroki.length+1)
    const review=check(req(result.plan)).after
    assert.equal(ids.endsWith('8')?review.values.fast:review.lunges,ids.endsWith('8')?4:8)
  }
})

test('Proposal • separate copy, no repeated blocks, no extra intense actions',()=>{
  const p=newPlan('full_weapon'),op=proposal(p)
  assert.equal(op.questions.filter(q=>q.rule==='D05').length,0)
  assert.equal(op.before.values.M,1057)
  assert.equal(op.after.values.M,1144)
  for(const form of ['female','male'] as const){
    const blocks=script({...req(op.candidate),form,proposal:true}).blocks
    assert.deepEqual(blocks.map(b=>b.id),script(make('full_weapon')).blocks.map(b=>b.id))
    for(const id of ['M01','M02','M04','A05']){
      const b=blocks.find(x=>x.id===id)!
      const split=id==='M01'||id==='M02'
      assert.deepEqual(op.candidate.kroki.find(k=>k.migawka?.bazowy_id===id)?.migawka?.liczniki,split?[8,8]:[10,10])
      assert.match(b.lines[0].text!,split?/Osiem razy/:/Po dziesięć na stronę/)
      assert.deepEqual(b.windows.map(w=>(w.end-w.start)/rate),split?[28,28]:[40])
      if(split){
        assert.match(b.lines[2].text!,/Na sygnał: zmień. Lew/)
        assert.equal(b.lines[3].at-b.lines[2].at,samples(id==='M01'?7:5))
      }
    }
  }
  assert.equal(op.after.lunges,6)
  assert.equal(op.after.values.fast,op.before.values.fast)
  assert.equal(op.after.values.acc,op.before.values.acc)
  assert.deepEqual(op.after.blocking,[])
  const t=main({...req(op.candidate),proposal:true})
  assert.equal(t.windows.filter(w=>w.kind==='rest').reduce((a,w)=>a+w.end-w.start,0),94*rate)
})

test('R08.1B • real clip lengths, starts, equal sides, pauses, equipment and finish',()=>{
  const readTrack=(name:string)=>JSON.parse(readFileSync('audits/'+name+'.json','utf8')).tracks.at(-1) as ReturnType<typeof main>
  const reference=readTrack('R08.1/full_weapon')
  const measure=(t:typeof reference)=>(text:string,count?:boolean)=>{
    const cue=t.cues.find(c=>c.text===text && !!c.count===!!count)
    assert.ok(cue,text)
    return cue.length
  }
  const base=script(make('full_weapon'))
  assert.equal(timeline(base,measure(reference),true)[0].end,reference.end)
  const rhythmOnly=timeline({...base,rhythm:true},measure(reference),true)[0]
  assert.equal(rhythmOnly.end,samples(1710.3185034))
  for(const name of ['proposal','short_weapon','re5','re10','re15'] as const){
    const recorded=readTrack((name==='proposal'?'R08.1B/':'R08.1A/')+name)
    const input=name==='proposal'?{...req(proposal(newPlan('full_weapon')).candidate),proposal:true}:make(name)
    const t=main(input,measure(recorded))
    assert.deepEqual(t.windows,recorded.windows)
    assert.deepEqual(JSON.parse(JSON.stringify(t.cues)),recorded.cues)
    assert.equal(t.end,recorded.end)
    assert.equal(t.cues.at(-2)!.at+3*rate,t.zero)
    assert.equal(t.cues.at(-1)!.at,t.zero+samples(.6))
    assert.equal(t.end,t.cues.at(-1)!.at+t.cues.at(-1)!.length+samples(1.2))
    for(const ch of t.chapters){
      const windows=t.windows.filter(w=>w.start>=ch.start&&w.end<=ch.end)
      const moves=windows.filter(w=>w.kind==='move')
      if(ch.id==='PRE')assert.equal(ch.end-t.cues.find(c=>c.at===ch.start)!.length-ch.start,30*rate)
      if(!moves.length)continue
      const cues=t.cues.filter(c=>c.at>=ch.start&&c.at<ch.end)
      const delay=cues[1].at-cues[0].at-cues[0].length
      assert.ok(delay>=samples(1.5)&&delay<=samples(5),ch.id)
      assert.ok(ch.end-cues.at(-1)!.at-cues.at(-1)!.length>=samples(2.25))
      if(name==='proposal'&&['M01','M02'].includes(ch.id)){
        assert.deepEqual(moves.map(w=>w.end-w.start),[28*rate,28*rate])
        assert.equal(cues[3].at,moves[1].start)
      }
    }
    if(name==='proposal'){
      assert.deepEqual(t.chapters.map(c=>c.id),reference.chapters.map(c=>c.id))
      assert.deepEqual(t.windows.filter(w=>w.kind==='rest'||w.kind==='change').map(w=>w.end-w.start),
        reference.windows.filter(w=>w.kind==='rest'||w.kind==='change').map(w=>w.end-w.start))
      assert.equal(t.chapters.find(c=>c.id==='WYB_B')!.end-t.chapters.find(c=>c.id==='WYB_B')!.start,30*rate)
    }
  }
})

test('Personal two-sided script • preserve exact words, dose, delay signal for long narration and retain full recovery',()=>{
  const text='Zostałam przy własnym rytmie. Zmieniaj ułożenie dłoni.'
  const exercise={...pauseExercise(60),kategoria:'Aktywacja',nazwa:'Dłonie',powtórzenia:'Po 4 razy na stronę',
    zdarzenia:[{od_ms:0,typ:'mowa' as const,tekst:text},{od_ms:5000,typ:'sygnał' as const},
      {od_ms:25000,typ:'mowa' as const,tekst:'Zmień stronę.'},{od_ms:35000,typ:'sygnał' as const},
      {od_ms:55000,typ:'mowa' as const,tekst:'Zatrzymaj się.'}],
    okna:[{od_ms:5000,do_ms:25000,rola:'ruch — pierwsza strona'},{od_ms:25000,do_ms:35000,rola:'zmiana strony i odpoczynek'},
      {od_ms:35000,do_ms:55000,rola:'ruch — druga strona'}]}
  const input=req({...newFreePlan(),kroki:[customStep(exercise)]})
  input.form='male'
  const t=main(input,(s)=>s===text?rate*12:rate)
  assert.equal(t.cues[0].text,text)
  assert.ok(t.cues[1].text?.includes(exercise.powtórzenia))
  assert.ok(t.windows[0].start>rate*12)
  assert.deepEqual(t.windows.map(w=>(w.end-w.start)/rate),[20,10,20])
  assert.equal(t.cues.filter(c=>c.text===undefined).length,2)
})

test('A cached mix is reused across fresh UID values and superseded on parameter or clip change',async()=>{
  await clearAudio()
  const plan=()=>req(raw('G08'))
  const source=script(plan())
  for(const text of source.texts)await access('clips',clipKey(text),{wav:fakeWav(),id:text})
  await access('clips',clipKey(countText,true),{wav:fakeWav(rate*3),id:'aligned'})
  const run=(voice:number)=>prepare(plan(),levels({enabled:false,voice},false),controller().signal,silent)
  const first=await run(1)
  assert.equal(first.stats.fresh,0)
  assert.equal((await run(1)).stats.hits,1)
  const quieter=await run(.5)
  assert.equal(quieter.stats.hits,0)
  assert.equal(quieter.stats.fresh,0)
  await access('clips',clipKey(source.finish!),{wav:fakeWav(),id:'new'})
  assert.equal((await run(.5)).stats.hits,0)
  const pcm=new Int16Array(await first.blobs[0].arrayBuffer(),44)
  const signal=first.tracks[0].cues.find(c=>!c.text)!
  assert.equal(pcm[0],1000)
  assert.equal(pcm[9*rate],0)
  assert.ok(pcm.subarray(signal.at,signal.at+signal.length).some(x=>x>2000))
  assert.equal(pcm.at(-1),1000)
})
