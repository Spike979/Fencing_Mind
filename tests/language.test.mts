import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { defaults } from '../src/data/model.ts'
import { isLanguageForm, languageOptions, profileTitle } from '../src/language.ts'
import { exportBackup, importBackup, readSetting, writeSetting, writeWarmup } from '../src/data/db.ts'
import { parseBackup } from '../src/data/backup.ts'
import { factoryText } from '../src/modules/warmup-language.ts'
import { librarySections, libraryVariantDescription } from '../src/modules/warmup-library.ts'
import { pickerFactoryText } from '../src/modules/warmup-picker-display.ts'
import {
  catalog, customStep, defaultCopy, displayedStepName, exerciseDescription, factoryStep,
  legacy, mentalPreview, newPlan, planTime, reopenMental, reviseMental, savePlan, snapshotMental,
  sourceId, speechCacheKey, spokenEvents, stepEvents, thoughts, validateWarmup,
  type Occurrence, type Plan, type WarmupCopy,
} from '../src/modules/warmup-plan.ts'

const femaleOnly=/rywalk|rywalce|cofnęłaś|chciała usiąść|sama wybieram|ruszyła[mś]|widziałaś|jej (przyspieszenie|ręki|rytmie|linię|odwrót)|zawodnicz|partnerk/i
const maleOnly=/\brywal(?:a|em|u)?\b|cofnąłeś|chciał usiąść|sam wybieram|ruszyłe[mś]|widziałeś|jego (przyspieszenie|ręki|rytmie|linię|odwrót)|zawodnika|partnera/i
const allText=(value:unknown):string[]=>typeof value==='string'?[value]:
  value && typeof value==='object'?Object.values(value).flatMap(allText):[]
const forms=['female','male'] as const
const preview=(p:Plan,c:WarmupCopy,form:typeof forms[number])=>p.kroki.flatMap(step=>
  spokenEvents(step,p.sparing,c,form).flatMap(e=>e.typ==='mowa'?[e.tekst]:[]))

test('L01–03, L10–11 • no inference, many changes, old and new full backups, rollback',async()=>{
  assert.deepEqual(languageOptions.map(o=>o.label),['Kobieta','Mężczyzna'])
  assert.deepEqual(defaults.language,{})
  assert.equal(isLanguageForm('Alicja'),false)
  const copy=defaultCopy()
  const plan=snapshotMental(copy,'Trening')
  for(const s of plan.kroki)delete s.myśl_id
  await writeWarmup(savePlan(copy,plan))
  await writeSetting('preferences',{rewardSounds:false,reducedMotion:true})
  const old=await exportBackup()
  assert(!old.data.settings.language)
  await importBackup(old)
  assert.equal(await readSetting('language'),undefined)
  for(const form of [...forms,...forms]){
    await writeSetting('language',{form})
    const saved=parseBackup(JSON.stringify(await exportBackup()))
    assert.deepEqual(saved.data.settings.language,{form})
    await writeSetting('language',{form:form==='male'?'female':'male'})
    await importBackup(saved)
    assert.deepEqual(await readSetting('language'),{form})
    await importBackup(old)
    assert.deepEqual((await exportBackup()).data,saved.data)
    const partial=structuredClone(old)
    delete partial.data.warmup
    await importBackup(partial)
    assert.deepEqual((await exportBackup()).data,saved.data)
    for(const bad of [{form:'other'},null,{},'female',{form,extra:1}]){
      await assert.rejects(importBackup({...saved,data:{...saved.data,settings:{language:bad}}}))
      assert.deepEqual((await exportBackup()).data,saved.data)
    }
  }
})

test('L04–06, L14 • all factory fields in both catalogues, including pronouns and neutral text',()=>{
  const texts=new Set<string>()
  for(const data of [legacy,catalog]){
    for(const t of allText([data.programy,data.indeks,data.bloki,data.mental,data.sparing,data.finał])){
      assert.equal(factoryText(t,'female'),t)
      const male=factoryText(t,'male')
      assert.doesNotMatch(male,femaleOnly)
      assert.doesNotMatch(t,maleOnly)
      if(!femaleOnly.test(t))assert.equal(male,t)
      if(t!==male)texts.add(t)
    }
  }
  assert.equal(texts.size,64)
  for(const form of forms){
    const wrong=form==='male'?femaleOnly:maleOnly
    assert.doesNotMatch(profileTitle[form],wrong)
    for(const id of Object.keys(catalog.r07_3.bloki_ruchowe)){
      assert.doesNotMatch(libraryVariantDescription(id,true,form),wrong)
      assert.doesNotMatch(JSON.stringify(pickerFactoryText(id,form)),wrong)
    }
    const query=form==='male'?'reakcja rywala':'reakcja rywalki'
    assert(librarySections(defaultCopy(),{form,query}).some(s=>s.cards.some(c=>c.kind==='factory'&&c.visibleIds.includes('K01'))))
  }
  assert.equal(factoryText(catalog.bloki.L3.zdarzenia[0].tekst!,'male'),
    'Nie wiesz, co się stało. Rywal trafił, a ty nie widziałeś, jak wszedł w dystans.')
  assert.match(factoryText(catalog.bloki.N01.zdarzenia[0].tekst!,'male'),/w jej kierunku/)
  assert.match(factoryText(catalog.bloki.W13.zdarzenia[0].tekst!,'female'),/z trenerem/)
})

test('L07 • all 21 thoughts, role repetition, same timeline, edit and old snapshot without IDs',()=>{
  const c=defaultCopy()
  assert.equal(thoughts(c).length,21)
  assert.equal(mentalPreview(c,'male').flatMap(b=>b.zdarzenia).filter(e=>e.tekst?.includes('sam wybieram')).length,2)
  for(const t of thoughts(c)){
    c.ustawienia.role.walka=t.id
    const plan=snapshotMental(c,'Mój plan')
    const old=structuredClone(plan)
    for(const s of old.kroki)delete s.myśl_id
    for(const p of [plan,old]){
      const before=structuredClone(p)
      for(const form of forms){
        const draft=reopenMental(defaultCopy(),p)
        const lines=mentalPreview(draft,form).flatMap(b=>b.zdarzenia)
        const chosen=thoughts(c,form).find(x=>x.id===t.id)!
        assert.deepEqual(lines.filter(e=>e.myśl==='walka').map(e=>e.tekst),[chosen.zdanie,chosen.zdanie])
        assert.deepEqual(preview(p,c,form),lines.filter(e=>e.typ==='mowa').map(e=>e.tekst))
        for(const s of p.kroki)assert.doesNotMatch(exerciseDescription(s.migawka!,form),form==='male'?femaleOnly:maleOnly)
        assert.equal(planTime(p).base,180)
        assert.deepEqual(reviseMental(p,draft,'Inna nazwa').kroki.map(k=>k.uid),p.kroki.map(k=>k.uid))
      }
      assert.deepEqual(p,before)
    }
  }
})

test('L08 • identical user and factory thought, deleted source, custom description and script',()=>{
  const c=defaultCopy()
  const original=thoughts(c).find(t=>t.id==='walka')!
  const own={...original,id:'user.test',nazwa:'Rywalka naciska',kategoria:'Rywalka naciska',co_ci_to_daje:'  Ruszyłam.\n'}
  c.myśli=[own]
  c.kategorie=[own.kategoria]
  const factory=snapshotMental(c,'A')
  c.ustawienia.role.walka=own.id
  const personal=snapshotMental(c,'B')
  validateWarmup(savePlan(c,personal))
  assert.deepEqual(thoughts(c,'male').at(-1),own)
  assert(preview(factory,c,'male').some(t=>t?.includes('sam wybieram')))
  for(const copy of [c,defaultCopy()]){
    const draft=reopenMental(copy,personal)
    assert.equal(preview(personal,copy,'male').filter(t=>t===own.zdanie).length,2)
    assert.equal(mentalPreview(draft,'male').flatMap(b=>b.zdarzenia).filter(e=>e.tekst===own.zdanie).length,2)
  }
  const s=customStep({...personal.kroki[0].migawka!,kategoria:'Własne',nazwa:own.nazwa,opis:own.zdanie,
    bazowy_id:'F07',zdarzenia:[{typ:'mowa',od_ms:0,tekst:catalog.bloki.F07.zdarzenia[0].tekst!}]})
  assert.equal(displayedStepName(s,'male'),own.nazwa)
  assert.equal(exerciseDescription(s.migawka!,'male'),own.zdanie)
  assert.deepEqual(spokenEvents(s,null,c,'male'),s.migawka!.zdarzenia)
})

test('L08–09 • copied factory instructions follow the form until the author edits them',()=>{
  const c=defaultCopy()
  const b=catalog.bloki.F07
  const lines=b.zdarzenia.filter(e=>e.typ==='mowa').map(e=>e.tekst)
  const exercise={
    ...snapshotMental(c,'A').kroki[0].migawka!,bazowy_id:'F07',wersja_źródła:'R07.3-1.1',
    kategoria:'Praca nóg',skrypt_fabryczny:true as const,opis_fabryczny:true as const,
    opis:'Cel: '+catalog.indeks.F07.cel_na_ekran+'\n'+lines.join(' '),
    zdarzenia:[{typ:'mowa' as const,od_ms:0,tekst:lines[0]!}],
  }
  assert.match(exerciseDescription(exercise,'male'),/rywal podchodzi/)
  assert.match(JSON.stringify(spokenEvents(customStep(exercise),null,c,'male')),/rywal podchodzi/)
  exercise.opis+=' Moja rywalka.'
  exercise.zdarzenia[0].tekst='Moja rywalka.'
  assert.equal(exerciseDescription(exercise,'male'),exercise.opis)
  assert.deepEqual(spokenEvents(customStep(exercise),null,c,'male'),exercise.zdarzenia)
})

test('L09, L13 • both script versions, all sparring branches, reset, content-sensitive speech keys',()=>{
  const c=defaultCopy()
  const key=(text:string)=>speechCacheKey(text,'Matcha','R06')
  for(const data of [catalog,legacy]){
    for(const id of Object.keys(data.bloki)){
      const s:Occurrence={...factoryStep('G07'),id,wersja:data===legacy?'R07B-1.0':'R07.3-1.1'}
      for(const branch of id==='WYB_B'?[null,...Object.keys(data.sparing)]:[null]){
        const original=stepEvents(s,branch)
        assert.deepEqual(spokenEvents(s,branch,c,'female'),original)
        const male=spokenEvents(s,branch,c,'male')
        assert.doesNotMatch(JSON.stringify(male),femaleOnly)
        assert.doesNotMatch(displayedStepName(s,'male'),femaleOnly)
        for(const [i,e] of original.entries()){
          const next=male[i]
          if(e.typ!=='mowa'||next.typ!=='mowa'){assert.deepEqual(next,e);continue}
          assert.deepEqual({...next,tekst:e.tekst},e)
          assert.equal(key(e.tekst!)===key(next.tekst!),e.tekst===next.tekst)
        }
      }
    }
  }
  const plan=newPlan('reset')
  assert.equal(planTime(plan).base,100)
  assert.deepEqual(plan.kroki.map(sourceId),['L0','L1','L2','L3','L4'])
  assert(preview(plan,c,'male').some(t=>t?.includes('Ruszyłem za wcześnie')))
})

test('L06, L14 • authored UI strings outside the language catalogue',()=>{
  const read=(path:string)=>readFileSync(new URL('../src/'+path,import.meta.url),'utf8')
  for(const path of ['components/Home.tsx','components/AppNavigation.tsx','components/History.tsx','components/Rankings.tsx',
    'components/RankingReward.tsx','components/Settings.tsx','components/PwaUpdate.tsx','components/BackupSettings.tsx',
    'modules/MovementSession.tsx','modules/SchulteSession.tsx','modules/ReactionSession.tsx','modules/ReactionStats.tsx',
    'modules/MovementStats.tsx','navigation.ts']){
    assert.doesNotMatch(read(path),/rywalk|[łŁ][ae]ś\b|zawodnicz|zawodnika|szpadzist|sama wybieram/i,path)
  }
})
