import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { expandedEvents, programIds, readWarmupCatalog } from '../src/modules/warmup-data.ts'
import { catalog, legacy, defaultCopy, factoryStep, newFreePlan, newPlan, physicalIds, insertPlanExercises, inspectPlan, planOrderProblems, planTime, stepEvents, selectExercise, activeSteps, fitPlan, finalTimeMs } from '../src/modules/warmup-plan.ts'
import { librarySections, librarySelectionAlternatives } from '../src/modules/warmup-library.ts'
import { pickerFactoryText } from '../src/modules/warmup-picker-display.ts'

const file=(path:string)=>readFileSync(new URL('../docs/R07_3_Pakiet_Wdrozeniowy_v1.1/'+path,import.meta.url))
const lines=(path:string)=>file(path).toString().trim().split(/\r?\n/)
const csv=(name:string)=>lines('R07_3_'+name+'.csv').slice(1).map(l=>[...l.matchAll(/(?:^|;)(?:"((?:[^"]|"")*)"|([^;]*))/g)].map(m=>(m[1]??m[2]).replace(/""/g,'"')))
const raw=()=>JSON.parse(file('R07_3_Dane_v1.1.json').toString())
const data=catalog.r07_3

test('R07.3 — źródła, 67 identyfikatorów, mental, lektor i sparingi',()=>{
  for(const row of lines('SUMY_SHA256.txt')){
    const [sha,path]=row.split(/\s+/)
    assert.equal(createHash('sha256').update(file(path)).digest('hex'),sha)
  }
  assert.deepEqual(legacy,JSON.parse(file('Zrodla/R07B_v1.0.json').toString()))
  assert.deepEqual(legacy.bloki,JSON.parse(file('Zrodla/Scenariusze_v1.4.json').toString()).bloki)
  assert.deepEqual(Object.keys(catalog.bloki).sort(),Object.keys(legacy.bloki).sort())
  assert.equal(Object.keys(catalog.bloki).length,67)
  const updated=raw(),original=JSON.parse(file('Zrodla/R07B_v1.0.json').toString())
  for(const k of ['mental','lekcja','sparing','komunikaty_systemowe','finał','audio'])assert.deepEqual(updated[k],original[k])
  for(const id of ['mind','reset']){
    assert.deepEqual(catalog.programy[id],legacy.programy[id])
    for(const s of catalog.programy[id].kroki){
      assert.deepEqual(catalog.bloki[s.id],legacy.bloki[s.id])
      assert.deepEqual(catalog.indeks[s.id],legacy.indeks[s.id])
    }
  }
  assert.ok(Object.isFrozen(data.bloki_ruchowe.M01.dawka_strukturalna.segmenty))
})

test('R07.3 — 48 rekordów audytu, 47 ruchów, 45 wariantów i 28 kart',()=>{
  const audit=csv('Audyt_48'),ids=Object.keys(data.bloki_ruchowe)
  assert.equal(audit.length,48)
  assert.deepEqual(audit.map(row=>row[0]).sort(),ids.sort())
  assert.deepEqual(ids,Object.keys(legacy.indeks).filter(k=>legacy.indeks[k].rodzaj==='ruch').sort())
  const choices=data.karty.flatMap(c=>c.warianty)
  assert.equal(data.karty.length,28)
  assert.equal(choices.length,45)
  assert.deepEqual([...choices,...data.tylko_w_kontekście].sort(),ids.filter(k=>k!=='G03'))
  assert.deepEqual(catalog.bloki.G03,catalog.bloki.G08)
  assert.equal(factoryStep('G03').id,'G08')
  for(const [id,,old,,,,dose,total,motion] of audit){
    assert.equal(Number(old),legacy.bloki[id].czas_s)
    assert.equal(dose,data.bloki_ruchowe[id].dawka)
    assert.equal(Number(total),catalog.bloki[id].czas_s)
    assert.equal(Number(motion),data.bloki_ruchowe[id].ruch_s)
  }
  for(const line of lines('Weryfikacja/doses.tsv')){
    const [id,name,dose,intro]=line.split('|')
    const m=data.bloki_ruchowe[id]
    assert.deepEqual([m.nazwa,m.dawka,m.wprowadzenie],[name,dose,intro],id)
  }
})

test('R07.3 — wszystkie zdarzenia i pozycje osi czasu zgodne z CSV',()=>{
  const events=expandedEvents(catalog)
  assert.equal(events.length,428)
  assert.deepEqual(events.map(({program,step,event,time})=>[catalog.programy[program].nazwa,step.id,String(time),String(event.od_s),event.typ,event.tekst??'']),csv('Lektor'))
  const chronology=csv('Chronologia')
  assert.equal(chronology.length,113)
  assert.deepEqual(programIds.flatMap(id=>catalog.programy[id].kroki.map((s,i)=>[catalog.programy[id].nazwa,String(i+1),s.id,s.nazwa,String(s.od_s),String(s.do_s),String(s.czas_s),String(data.bloki_ruchowe[s.id]?.ruch_s??0),s.ze_szpadą?'True':'False'])),chronology.map(row=>[...row.slice(0,8),row[9]]))
  assert.deepEqual(data.podsumowanie_programów,JSON.parse(file('R07_3_Podsumowanie.json').toString()))
})

test('R07.3 — chronione okna, zapas wypowiedzi, liczby i strony',()=>{
  const speech=(t:string)=>Math.max(2,Math.ceil(t.trim().split(/\s+/).length/2.1)+1)
  for(const [id,m] of Object.entries(data.bloki_ruchowe)){
    const index=catalog.indeks[id]
    assert.deepEqual(m.zdarzenia,catalog.bloki[id].zdarzenia)
    assert.deepEqual(index.planowane_starty_sygnału_s,index.chronione_odcinki_ruchu_s.map(w=>w[0]))
    for(const [i,w] of m.odcinki.entries()){
      assert.ok(w.od_s<w.do_s&&w.do_s<=m.czas_s&&(!i||w.od_s>=m.odcinki[i-1].do_s),id)
    }
    for(const [i,e] of m.zdarzenia.entries()){
      const end=e.od_s+(e.typ==='mowa'?speech(e.tekst!):1)
      assert.ok(end<=(m.zdarzenia[i+1]?.od_s??m.czas_s),id)
      if(i===m.zdarzenia.length-1)assert.equal(end,m.czas_s,id)
    }
    assert.doesNotMatch(JSON.stringify(pickerFactoryText(id)),/12 stron|ALIAS|\bG0[38]\b/)
  }
  for(const id of ['M01','M02','A04'])assert.equal(pickerFactoryText(id).metric,'Po 6 na każdą nogę (12 razem)')
  assert.equal(pickerFactoryText('M04').metric,'Po 8 w każdą stronę (16 razem)')
  assert.equal(pickerFactoryText('A03').metric,'2 × 15 s na każdą nogę')
  assert.deepEqual(catalog.indeks.G08.chronione_odcinki_ruchu_s,[[12,27],[27,42]])
  assert.equal(pickerFactoryText('G08').timing,'Całość z głosem: 44 s')
  assert.deepEqual(catalog.indeks.A03.chronione_odcinki_ruchu_s.map(([a,b])=>b-a),[15,15,15,15])
  assert.equal(data.bloki_ruchowe.G09.ruch_s,30)
  assert.equal(catalog.indeks.G09.chronione_odcinki_ruchu_s.length,1)
  assert.deepEqual(['F04','F05','F08','N01'].map(id=>data.bloki_ruchowe[id].odcinki.filter(w=>w.typ==='regeneracja').map(w=>w.do_s-w.od_s)),[[8],[8],[8],[10]])
  const pre=raw().bloki.PRE
  assert.equal(pre.cisza_po_wypowiedzi_s,30)
  assert.equal(pre.czas_s,speech(pre.zdarzenia[0].tekst)+30)
  for(const field of ['liczba','okno_s']){
    const bad=raw()
    bad.r07_3.bloki_ruchowe.M01.dawka_strukturalna.segmenty[0][field]=0
    assert.throws(()=>readWarmupCatalog(bad),/M01/)
  }
})

test('R07.3 — pięć planów, finał po zerze, 20 przekazań do sparingu',()=>{
  assert.deepEqual(physicalIds.map(id=>planTime(newPlan(id)).seconds),[1719,1200,298,599,898])
  assert.deepEqual(physicalIds.map(id=>inspectPlan(newPlan(id)).lunges),[6,6,0,2,2])
  const full=newPlan('full_weapon').kroki.map(s=>s.id)
  assert.ok(full.indexOf('F07')<full.indexOf('F04'))
  for(const id of physicalIds){
    const p=newPlan(id),ids=p.kroki.map(s=>s.id)
    assert.deepEqual(inspectPlan(p).blocking,[])
    assert.deepEqual(planOrderProblems(p),[])
    assert.ok(!ids.includes('G03'))
    assert.equal(inspectPlan(p).speed,1)
    const base=planTime(p).base*1000
    assert.equal(finalTimeMs(base,2800,600,1850,true,1200),base+6450)
    assert.equal(finalTimeMs(base,2800,600,1850,false,1200),base+5250)
    if(!catalog.programy[id].szpada){assert.ok(catalog.programy[id].kroki.every(k=>!k.ze_szpadą));continue}
    assert.equal(ids[ids.indexOf('PRE')+1],'W10')
    for(const [spar,task] of Object.entries(catalog.sparing)){
      p.sparing=spar
      const steps=activeSteps(p),last=steps.at(-1)!
      assert.equal(last.id,'WYB_B')
      assert.equal(stepEvents(last,spar)[1].tekst,task.wymiana_zdania_w_WYB_B)
      assert.equal(stepEvents(last,spar).at(-1)?.tekst,catalog.bloki.WYB_B.zdarzenia.at(-1)?.tekst)
      assert.equal(activeSteps(p,false).at(-1)?.id,'END')
      assert.equal(planTime(p).seconds,planTime(p).base+task.czas_z_zejściem_s+20)
    }
  }
})

test('R07.3 — wielowybór w losowej kolejności, fazy wariantów i brak przymusu G08',()=>{
  const variants=librarySections(defaultCopy(),{group:'Mobilizacja'}).flatMap(s=>s.cards.flatMap(c=>c.kind==='factory'?c.visibleIds:[]))
  assert.ok(variants.includes('M07')&&!variants.includes('A02'))
  let seed=73
  for(let n=0;n<16;n++){
    const ids=['F04','M07','A02','G07','F06','W11','PRE','W10','N01','N02','F07','F02','F08','F05']
    for(let i=ids.length-1;i>0;i--){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const j=seed%(i+1)
      ;[ids[i],ids[j]]=[ids[j],ids[i]]
    }
    const selected=ids.reduce<ReturnType<typeof factoryStep>[]>((a,id)=>selectExercise(a,factoryStep(id),librarySelectionAlternatives(id)),[])
    const p=insertPlanExercises(newFreePlan(),selected)
    assert.equal(p.kroki.length,ids.length)
    assert.deepEqual(p.kroki.slice(0,3).map(s=>s.id),['G07','M07','A02'])
    assert.deepEqual(planOrderProblems(p),[])
    assert.deepEqual(inspectPlan(p).blocking,[])
  }
  const plan=insertPlanExercises(newFreePlan(),[factoryStep('T2')])
  assert.equal(fitPlan({...plan,budżet_s:250}).proposal?.kroki[0].id,'G07')
  assert.equal(fitPlan({...plan,budżet_s:249}).proposal,null)
})

