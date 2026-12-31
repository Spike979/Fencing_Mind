import assert from 'node:assert/strict'
import { test } from 'node:test'
import { librarySections,librarySelectionAlternatives,libraryVariantOpen,setLibraryVariantOpen,type FactoryCard } from '../src/modules/warmup-library.ts'
import { catalog,defaultCopy,physicalIds,pauseExercise,factoryStep,selectExercise,newFreePlan,insertPlanExercises,sourceId,type Exercise } from '../src/modules/warmup-plan.ts'

const factoryCards=(sections=librarySections())=>sections.flatMap(s=>s.cards.filter((card):card is FactoryCard=>card.kind==='factory'))
const ids=(sections=librarySections())=>factoryCards(sections).flatMap(card=>card.visibleIds)
const phaseKeys=['Rozgrzanie','Mobilizacja','Aktywacja','Praca nóg','Dynamika','Praca ręki i dystans','Zakończenie solo']
test('R07.2C: kompletność 47 bloków ruchowych bez przygotowania szpady, bez duplikatów',()=>{
  const before=JSON.stringify(catalog),sections=librarySections(),actual=ids(sections)
  const expected=Object.entries(catalog.indeks).filter(([id,ix])=>(ix.rodzaj==='ruch'&&id!=='G03')).map(([id])=>id)
  assert.equal(expected.length,47);assert.deepEqual([...actual].sort(),expected.sort());assert.equal(new Set(actual).size,actual.length)
  assert.deepEqual(sections.map(s=>s.key),phaseKeys)
  for(const family of physicalIds)for(const step of catalog.programy[family].kroki)if(catalog.indeks[step.id].rodzaj==='ruch')assert.ok(actual.includes(step.id),step.id)
  assert.deepEqual(ids(librarySections(undefined,{scope:'extra'})).sort(),[...catalog.dodatkowe_solo].sort())
  assert.equal(factoryCards().some(card=>card.ids.includes('PRE')),false)
  for(const id of ['K01','K03'])assert.equal(factoryCards().find(card=>card.ids.includes(id))?.selectable,false)
  assert.equal(JSON.stringify(catalog),before)
})
test('R07.2C: rozgrzanie, mobilizacja i dogrzewanie trafiają przed pracę szermierczą',()=>{
  const sections=librarySections(),phase=(id:string)=>sections.findIndex(s=>factoryCards([s]).some(card=>card.ids.includes(id)))
  for(const [id,ix] of Object.entries(catalog.indeks))if(ix.rodzaj==='ruch'&&!['G03','M07'].includes(id))assert.equal(sections[phase(id)].key,ix.grupa,id)
  for(const id of ['G01','G02','G04','G05','G07','G08','G09','T2','T10','T15'])assert.equal(phase(id),0,id)
  for(const id of ['M03','K3'])assert.equal(phase(id),1,id)
  const ordered=ids()
  for(const [a,b] of [['G07','G08'],['F06','F04'],['W10','N01'],['N02','N01']])assert.ok(ordered.indexOf(a)<ordered.indexOf(b),a+' -> '+b)
  const plan=insertPlanExercises(newFreePlan(),['W10','M03','T10'].map(factoryStep))
  const inLibrary=ordered.filter(id=>plan.kroki.some(s=>s.id===id))
  assert.deepEqual(inLibrary,['T10','M03','W10'])
  assert.deepEqual(plan.kroki.map(sourceId),['T10','M03','PRE','W10'])
  assert.equal(plan.kroki[2].automatyczne_przygotowanie,true)
})
test('R07.2C: wszystkie warianty rozwinięte domyślnie, zwijanie i filtr nie naruszają wyboru',()=>{
  const groups=factoryCards().filter(card=>card.ids.length>1)
  assert.ok(groups.length>=5)
  for(const card of groups)assert.equal(libraryVariantOpen(card,[]),true)
  const trucht=groups.find(card=>card.title==='Trucht')!
  assert.deepEqual(trucht.ids.filter(id=>catalog.bloki[id].nazwa==='Trucht').map(id=>catalog.bloki[id].czas_s),[250,130,145,220])
  assert.deepEqual(groups.find(card=>card.title==='Półprzysiady')?.ids.length,2)
  let selected=selectExercise([],factoryStep('G07'),librarySelectionAlternatives('G07'))
  selected=selectExercise(selected,factoryStep('M01'))
  const saved=structuredClone(selected),closed=setLibraryVariantOpen([],trucht.key,false)
  assert.equal(libraryVariantOpen(trucht,closed),false)
  const copy=defaultCopy();copy.ustawienia.ulubione=['T2','M01']
  const filtered=factoryCards(librarySections(copy,{query:'trucht',favorite:true}))[0]
  assert.deepEqual(filtered.visibleIds,['T2']);assert.deepEqual(filtered.ids,trucht.ids)
  assert.equal(libraryVariantOpen(filtered,closed),false)
  assert.deepEqual(selected,saved)
  assert.equal(libraryVariantOpen(filtered,setLibraryVariantOpen(closed,trucht.key,true)),true)
  selected=selectExercise(selected,factoryStep('T2'),librarySelectionAlternatives('T2'))
  assert.deepEqual(selected.map(s=>s.id),['M01','T2'])
})
test('R07.2C: własne ćwiczenia i ulubione we właściwych grupach, bez wnioskowania z nazwy',()=>{
  const own=(id:string,nazwa:string,kategoria:string,extra:Partial<Exercise>={}):Exercise=>({...pauseExercise(60),id,nazwa,kategoria,...extra})
  const copy=defaultCopy(),before=JSON.stringify(catalog)
  copy.ćwiczenia=[
    own('user.m','Praca ze szpadą','Mobilizacja'),
    own('user.w','Moje ćwiczenie','Praca nóg',{wymagania:['szpada']}),
    own('user.g','Moja aktywacja','Rozgrzanie'),
    own('user.source','Nazwa dowolna','Dynamika',{bazowy_id:'M01'}),
  ]
  copy.ustawienia.ulubione=['user.m','user.w','T10','M03']
  const snapshot=structuredClone(copy),sections=librarySections(copy)
  const ownPhase=(id:string)=>sections.find(s=>s.cards.some(c=>c.kind==='own'&&c.exercise.id===id))?.key
  assert.equal(ownPhase('user.m'),'Mobilizacja');assert.equal(ownPhase('user.w'),'Praca ręki i dystans')
  assert.equal(ownPhase('user.g'),'Rozgrzanie');assert.equal(ownPhase('user.source'),'Mobilizacja')
  const favorite=librarySections(copy,{favorite:true})
  const visible=favorite.flatMap(s=>s.cards.flatMap(c=>c.kind==='own'?[c.exercise.id]:c.visibleIds))
  assert.deepEqual([...visible].sort(),[...copy.ustawienia.ulubione].sort())
  assert.deepEqual(favorite.map(s=>s.key),['Rozgrzanie','Mobilizacja','Praca ręki i dystans'])
  assert.deepEqual(librarySections(copy,{group:'Mobilizacja',favorite:true}).flatMap(s=>s.cards.flatMap(c=>c.kind==='own'?[c.exercise.id]:c.visibleIds)).sort(),['M03','user.m'])
  assert.deepEqual(copy,snapshot);assert.equal(JSON.stringify(catalog),before)
})
