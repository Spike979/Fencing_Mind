import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { librarySections,libraryVariantDescription,librarySelectionAlternatives,libraryVariantOpen,type FactoryCard } from '../src/modules/warmup-library.ts'
import { stepCatalog, catalog, defaultCopy, factoryStep, customStep, selectExercise, insertPlanExercises, newFreePlan, newPlan, planOrderProblems, sourceId, savePlan, validateWarmup, toggleFavorite, isFavorite, type Exercise } from '../src/modules/warmup-plan.ts'
import { readWarmup,writeWarmup,exportBackup,importBackup } from '../src/data/db.ts'

const cards=(sections=librarySections())=>sections.flatMap(s=>s.cards.filter((c):c is FactoryCard=>c.kind==='factory'))
const family=(id:string)=>cards().find(c=>c.ids.includes(id))!
const baseline=JSON.parse(readFileSync(new URL('../audits/R07.2D/scenariusze-przed.json',import.meta.url),'utf8'))
const sha=(o:unknown)=>createHash('sha256').update(JSON.stringify(o)).digest('hex')

test('R07.2D: 47 ruchów bez kroku organizacyjnego, 28 rodzin, dwa kontekstowe, 11 grup, zachowana klasyfikacja',()=>{
  const all=cards(),ids=all.flatMap(c=>c.ids)
  assert.equal(all.length,30)
  assert.equal(all.filter(c=>c.ids.length>1).length,11)
  assert.equal(ids.length,47);assert.equal(new Set(ids).size,47)
  assert.deepEqual([...ids].sort(),Object.entries(catalog.indeks).filter(([id,i])=>(i.rodzaj==='ruch'&&id!=='G03')).map(([id])=>id).sort())
  for(const s of librarySections())for(const c of cards([s]))for(const id of c.ids)if(id!=='PRE'&&id!=='M07')assert.equal(s.key,catalog.indeks[id].grupa,id)
  assert.deepEqual(cards(librarySections(undefined,{scope:'extra'})).flatMap(c=>c.visibleIds).sort(),[...catalog.dodatkowe_solo].sort())
  for(const c of all.filter(c=>c.ids.length>1))assert.ok(libraryVariantOpen(c,[]))
})

test('R07.2D: 28 zatwierdzonych rodzin, rozróżnienia techniczne widoczne i kontekst niezmienny',()=>{
  const families=catalog.r07_3.karty.map(c=>c.warianty)
  for(const ids of families){
    assert.deepEqual(family(ids[0]).ids,ids)
    for(const id of ids)assert.ok(libraryVariantDescription(id),id)
  }
  for(const [a,b] of [['G05','G02'],['G04','G09'],['K3','M05'],['F04','F05'],['W10','N03'],['M07','A02'],['N02','K01']]){
    assert.notEqual(libraryVariantDescription(a),libraryVariantDescription(b),a+'/'+b)
  }
  assert.equal(family('M07').key,family('A02').key)
  assert.notEqual(family('N01').key,family('F04').key)
  assert.notEqual(family('N02').key,family('K01').key)
  assert.equal(family('K01').selectable,false);assert.equal(family('K03').selectable,false)
  const warm=cards(librarySections(undefined,{group:'Rozgrzanie'}))
  assert.deepEqual(warm.map(c=>c.ids[0]),['G05','G01','G07','G08'])
})

test('R07.2D: filtr po dawnej nazwie, sprzęcie, pochodzeniu i ulubionych nie gubi tożsamości',()=>{
  const copy=defaultCopy()
  copy.ustawienia.ulubione=['G03','G08','W10','N03','T15']
  const snapshot=structuredClone(copy)
  const visible=(filters:Parameters<typeof librarySections>[1])=>cards(librarySections(copy,filters)).flatMap(c=>c.visibleIds)
  assert.deepEqual(visible({query:'Bieg bokiem krokiem odstawno-dostawnym'}),['G08'])
  assert.deepEqual(visible({query:'Trucht w miejscu'}),['G04'])
  assert.deepEqual(visible({query:'sięganie w przód'}),['M05'])
  assert.deepEqual(visible({group:'Rozgrzanie',favorite:true}),['T15','G08'])
  assert.deepEqual(visible({scope:'extra',query:'odstawno-dostawny'}),[])
  assert.deepEqual(visible({query:'Wyprost ręki',condition:'szpada'}),['W10','W12'])
  assert.deepEqual(visible({query:'Wyprost ręki',condition:'bez sprzętu'}),['N03'])
  assert.deepEqual(copy,snapshot)
  assert.equal(isFavorite(toggleFavorite(copy,'G03'),'G08'),false)
})

test('R07.2D: niezależny wybór technik, zastępowanie tylko zatwierdzonego wariantu czasu i automatyczna kolejność',()=>{
  let selected:ReturnType<typeof factoryStep>[]=[]
  for(const id of ['N01','N02','W12','W10','F05','F04','F06','F02','M05','K3','G08','G07','G04','T2']){
    selected=selectExercise(selected,factoryStep(id),librarySelectionAlternatives(id))
  }
  assert.ok(!selected.some(s=>s.id==='G07'));assert.ok(selected.some(s=>s.id==='T2'))
  for(const id of ['G04','G08','K3','M05','F04','F05','W10','W12'])assert.ok(selected.some(s=>s.id===id),id)
  const ordered=insertPlanExercises(newFreePlan(),selected)
  assert.deepEqual(planOrderProblems(ordered),[])
  const ids=ordered.kroki.map(sourceId)
  for(const [a,b] of [['T2','M05'],['F06','F04'],['F04','F05'],['PRE','W10'],['W10','W12'],['N02','N01']])assert.ok(ids.indexOf(a)<ids.indexOf(b),a+'/'+b)
  let side=selectExercise([],factoryStep('G08'),librarySelectionAlternatives('G08'))
  side=selectExercise(side,factoryStep('G03'),librarySelectionAlternatives('G03'))
  assert.deepEqual(side,[])
  for(const [a,b] of [['G07','T15'],['A01','P3'],['A04','SHORT'],['F02','TWO'],['F03','PRO'],['F06','STOP']]){
    const first=selectExercise([],factoryStep(a),librarySelectionAlternatives(a))
    assert.deepEqual(selectExercise(first,factoryStep(b),librarySelectionAlternatives(b)).map(s=>s.id),[b])
  }
})

test('R07.2D: archiwalny przebieg 7 fabrycznych scenariuszy identyczny z migawką sprzed zmian',()=>{
  const catalog=stepCatalog({...factoryStep('G08'),wersja:'R07B-1.0'})
  assert.equal(sha(catalog),baseline.catalogSha256)
  for(const [id,p] of Object.entries(catalog.programy)){
    const after={seconds:p.czas_s,occurrences:p.kroki.length,events:p.kroki.reduce((n,s)=>n+catalog.bloki[s.id].zdarzenia.length,0),sha256:sha({program:p,steps:p.kroki.map(s=>({step:s,block:catalog.bloki[s.id],index:catalog.indeks[s.id],absoluteEvents:catalog.bloki[s.id].zdarzenia.map(e=>({...e,od_s:s.od_s+e.od_s}))})),finish:catalog.finał,sparring:catalog.sparing})}
    assert.deepEqual(after,baseline.programs[id],id)
  }
})

test('R07.2D: starsza kopia, dawne identyfikatory, własne ćwiczenie, ulubione i zapis planu bez migracji',async()=>{
  const legacy=JSON.parse(readFileSync(new URL('../docs/R07B_v1.0/Testy/Kopia_przyklad.json',import.meta.url),'utf8'))
  let copy=validateWarmup(legacy)
  const plan=newPlan('full_weapon')
  const own:Exercise={id:'user.r072d.own',nazwa:'Moja kopia kroku w bok',opis:'Krok w bok z zachowaniem odstępu stóp.',kategoria:'Rozgrzanie',wymagania:[],wypady:0,serie_szybkie:0,poziom:'umiarkowana',powtórzenia:catalog.indeks.G03.dawka_na_ekran,czas_s:55,pochodzenie:'kopia',bazowy_id:'G03',kontrola:'do sprawdzenia',zdarzenia:catalog.bloki.G03.zdarzenia.map(e=>e.typ==='mowa'?{od_ms:e.od_s*1000,typ:'mowa',tekst:e.tekst!}:{od_ms:e.od_s*1000,typ:'sygnał'}),okna:catalog.indeks.G03.chronione_odcinki_ruchu_s.map(([lo,hi])=>({od_ms:lo*1000,do_ms:hi*1000,rola:'ruch'}))}
  copy=savePlan(copy,plan)
  const second=newPlan('full_weapon',true)
  second.kroki=[factoryStep('G08'),factoryStep('G03'),customStep(own)]
  copy=savePlan(copy,second)
  copy.ustawienia.ulubione=[...new Set([...copy.ustawienia.ulubione,'G08','G03','T15',own.id])]
  const snapshot=structuredClone(copy)
  await writeWarmup(copy)
  const data=await exportBackup()
  await writeWarmup(defaultCopy())
  await importBackup(data)
  const read=await readWarmup()
  assert.deepEqual(read,snapshot)
  assert.deepEqual(librarySections(read,{favorite:true}).flatMap(s=>s.cards).filter(c=>c.kind==='factory').flatMap(c=>c.visibleIds).filter(id=>id==='G08'||id==='G03'),['G08'])
  assert.ok(librarySections(read,{favorite:true}).some(s=>s.cards.some(c=>c.kind==='own'&&c.exercise.id===own.id)))
})
