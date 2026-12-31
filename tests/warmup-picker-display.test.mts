import assert from 'node:assert/strict'
import {test} from 'node:test'
import {pickerFactoryText,pickerOwnText} from '../src/modules/warmup-picker-display.ts'
import {catalog,clock,defaultCopy,factoryStep,selectExercise,stepSeconds,newFreePlan,insertPlanExercises,sourceId,pauseExercise} from '../src/modules/warmup-plan.ts'
import {librarySections,librarySelectionAlternatives,libraryVariantDescription,libraryVariantOpen} from '../src/modules/warmup-library.ts'

test('R07.2E: etykieta dawki lub czasu, pełen opis bez automatycznego wysiłku, katalog niezmienny',()=>{
  const before=JSON.stringify(catalog)
  assert.equal(pickerFactoryText('G08').metric,'15 + 15 s')
  assert.equal(pickerFactoryText('A01').metric,'10 powtórzeń')
  assert.equal(pickerFactoryText('M01').metric,'Po 6 na każdą nogę (12 razem)')
  assert.equal(pickerFactoryText('A03').metric,'2 × 15 s na każdą nogę')
  assert.equal(pickerFactoryText('M05').dose,catalog.indeks.M05.dawka_na_ekran)
  for(const [id,index] of Object.entries(catalog.indeks))if(index.rodzaj==='ruch'||id==='PRE'){
    const text=pickerFactoryText(id)
    assert.equal(text.name,catalog.bloki[id].nazwa)
    if(id!=='PRE'&&!/^\d+ s$/.test(index.dawka_na_ekran))assert.ok(text.dose.startsWith(index.dawka_na_ekran),id)
    assert.ok(text.timing.endsWith(clock(catalog.bloki[id].czas_s)))
    assert.ok(text.description)
    assert.ok(!text.description.includes('Orientacyjny wysiłek:'),id)
  }
  assert.ok(libraryVariantDescription('G08').includes('Orientacyjny wysiłek: 3–4'))
  assert.equal(JSON.stringify(catalog),before)
})
test('R07.2E: własne ćwiczenie — opis i dawka niezmienione',()=>{
  const e={...pauseExercise(45),nazwa:'Moje ćwiczenie',opis:'Opis wykonania',powtórzenia:'6 powtórzeń'}
  assert.deepEqual(pickerOwnText(e),{name:e.nazwa,metric:'6 powtórzeń',dose:e.powtórzenia,description:e.opis,timing:'Całość z głosem: 45 s',condition:''})
  const timed={...e,powtórzenia:'15 s na każdą nogę'}
  assert.equal(pickerOwnText(timed).metric,'15 s na każdą nogę')
  assert.equal(pickerOwnText(timed).dose,timed.powtórzenia)
})
test('R07.2E: zachowanie wyboru wariantów, ulubionych, sumy i automatycznej kolejności',()=>{
  const copy=defaultCopy();copy.ustawienia.ulubione=['G08','T2']
  const visible=librarySections(copy,{favorite:true}).flatMap(s=>s.cards).filter(c=>c.kind==='factory')
  assert.deepEqual(visible.flatMap(c=>c.visibleIds),['T2','G08'])
  assert.ok(visible.every(c=>c.ids.length===1||libraryVariantOpen(c,[])))
  let selected:ReturnType<typeof factoryStep>[]=[]
  for(const id of ['M01','G08','G07','T2'])selected=selectExercise(selected,factoryStep(id),librarySelectionAlternatives(id))
  assert.deepEqual(selected.map(sourceId),['M01','G08','T2'])
  assert.equal(selected.reduce((n,s)=>n+stepSeconds(s),0),224)
  assert.deepEqual(insertPlanExercises(newFreePlan(),selected).kroki.map(sourceId),['T2','G08','M01'])
})


test('Krótkie opisy: wszystkie fabryczne ruchy, bez komend przejścia i zbędnych zaprzeczeń',()=>{
  // R07.3D removed PRE from the picker. It is an organizational step.
  const ids=Object.entries(catalog.indeks).filter(([,index])=>index.rodzaj==='ruch').map(([id])=>id)
  assert.equal(ids.length,48)
  for(const id of ids){
    const description=libraryVariantDescription(id,false)
    assert.ok(description,id)
    assert.doesNotMatch(description,/przodem do trasy|końcowa komenda|zakończenie w swobodnym|nie jest to|zadanie końcowe|orientacyjny wysiłek/i,id)
    assert.equal(pickerFactoryText(id).description,description,id)
  }
  assert.match(libraryVariantDescription('G08',false),/Odstawiaj stopę/)
  assert.equal(libraryVariantDescription('G03',false),libraryVariantDescription('G08',false))
  assert.equal(libraryVariantDescription('G07',false),libraryVariantDescription('T2',false))
  assert.equal(libraryVariantDescription('A01',false),libraryVariantDescription('P3',false))
})
