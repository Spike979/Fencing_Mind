import type { LanguageForm } from '../language.ts'
import { factoryText } from './warmup-language.ts'
import { evaluateLoad, stepValid, type Context, type Finding } from './warmup-load.ts'
import { areas, assessFunctions, needsPurpose, preferredVariant, prerequisitesFor, type Area, type ExerciseTip } from './warmup-assessment.ts'
import raw from '../../docs/R07_3_Pakiet_Wdrozeniowy_v1.1/R07_3_Dane_v1.1.json' with { type: 'json' }
import previous from '../../docs/R07B_v1.0/Dane/R07B.json' with { type: 'json' }
import schema from '../../docs/R07B_v1.0/Dane/Kopia.schema.json' with { type: 'json' }
import { readWarmupCatalog, type CurrentCatalog, type ProgramId } from './warmup-data.ts'

export const catalog = readWarmupCatalog(raw) as CurrentCatalog
export const legacy = readWarmupCatalog(previous)
export const version='R07.3-1.1'
export const stepCatalog=(s:Occurrence)=>s.wersja==='R07B-1.0'?legacy:catalog
export const currentId=(id:string)=>Object.hasOwn(catalog.r07_3.aliasy_nowego_wyboru,id)?catalog.r07_3.aliasy_nowego_wyboru[id]:id

export const physicalIds = ['full_weapon','short_weapon','re5','re10','re15'] as const
export type Role = 'presja' | 'walka' | 'prowadzenie'
export const roles: Role[] = ['presja','walka','prowadzenie']
export const roleNames: Record<Role,string> = {presja:'Uwolnienie od presji',walka:'Kontrola przebiegu walki',prowadzenie:'Kontrola prowadzenia'}
export type Speech = {od_ms:number; typ:'mowa'; tekst:string} | {od_ms:number; typ:'sygnał'}
export type Exercise = {
  id:string; nazwa:string; opis:string; kategoria:string; wymagania:string[]; wypady:number|null; serie_szybkie:number|null;
  poziom:'lekka'|'umiarkowana'|'szybka'|'nieustalona'; powtórzenia:string; zdarzenia:Speech[]; czas_s:number;
  szybkie_próby?:number; liczniki?:number[]; osobne_sygnały?:true; jednostka?:string; brak_czasu?:true; nieznana_broń?:true;
  skrypt_fabryczny?:true; opis_fabryczny?:true; funkcja?:Area; wersja_źródła?:string; pochodzenie:'własne'|'kopia'; bazowy_id:string|null; kontrola:'do sprawdzenia'|'sprawdzono na treningu';
  okna:{od_ms:number; do_ms:number; rola:string}[]
}
export type Occurrence = {uid:string;myśl_id?:string;między_s?:number;ze_szpadą?:boolean;automatyczne_przygotowanie?:true; źródło:'fabryczne'|'własne'; id:string; czas_s:number; blokada:boolean; przerwa_po_s:number; serie:number; wersja:string; migawka:Exercise|null}
export type Plan = {id:string; nazwa:string; rodzaj:'rozgrzewka'|'dogrzewanie'|'mental'; szablon:ProgramId; rewizja:number; budżet_s:number|null; swobodny?:true; cel_potwierdzony?:true; tylko_wybrane?:true; kroki:Occurrence[]; sparing:string|null; notatka:string; własne_zmiany:string[]}
export type Thought = {id:string; nazwa:string; zdanie:string; kategoria:string; kiedy_stosować:string; co_ci_to_daje:string}
export type WarmupCopy = {
  format:'fm.warmup/1'; baza:'R07B-1.0'; ustawienia:{muzyka:boolean; podkład:string; głośność_lektora:number; głośność_muzyki:number; preferowany:string|null; ulubione:string[]; kolejność_rozgrzewek?:string[]; role:Record<Role,string>; aktywne:Role[]};
  kategorie:string[]; myśli:Thought[]; ćwiczenia:Exercise[]; plany:Plan[]; pliki:{ścieżka:string;sha256:string;rozmiar:number;klucz:string}[]
}
export const userId = ()=>'user.'+(crypto.randomUUID?.()??Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16)).join(''))
export function defaultCopy(): WarmupCopy {
  return {format:'fm.warmup/1',baza:'R07B-1.0',ustawienia:{muzyka:false,podkład:'bed1',głośność_lektora:.7,głośność_muzyki:0,preferowany:null,ulubione:[],role:{presja:'presja',walka:'walka',prowadzenie:'prowadzenie'},aktywne:[...roles]},kategorie:[],myśli:[],ćwiczenia:[],plany:[],pliki:[]}
}
export const clock=(s:number)=>[Math.floor(s/60)?`${Math.floor(s/60)} min`:'',s%60||s===0?`${s%60} s`:''].filter(Boolean).join(' ')
export const userText=(s:string)=>/\p{L}|\p{N}/u.test(s)
export function factoryStep(id:string):Occurrence {
  id=currentId(id)
  if(!Object.hasOwn(catalog.bloki,id))throw Error('Nieznane ćwiczenie.')
  return {uid:userId(),źródło:'fabryczne',id,czas_s:catalog.bloki[id].czas_s,blokada:false,przerwa_po_s:0,serie:1,wersja:version,migawka:null}
}
export function customStep(e:Exercise):Occurrence {
  return {uid:userId(),źródło:'własne',id:e.id,czas_s:e.czas_s,blokada:false,przerwa_po_s:0,serie:1,wersja:e.wersja_źródła??(e.bazowy_id?'R07B-1.0':version),migawka:structuredClone(e)}
}
export function selectExercise(items:Occurrence[],step:Occurrence,variants:readonly string[]=[]):Occurrence[] {
  return items.some(s=>s.id===step.id)?items.filter(s=>s.id!==step.id):[...items.filter(s=>!variants.includes(s.id)),step]
}
export function newPlan(id:ProgramId,empty=false):Plan {
  const p=catalog.programy[id]
  return {id:userId(),nazwa:empty?'Moja rozgrzewka':p.nazwa+' — moja kopia',rodzaj:p.rodzaj,szablon:id,rewizja:1,budżet_s:p.czas_s,kroki:empty?[]:p.kroki.map(k=>factoryStep(k.id)),sparing:null,notatka:'',własne_zmiany:[]}
}
export function newFreeDraft():Plan {
  return {...newPlan('full_weapon',true),budżet_s:null,swobodny:true}
}
export function newFreePlan():Plan {
  return withPurpose(newFreeDraft(),'rozgrzewka')
}
export type PhysicalTemplate=typeof physicalIds[number]
export type Purpose='rozgrzewka'|'dogrzewanie'|'wybrane'
export const planPurpose=(p:Plan):Purpose=>p.tylko_wybrane?'wybrane':p.rodzaj==='dogrzewanie'?'dogrzewanie':'rozgrzewka'

export function withPurpose(plan:Plan,purpose:Purpose,template?:PhysicalTemplate):Plan {
  if(plan.rodzaj==='mental')return plan
  if(purpose==='wybrane')return {...plan,tylko_wybrane:true,...(plan.swobodny?{cel_potwierdzony:true as const}:{})}
  const szablon=template??(plan.rodzaj===purpose?plan.szablon:purpose==='dogrzewanie'?'re5':'full_weapon')
  if(catalog.programy[szablon].rodzaj!==purpose)throw Error('Wybierz wzorzec pasujący do celu.')
  const updated:Plan={...plan,szablon,rodzaj:purpose,...(plan.swobodny?{cel_potwierdzony:true}:{})}
  delete updated.tylko_wybrane
  return syncWeaponPreparation(updated)
}

export function physicalPlanIds(copy:WarmupCopy):string[] {
  return [...physicalIds,...copy.plany.filter(p=>p.rodzaj!=='mental').map(p=>p.id)]
}
export function isFavorite(copy:WarmupCopy,id:string):boolean {
  return copy.ustawienia.ulubione.some(x=>currentId(x)===currentId(id))||copy.ustawienia.preferowany===id
}
export function toggleFavorite(copy:WarmupCopy,id:string):WarmupCopy {
  const u=copy.ustawienia
  return {...copy,ustawienia:{...u,preferowany:u.preferowany===id?null:u.preferowany,ulubione:isFavorite(copy,id)?u.ulubione.filter(x=>currentId(x)!==currentId(id)):[...u.ulubione,currentId(id)]}}
}
export function orderedPhysical(copy:WarmupCopy,favoritesFirst=true):string[] {
  const ids=physicalPlanIds(copy),order=copy.ustawienia.kolejność_rozgrzewek??[]
  const sorted=[...order.filter(id=>ids.includes(id)),...ids.filter(id=>!order.includes(id))]
  return favoritesFirst?[...sorted.filter(id=>isFavorite(copy,id)),...sorted.filter(id=>!isFavorite(copy,id))]:sorted
}
export function reorderPhysical(copy:WarmupCopy,id:string,delta:number):WarmupCopy {
  const all=orderedPhysical(copy,false),same=all.filter(x=>isFavorite(copy,x)===isFavorite(copy,id)),next=move(same,same.indexOf(id),delta)
  let i=0
  return {...copy,ustawienia:{...copy.ustawienia,kolejność_rozgrzewek:all.map(x=>isFavorite(copy,x)===isFavorite(copy,id)?next[i++]:x)}}
}
export function deletePlan(copy:WarmupCopy,id:string):WarmupCopy {
  const u=copy.ustawienia
  return {...copy,plany:copy.plany.filter(p=>p.id!==id),ustawienia:{...u,preferowany:u.preferowany===id?null:u.preferowany,ulubione:u.ulubione.filter(x=>x!==id),...(u.kolejność_rozgrzewek?{kolejność_rozgrzewek:u.kolejność_rozgrzewek.filter(x=>x!==id)}:{})}}
}
export function duplicatePlan(p:Plan):Plan {
  return {...structuredClone(p),id:userId(),nazwa:p.nazwa+' — kopia',rewizja:1,kroki:p.kroki.map(k=>({...structuredClone(k),uid:userId()}))}
}
export function canUpdatePlan(p:Plan){
  return p.rodzaj!=='mental'&&p.kroki.some(s=>!s.migawka&&stepCatalog(s)===legacy&&Object.hasOwn(catalog.bloki,s.id))
}
// This is an unsaved draft. Retain the order and multiplicity, even if two
// historical IDs become the same movement, and never replace personal scripts.
export function updatedPlanCopy(p:Plan):Plan {
  const draft=duplicatePlan(p)
  draft.kroki=draft.kroki.map(s=>{
    if(s.migawka||stepCatalog(s)!==legacy||!Object.hasOwn(catalog.bloki,s.id))return s
    const id=currentId(s.id)
    return {...s,id,wersja:version,czas_s:catalog.bloki[id].czas_s}
  })
  return draft
}
export function savePlan(copy:WarmupCopy,plan:Plan):WarmupCopy {
  const old=copy.plany.find(p=>p.id===plan.id)
  if(plan.rodzaj!=='mental'){
    const report=inspectPlan(plan)
    if(report.saveErrors.length)throw Error(report.saveErrors[0])
    if(old&&inspectPlan(old).invalid)throw Error('Napraw plan na osobnej kopii.')
    if(old&&old.rewizja!==plan.rewizja)throw Error('Plan się zmienił. Sprawdź sumę.')
  }
  const p=structuredClone(plan)
  if(old){p.rewizja=old.rewizja+1;p.własne_zmiany=[...p.własne_zmiany,'Zapisano rewizję '+p.rewizja]}
  const additions=p.rodzaj==='mental'?[]:p.kroki.flatMap(s=>s.migawka&&s.migawka.kategoria!=='Organizacja'?[s.migawka]:[]).filter((e,i,a)=>a.findIndex(x=>x.id===e.id)===i&&!copy.ćwiczenia.some(x=>x.id===e.id))
  return {...copy,ćwiczenia:[...copy.ćwiczenia,...structuredClone(additions)],plany:old?copy.plany.map(x=>x.id===p.id?p:x):[...copy.plany,p]}
}
export function move<T>(items:readonly T[],index:number,delta:number):T[] {
  const out=[...items],to=index+delta
  if(index>=0&&index<out.length&&to>=0&&to<out.length)[out[index],out[to]]=[out[to],out[index]]
  return out
}
export function setStep(plan:Plan,uid:string,update:(s:Occurrence)=>Occurrence):Plan {
  if(!plan.kroki.some(s=>s.uid===uid))throw Error('Nieznane wystąpienie.')
  return {...plan,kroki:plan.kroki.map(s=>s.uid===uid?update(s):s)}
}
export const sourceId=(s:Occurrence)=>s.migawka?.bazowy_id??s.id
// Technical messages are composed without a profile, including during import.
export function stepName(s:Occurrence) {
  if (!s.migawka && s.id === 'K01') return 'Pierwszy krok i reakcja drugiej strony'
  return s.migawka?.nazwa ?? stepCatalog(s).bloki[s.id]?.nazwa ?? 'Starsze ćwiczenie — do sprawdzenia'
}
export function displayedStepName(s:Occurrence, form:LanguageForm) {
  return s.migawka?.nazwa ?? factoryText(stepCatalog(s).bloki[s.id]?.nazwa ?? stepName(s), form)
}
export function stepEvents(s:Occurrence,sparing:string|null=null) {
  if(s.migawka)return s.migawka.zdarzenia
  const source=stepCatalog(s),events=source.bloki[s.id]?.zdarzenia??[]
  if(s.id!=='WYB_B'||!sparing||!source.sparing[sparing])return events
  return events.map(e=>e.od_s===9?{...e,tekst:source.sparing[sparing].wymiana_zdania_w_WYB_B}:e)
}
export function activeSteps(plan:Plan,partner=true){
  const stop=plan.kroki.findIndex(s=>sourceId(s)==='WYB_B')
  return partner&&plan.sparing&&Object.hasOwn(catalog.sparing,plan.sparing)&&stop>=0?plan.kroki.slice(0,stop+1):plan.kroki
}
export function stepSeconds(s:Occurrence){
  if(![s.czas_s,s.serie,s.przerwa_po_s,s.między_s===undefined?0:s.między_s].every(Number.isSafeInteger)||s.serie<1||s.czas_s<0||s.przerwa_po_s<0||(s.między_s??0)<0)return NaN
  const total=s.czas_s*s.serie+(s.między_s??0)*(s.serie-1)+s.przerwa_po_s
  return Number.isSafeInteger(total)?total:NaN
}
export function weaponNeeded(plan:Plan,s:Occurrence) {
  if(sourceId(s)==='N02')return s.ze_szpadą??(s.migawka?s.migawka.wymagania.includes('szpada'):catalog.programy[plan.szablon].szpada)
  return catalog.indeks[sourceId(s)]?.warunek==='szpada'||!!s.migawka?.wymagania.includes('szpada')
}
export const armedMovement=(p:Plan,s:Occurrence)=>sourceId(s)!=='PRE'&&weaponNeeded(p,s)
export const automaticPreparation=():Occurrence=>({...factoryStep('PRE'),automatyczne_przygotowanie:true})

// Run only for explicit edits. Reading, exporting and inspecting old plans is lossless.
export function syncWeaponPreparation(p:Plan):Plan {
  if(p.rodzaj==='mental')return p
  const prepared=p.kroki.find(s=>sourceId(s)==='PRE')
  if(prepared&&(!prepared.automatyczne_przygotowanie||prepared.blokada||prepared.wersja!==version||p.kroki.filter(s=>sourceId(s)==='PRE').length>1))return p
  const first=p.kroki.findIndex(s=>armedMovement(p,s))
  if(first<0)return prepared?{...p,kroki:p.kroki.filter(s=>s!==prepared)}:p
  if(prepared&&p.kroki[first-1]===prepared)return p
  const steps=p.kroki.filter(s=>s!==prepared)
  steps.splice(steps.indexOf(p.kroki[first]),0,prepared??automaticPreparation())
  return {...p,kroki:steps}
}
export function selectionTime(p:Plan,selected:readonly Occurrence[]){
  const prepare=selected.some(s=>armedMovement(p,s))&&![...p.kroki,...selected].some(s=>sourceId(s)==='PRE')
  const preparation=prepare?catalog.bloki.PRE.czas_s:0
  return {preparation,seconds:selected.reduce((sum,s)=>sum+stepSeconds(s),preparation)}
}
export function planTime(plan:Plan,partner=true) {
  const spar=partner&&plan.sparing&&Object.hasOwn(catalog.sparing,plan.sparing)?catalog.sparing[plan.sparing]:null
  const stop=plan.kroki.findIndex(s=>sourceId(s)==='WYB_B')
  const steps=activeSteps(plan,partner)
  const base=steps.reduce((n,s)=>n+stepSeconds(s),0)
  return {base,seconds:base+(spar&&stop>=0?spar.czas_z_zejściem_s+20:0),sparring:!!spar&&stop>=0,finishPending:!spar||stop<0}
}
function isOwnRest(e:Exercise) {return e.kategoria==='Organizacja'&&e.nazwa==='Odpoczynek'&&e.wypady===0&&e.serie_szybkie===0&&e.poziom==='lekka'&&e.zdarzenia.length===1&&e.zdarzenia[0].typ==='mowa'&&e.zdarzenia[0].tekst==='Odpoczynek. Rozluźnij się.'}
export function planSummary(plan:Plan) {
  const time=planTime(plan,planConditions(plan).partnerka)
  const steps=activeSteps(plan,time.sparring)
  return {...time,count:steps.filter(s=>s.migawka?s.migawka.kategoria!=='Organizacja':catalog.indeks[s.id]?.rodzaj==='ruch').length,
    pauses:steps.reduce((n,s)=>n+s.przerwa_po_s+(s.między_s??0)*(s.serie-1)+(sourceId(s)==='PAU'||(s.migawka&&isOwnRest(s.migawka))?s.czas_s*s.serie:(s.migawka?.okna??[]).filter(w=>/przerwa|odpoczynek/i.test(w.rola)).reduce((t,w)=>t+(w.do_ms-w.od_ms)/1000,0)*s.serie),0)}
}
export function finalTimeMs(base:number,countdown:number,pause:number,sentence:number,music:boolean,fade:number) {
  return base+countdown+pause+sentence+(music?fade:0)
}
export function mentalSteps(active:readonly Role[]) {
  if(!active.includes('walka')||new Set(active).size!==active.length||active.some(r=>!roles.includes(r)))throw Error('Myśl główna musi pozostać dokładnie raz.')
  const present=active.map(r=>raw.mental.bloki_przenoszone[r])
  const result:string[]=['P01']
  let i=0
  for(const slot of ['P02','P03','P04','P06']){
    if(slot==='P04')result.push(slot)
    else if(present.includes(slot))result.push(present[i++])
  }
  result.push('P05')
  return result
}
function factoryThoughts():Thought[] {
  return [...Object.entries(catalog.mental.stałe).map(([id,t])=>({id,nazwa:t.nazwa,zdanie:t.tekst,kategoria:roleNames[id as Role],kiedy_stosować:t.kiedy_stosować,co_ci_to_daje:t.co_ci_to_daje})),
    ...Object.entries(catalog.mental.biblioteka).sort((a,b)=>a[1].kolejność-b[1].kolejność).map(([id,t])=>({id,nazwa:t.nazwa,zdanie:t.zdanie,kategoria:t.sytuacja,kiedy_stosować:t.kiedy_stosować,co_ci_to_daje:t.co_ci_to_daje}))]
}
const originals = factoryThoughts()
export function thoughts(copy:WarmupCopy, form?:LanguageForm):Thought[] {
  const factory = originals.map(t => form ? {
    id:t.id, nazwa:factoryText(t.nazwa,form), zdanie:factoryText(t.zdanie,form),
    kategoria:factoryText(t.kategoria,form), kiedy_stosować:factoryText(t.kiedy_stosować,form),
    co_ci_to_daje:factoryText(t.co_ci_to_daje,form),
  } : {...t})
  return [...factory, ...copy.myśli]
}
export function contextWarning(role:Role,t:Thought) {
  const category=t.kategoria
  return (role==='prowadzenie'&&['Przegrywam','Po stracie trafienia','Początek walki'].includes(category))||
    (role!=='prowadzenie'&&category==='Prowadzę')||
    (roles.includes(t.id as Role)&&role!==t.id)
}
// Omit the form only for canonical storage. Never translate a chosen user sentence.
export function mentalPreview(copy:WarmupCopy, form?:LanguageForm) {
  const chosen=thoughts(copy,form)
  return mentalSteps(copy.ustawienia.aktywne).map(id => ({
    id, czas_s:catalog.bloki[id].czas_s,
    zdarzenia:catalog.bloki[id].zdarzenia.map(e => {
      if(e.myśl) {
        const assigned=copy.ustawienia.role[e.myśl as Role]
        return {...e, tekst:chosen.find(t=>t.id===assigned)?.zdanie ?? e.tekst}
      }
      return form && e.tekst ? {...e, tekst:factoryText(e.tekst,form)} : e
    }),
  }))
}

// Older mental snapshots contain speech but no thought ID. In an ambiguous
// match prefer an existing personal entry. Never look up a changed text by ID alone.
function snapshotThought(copy:WarmupCopy, step:Occurrence, text:string) {
  if(step.myśl_id) {
    const source=step.myśl_id.startsWith('user.') ? copy.myśli : originals
    return source.find(t=>t.id===step.myśl_id && t.zdanie===text)
  }
  return copy.myśli.find(t=>t.zdanie===text) ?? originals.find(t=>t.zdanie===text)
}

function mentalSnapshot(e:Exercise) {
  return e.pochodzenie==='kopia' && e.kategoria==='Mental przed walką' &&
    e.bazowy_id && catalog.indeks[e.bazowy_id]?.rodzaj==='mental'
}

export function exerciseDescription(e:Exercise, form:LanguageForm) {
  if(!e.bazowy_id) return e.opis
  const source=e.wersja_źródła===version ? catalog : legacy
  const goal=source.indeks[e.bazowy_id]?.cel_na_ekran
  if(mentalSnapshot(e) && e.opis===goal) return factoryText(goal,form)
  if(e.pochodzenie!=='kopia' || !e.opis_fabryczny || !goal) return e.opis
  const events=source.bloki[e.bazowy_id].zdarzenia.filter(event=>event.typ==='mowa')
  const description=(language:LanguageForm) =>
    'Cel: '+factoryText(goal,language)+'\n'+events.map(event=>factoryText(event.tekst!,language)).join(' ')
  // Only an untouched prefilled description can follow the language setting.
  return [description('female'),description('male')].includes(e.opis) ? description(form) : e.opis
}

export function spokenEvents(step:Occurrence, sparring:string|null, copy:WarmupCopy, form:LanguageForm) {
  const snapshot=step.migawka
  const block=stepCatalog(step).bloki[sourceId(step)]
  const mental=snapshot && mentalSnapshot(snapshot)
  return stepEvents(step,sparring).map(event => {
    if(event.typ!=='mowa' || !event.tekst) return event
    if(snapshot) {
      if(!mental && !(snapshot.skrypt_fabryczny && snapshot.pochodzenie==='kopia')) return event
      const source=block?.zdarzenia.find(e=>'od_ms' in event && e.od_s*1000===event.od_ms)
      if(source?.myśl && mental) {
        const thought=snapshotThought(copy,step,event.tekst)
        if(!thought || thought.id.startsWith('user.')) return event
      } else if(source?.tekst!==event.tekst) return event
    }
    return {...event,tekst:factoryText(event.tekst,form)}
  })
}

// Input for the future R08.1 cache, after resolving the actual utterance.
// Voice identity and synthesis settings are independent of the language form.
export function speechCacheKey(text:string, voice:string, settings:string) {
  return JSON.stringify([voice,settings,text])
}
export function snapshotMental(copy:WarmupCopy,name:string):Plan {
  const p=newPlan('mind',true)
  p.nazwa=name
  p.kroki=mentalPreview(copy).map(b=>{
    const role=b.zdarzenia.find(e=>e.myśl)?.myśl as Role|undefined
    const step=customStep({id:userId(),nazwa:catalog.bloki[b.id].nazwa,opis:catalog.indeks[b.id].cel_na_ekran,kategoria:'Mental przed walką',wymagania:[],wypady:0,serie_szybkie:0,poziom:'lekka',powtórzenia:'Jedna próba',zdarzenia:b.zdarzenia.map(e=>e.typ==='mowa'?{od_ms:e.od_s*1000,typ:'mowa',tekst:e.tekst!}:{od_ms:e.od_s*1000,typ:'sygnał'}),czas_s:b.czas_s,pochodzenie:'kopia',bazowy_id:b.id,kontrola:'do sprawdzenia',okna:catalog.bloki[b.id].odpowiedź_w_myślach?[{od_ms:15000,do_ms:20000,rola:'odpowiedź w myślach'}]:[]})
    return role ? {...step,myśl_id:copy.ustawienia.role[role]} : step
  })
  p.budżet_s=planTime(p).base
  return p
}
// Reopen from frozen role speech, not from today's preferred thought assignments.
export function reopenMental(copy:WarmupCopy,plan:Plan):WarmupCopy {
  if(plan.szablon!=='mind')throw Error('To nie jest edytowalny plan przed walką.')
  const draft=structuredClone(copy),active:Role[]=[],chosen={...defaultCopy().ustawienia.role}
  for(const s of plan.kroki){
    const id=sourceId(s),role=roles.find(r=>raw.mental.bloki_przenoszone[r]===id)
    if(!role)continue
    const event=catalog.bloki[id].zdarzenia.find(e=>e.myśl===role)
    if(!event)continue
    const frozen=s.migawka?.zdarzenia.find(e=>e.od_ms===event.od_s*1000&&e.typ==='mowa')
    const text=frozen?.typ==='mowa'?frozen.tekst:event.tekst!
    let thought=snapshotThought(draft,s,text)
    if(!thought){thought={id:userId(),nazwa:roleNames[role],zdanie:text,kategoria:'Zapisana migawka',kiedy_stosować:'',co_ci_to_daje:''};draft.myśli.push(thought);if(!draft.kategorie.includes(thought.kategoria))draft.kategorie.push(thought.kategoria)}
    active.push(role);chosen[role]=thought.id
  }
  mentalSteps(active)
  draft.ustawienia={...draft.ustawienia,role:chosen,aktywne:active}
  return draft
}
export function reviseMental(original:Plan,draft:WarmupCopy,name:string):Plan {
  const updated=snapshotMental(draft,name)
  return {...original,nazwa:name,budżet_s:updated.budżet_s,kroki:updated.kroki.map(s=>{
    const old=original.kroki.find(k=>sourceId(k)===sourceId(s))
    if(!old)return s
    if(JSON.stringify(old.migawka?.zdarzenia)===JSON.stringify(s.migawka?.zdarzenia))return {...structuredClone(old),...(s.myśl_id && {myśl_id:s.myśl_id})}
    return {...s,uid:old.uid}
  })}
}
export type Conditions={szpada:boolean;ściana:boolean;partnerka:boolean}
export const defaultConditions:Conditions={szpada:true,ściana:true,partnerka:true}
// R07B-1.0 schema has no extra plan fields: record the equipment declaration in
// its existing string history, keeping one current entry and the legacy default.
const equipmentPrefix='Warunki sprzętowe R07.2: '
export function planConditions(p:Plan):Conditions {
  const entries=p.własne_zmiany.filter(s=>s.startsWith(equipmentPrefix))
  if(!entries.length)return {...defaultConditions}
  const value=entries[0].slice(equipmentPrefix.length)
  if(entries.length!==1||!/^([01]),([01]),([01])$/.test(value))throw Error('Niepoprawne zapisane warunki sprzętowe.')
  const [weapon,wall,partner]=value.split(',').map(s=>s==='1')
  return {szpada:weapon,ściana:wall,partnerka:partner}
}
export function withPlanConditions(p:Plan,c:Conditions):Plan {
  return {...p,sparing:c.partnerka?p.sparing:null,własne_zmiany:[...p.własne_zmiany.filter(s=>!s.startsWith(equipmentPrefix)),equipmentPrefix+[c.szpada,c.ściana,c.partnerka].map(Number).join(',')]}
}
const prohibited=(texts:string[])=>texts.some(t=>/\btarcz\p{L}*|(?:praca|ćwiczeni\p{L}*) w parze|partnerk\p{L}*|lustrzan\p{L}*/iu.test(t))
const rank:Record<string,number>=Object.fromEntries(catalog.r07_3.kolejność_faz.map((name,i)=>[name,i]))

type OrderIssue={key:string;message:string}
const startSteps=new Set(['IN','IS','INR'])
const endSteps=['WYB_B','K01','P04','K03','END','FIN']
const footAfterPause=new Set(['F01','F02','F03','F04','F05','F06','F07','F08','TWO','STOP','PRO'])
const groupOf=(s:Occurrence)=>catalog.indeks[sourceId(s)]?.grupa??s.migawka?.kategoria??''
function orderingPhase(p:Plan,s:Occurrence):number|undefined {
  const id=sourceId(s)
  if(startSteps.has(id))return -1
  if(endSteps.includes(id))return 6+endSteps.indexOf(id)/10
  if(id==='PRE')return 4.5
  if(id==='PAU')return undefined
  if(weaponNeeded(p,s))return 5
  return rank[groupOf(s)]
}
function referencePositions(p:Plan){
  const reference=new Map(catalog.programy[p.szablon].kroki.map((s,i)=>[s.id,i]))
  // The documented time variants inherit their source position, not a new phase.
  for(const [id,index] of [...reference])for(const alt of catalog.indeks[id]?.alternatywy_czasu??[])if(!reference.has(alt))reference.set(alt,index)
  return reference
}
function phaseAfter(p:Plan,a:Occurrence,b:Occurrence):boolean {
  const x=orderingPhase(p,a),y=orderingPhase(p,b)
  if(x===undefined||y===undefined){
    if(x===undefined)return startSteps.has(sourceId(b))
    return endSteps.includes(sourceId(a))
  }
  // Old full plans placed distance control between lunges. Keep those drafts editable.
  if(stepCatalog(a)===legacy&&stepCatalog(b)===legacy&&sourceId(a)==='F04'&&sourceId(b)==='F07')return false
  return x>y
}
function sequenceIssues(p:Plan,steps:readonly Occurrence[]):OrderIssue[]{
  const out:OrderIssue[]=[],prior=new Set<string>()
  const issue=(s:Occurrence,rule:string,message:string)=>out.push({key:s.uid+':'+rule,message})
  for(const [i,s] of steps.entries()){
    const id=sourceId(s),next=steps[i+1]&&sourceId(steps[i+1]),label=stepName(s)
    for(const choices of catalog.kreator.zależności_wszystkie_po_jednym_z[id]??[]){
      if(!choices.some(k=>prior.has(k)))issue(s,choices.join('/'),label+': najpierw '+choices.map(k=>catalog.bloki[k].nazwa).join(' lub ')+'.')
    }
    if(stepCatalog(s)===legacy&&id==='G07'&&currentId(next??'')!=='G08')issue(s,'G08',label+': bezpośrednio po nim musi być bieg bokiem.')
    if(stepCatalog(s)===legacy&&id==='PAU'&&(!next||!footAfterPause.has(next)||prior.has('W10')))issue(s,'PAU','Przerwa zapowiada pracę nóg. Umieść ją bezpośrednio przed odpowiednim ćwiczeniem nóg.')
    if(weaponNeeded(p,s)&&id!=='PRE'&&(!prior.has('PRE')||(id!=='W10'&&!prior.has('W10'))))issue(s,'weapon',label+': najpierw przygotuj szpadę i wykonaj pierwszy ruch ręki ze szpadą.')
    prior.add(id)
  }
  return out
}
function orderIssues(p:Plan,steps:readonly Occurrence[]=p.kroki):OrderIssue[]{
  if(p.rodzaj==='mental')return []
  const out=sequenceIssues(p,steps)
  for(const [i,a] of steps.entries())for(let j=i+1;j<steps.length;j++){
    const b=steps[j]
    if(phaseAfter(p,a,b))out.push({key:a.uid+'>'+b.uid,message:stepName(b)+' powinno być przed: '+stepName(a)+'.'})
  }
  return out
}
export function planOrderProblems(p:Plan):string[]{
  return [...new Set(orderIssues(p).map(x=>x.message))]
}
// Stable insertion: the pre-existing sequence is never permuted. Only the new
// occurrence is positioned; a missing prerequisite remains a visible draft issue.
function insertOne(p:Plan,steps:Occurrence[],s:Occurrence,preferred?:number):Occurrence[]{
  const reference=referencePositions(p),ref=reference.get(sourceId(s))
  const existingIssues=new Set(sequenceIssues(p,steps).map(x=>x.key))
  let best=steps.length,bestHard=Infinity,bestDamage=Infinity,bestTemplate=Infinity,bestDistance=Infinity
  for(let i=0;i<=steps.length;i++){
    const candidate=[...steps.slice(0,i),s,...steps.slice(i)]
    const issues=sequenceIssues(p,candidate)
    const damage=issues.filter(x=>!x.key.startsWith(s.uid+':')&&!existingIssues.has(x.key)).length
    let hard=issues.length,template=0
    for(const [j,other] of steps.entries()){
      if(j<i?phaseAfter(p,other,s):phaseAfter(p,s,other))hard++
      const r=reference.get(sourceId(other))
      if(ref!==undefined&&r!==undefined&&ref!==r&&(j<i?r>ref:r<ref))template++
    }
    const distance=preferred===undefined?steps.length-i:Math.abs(i-preferred)
    if(hard<bestHard||(hard===bestHard&&(damage<bestDamage||(damage===bestDamage&&(template<bestTemplate||(template===bestTemplate&&distance<bestDistance)))))){
      best=i;bestHard=hard;bestDamage=damage;bestTemplate=template;bestDistance=distance
    }
  }
  return [...steps.slice(0,best),s,...steps.slice(best)]
}
export function insertPlanExercises(p:Plan,added:readonly Occurrence[],preferred?:number):Plan {
  if(p.rodzaj==='mental')return p
  let steps=[...p.kroki]
  for(const s of added){
    if(sourceId(s)==='PRE'&&steps.some(k=>sourceId(k)==='PRE'))continue
    steps=insertOne(p,steps,s,preferred)
  }
  return syncWeaponPreparation({...p,kroki:steps})
}
export function replacePlanExercise(p:Plan,uid:string,replacement:Occurrence):Plan {
  const i=p.kroki.findIndex(s=>s.uid===uid)
  if(i<0)throw Error('Nieznane ćwiczenie.')
  if(p.rodzaj==='mental')return p
  const next=p.kroki.map((s,j)=>j===i?replacement:s),before=new Set(orderIssues(p).map(x=>x.key))
  if(orderIssues(p,next).every(x=>before.has(x.key)))return syncWeaponPreparation({...p,kroki:next})
  return syncWeaponPreparation({...p,kroki:insertOne(p,p.kroki.filter(s=>s.uid!==uid),replacement,i)})
}
export function movePlanExercise(p:Plan,index:number,delta:number):{plan:Plan;message:string}{
  if(p.rodzaj==='mental'||index<0||index>=p.kroki.length||index+delta<0||index+delta>=p.kroki.length)return {plan:p,message:''}
  const next=syncWeaponPreparation({...p,kroki:move(p.kroki,index,delta)})
  const before=inspectPlan(p),after=inspectPlan(next)
  if(after.blocking.some(t=>!before.blocking.includes(t)))return {plan:p,message:after.blocking[0]+' Zachowaj obecną pozycję.'}
  return {plan:next,message:''}
}

export type { ExerciseTip } from './warmup-assessment.ts'
const reasons:Record<string,string>={
  G07:'Zacznij spokojnie, żeby wejść w rytm ruchu.',
  G08:'Trucht w tej wersji zapowiada krok w bok.',
  M01:'Rozruszaj stawy skokowe przed szybszymi ruchami.',
  F02:'Przećwicz rytm kroków przed szybszą pracą nóg.',
  F06:'Poćwicz zatrzymanie w równowadze przed dynamicznym ruchem.',
  F04:'Zacznij od wypadu z miejsca, zanim połączysz go z innym ruchem.',
  PRE:'Daj sobie czas na wzięcie i przygotowanie szpady.',
  W10:'Najpierw przećwicz sam ruch ręki ze szpadą.',
  N02:'Sprawdź dystans przed wypadem ze szpadą.',
}
export function inspectPlan(p:Plan,conditions:Conditions=planConditions(p),context:Context={}) {
  const findings:Finding[]=[]
  const steps=activeSteps(p,conditions.partnerka),active=new Set(steps)
  const hard=(id:string,text:string,step=0,level=5)=>findings.push({id,text,step,level,metric:id,value:level})
  const ids=p.kroki.map(sourceId),prior:string[]=[]
  const tips=new Map<string,ExerciseTip>()
  const requirements:string[]=[],ordering:string[]=[]
  const repairs=new Set<string>(),moves=new Set<string>()
  function recommend(options:readonly string[],step:Occurrence){
    const first=preferredVariant(p,options)
    const present=p.kroki.find(s=>options.includes(currentId(sourceId(s))))
    if(present){
      moves.add(present.uid)
      ordering.push(present.blokada?'Odblokuj ćwiczenie „'+stepName(present)+'”, aby je przesunąć.':'Przesuń „'+stepName(present)+'” przed „'+stepName(step)+'”.')
    }else if(!tips.has(first)){
      repairs.add(first)
      const ordered=[first,...options.filter(id=>id!==first)]
      tips.set(first,{ids:ordered,reason:reasons[options[0]]})
    }
  }
  const family=catalog.programy[p.szablon],physical=p.rodzaj!=='mental'
  const time=planTime(p,conditions.partnerka)
  if(p.rodzaj!==family.rodzaj||!Number.isSafeInteger(time.seconds)||p.kroki.length>2000)hard('D02','Sprawdź dane planu.')
  if(p.sparing&&!conditions.partnerka)hard('K06','Nie masz z kim sparować. Możesz zakończyć solo.',0,1)
  const tail=ids.slice(ids.indexOf('WYB_B')+1).join(',')
  // Only the canonical solo ending can be inactive. A forged selection
  // must not conceal hours of work after the handoff.
  if(time.sparring&&tail!=='K01,P04,K03,END'&&planTime(p,false).seconds>3600)hard('E01','Plan przekracza godzinę. Podziel go.')
  if(p.sparing&&(!Object.hasOwn(catalog.sparing,p.sparing)||!family.wariant_sparing||ids.filter(id=>id==='WYB_B').length!==1||tail!=='K01,P04,K03,END'))hard('K06','Wybierz jeden sparing na końcu lub zakończ solo.')
  if(physical&&ids.some(k=>['IN','IS','WYB_B','K01','K03','END'].includes(k))&&
    (ids.slice(-5).join(',')!=='WYB_B,K01,P04,K03,END'||ids.slice(0,-5).some(k=>endSteps.includes(k))))hard('K03','Zachowaj końcówkę solo z dwoma zadaniami i zakończeniem.')
  if(!physical){
    if(p.szablon==='reset'?ids.join(',')!=='L0,L1,L2,L3,L4':ids.filter(id=>id==='P04').length!==1||ids.filter(id=>id==='P03').length!==1||ids[0]!=='P01'||ids.at(-1)!=='P05')hard('D02','Zachowaj szkielet mentalny i myśl główną.')
  }
  const prep=steps.filter(s=>sourceId(s)==='PRE'),first=steps.findIndex(s=>armedMovement(p,s))
  if(physical&&(first<0?prep.length:prep.length!==1||steps.indexOf(prep[0])>=first||prep[0].serie!==1||!!prep[0].migawka))hard('K02','Sprawdź przygotowanie szpady przed pierwszym użyciem.')
  let phase=-1
  for(const [i,s] of p.kroki.entries()){
    if(!active.has(s)){
      if(!stepValid(s)||s.serie!==1||s.migawka)hard('D02','Sprawdź dane zakończenia.',i)
      continue
    }
    const id=sourceId(s),e=s.migawka,ix=stepCatalog(s).indeks[id],label=stepName(s)
    if(!physical){
      if(ix?.rodzaj==='ruch'||s.serie!==1||!stepValid(s)||s.czas_s!==stepCatalog(s).bloki[id]?.czas_s)hard('D02','Sprawdź dane planu mentalnego.',i)
      continue
    }
    if(e&&prohibited([e.nazwa,e.opis,...e.wymagania,...e.zdarzenia.flatMap(x=>x.typ==='mowa'?[x.tekst]:[])]))hard('K06','Wybierz ćwiczenie solo bez tarczy.',i)
    if(weaponNeeded(p,s)&&!conditions.szpada)hard('K01','Do tego planu potrzebujesz szpady. Sprawdź dostępny sprzęt lub zmień ćwiczenia.',i)
    if((ix?.warunek==='ściana do podparcia'||e?.wymagania.includes('ściana do podparcia'))&&!conditions.ściana)hard('K01','Potrzebujesz ściany do podparcia.',i)
    if(id==='N03'&&weaponNeeded(p,s))hard('K03','Wykonuj ten ruch bez broni.',i)
    for(const choices of prerequisitesFor(id,weaponNeeded(p,s))){
      if(!choices.some(k=>prior.includes(k))){
        requirements.push(id+'<'+choices.join('/'))
        hard('K04','Najpierw wykonaj ćwiczenie „'+catalog.bloki[preferredVariant(p,choices)].nazwa+'”.',i)
        recommend(choices,s)
      }
    }
    if(['F04','F06','STOP','F03','PRO','F09'].includes(id)&&!prior.some(x=>x==='F02'||x==='TWO'))hard('K05','Zacznij od spokojnych kroków.',i,3)
    if(stepCatalog(s)===legacy&&id==='G07'&&currentId(ids[i+1]??'')!=='G08'){
      hard('K03','Po tym truchcie zapowiedziano bieg bokiem.',i)
      recommend(['G08'],s)
    }
    if(stepCatalog(s)===legacy&&id==='PAU'&&(!footAfterPause.has(ids[i+1])||prior.includes('W10')))hard('K03','Przerwa zapowiada pracę nóg. Zmień jej pozycję.',i)
    const r=stepCatalog(s)===legacy&&ix?.grupa==='Dynamika'?rank['Praca nóg']:orderingPhase(p,s)
    if(r!==undefined){
      if(r<phase&&!moves.has(s.uid))hard('K03','Sprawdź kolejność ćwiczeń. '+label+' zwykle pojawia się wcześniej.',i,3)
      phase=Math.max(phase,r)
    }
    if(ix?.rodzaj==='organizacja'&&s.serie!==1)hard('K03','Sprawdź powtórzenie kroku organizacyjnego.',i)
    if(!context.incomplete?.includes(s.uid))prior.push(id)
  }
  const missing=[...new Set(findings.filter(x=>x.id==='K01').map(x=>x.text))]
  const controls=[...new Set([...(missing.length?['sprzęt']:[]),...requirements])]
  const conflict=findings.some(x=>x.level===5&&!(x.id==='K02'&&first<0&&prep.length===1))
  const speed=steps.some(s=>(s.migawka?.serie_szybkie??Number(sourceId(s)==='F08'))>0)?1:0
  const assessment=assessFunctions(p,steps,conditions,catalog,controls,conflict,speed)
  const load=evaluateLoad(p,steps,time.seconds,assessment.braki.length,context,findings)
  const errors=[...new Set(findings.filter(f=>f.level===5&&['E01','D02','U04'].includes(f.id)).map(f=>f.text))]
  const saveErrors=[...errors,...(load.flags.D01?['Dodaj ćwiczenie do rozgrzewki.']:[])]
  const blocking=[...new Set(findings.filter(f=>f.level===5).map(f=>f.text))]
  const conflicts=[...new Set([...blocking,...ordering])]
  const urgent=!!(p.kroki.length&&(conflict||load.invalid||load.flags.U01===5||load.flags.D03===5))
  const exercises=urgent?[...tips.values()]:assessment.queue.filter(t=>t.ids.length)
  const notes=[...new Set(findings.filter(f=>f.id==='D03'||f.level<5&&f.id!=='L01').map(f=>f.text))]
  const suggestions=[...exercises.map(t=>catalog.bloki[t.ids[0]].nazwa+' — '+t.reason),...notes]
  const warning=!!(urgent||assessment.braki.length||needsPurpose(p)||findings.some(f=>f.level>=3))
  return {errors,review:notes,missing,blocking,saveErrors,suggestions,exercises,lunges:load.values.lunges,speed:load.values.acc,time,difference:p.budżet_s===null?0:p.budżet_s-time.seconds,
    ...load,assessment,urgent,warning,conflicts,repairs:[...repairs],moves:[...moves],canRepair:!!(repairs.size||moves.size)&&!errors.length&&!missing.length}
}
export function replaceLegacy(p:Plan,uid:string):Plan {
  if(!p.kroki.some(s=>s.uid===uid&&sourceId(s)==='K02'))throw Error('Brak starszego kroku.')
  return {...p,kroki:p.kroki.flatMap(s=>s.uid===uid?[factoryStep('P04'),factoryStep('K03')]:[s])}
}
export function allocate(target:number,min:number[],max:number[],prefer:number[]) {
  const t=min.map((v,i)=>v===max[i]?v:Math.ceil(v/5)*5),upper=max.map((v,i)=>v===min[i]?v:Math.floor(v/5)*5)
  let remain=target-t.reduce((a,b)=>a+b,0)
  if(remain<0)return 'brakuje '+(-remain)+' s'
  if(t.some((v,i)=>v>upper[i]))return 'konflikt czasu'
  while(remain>=5){
    let best=-1,cost=Infinity
    t.forEach((v,i)=>{const c=(v+5-prefer[i])**2-(v-prefer[i])**2;if(v+5<=upper[i]&&c<cost){best=i;cost=c}})
    if(best<0)break
    t[best]+=5;remain-=5
  }
  return remain===0?t:t.every((v,i)=>v===upper[i])?'rezerwa '+remain+' s':'konflikt czasu'
}
export function discreteFit(choices:readonly (readonly number[])[],target:number) {
  let sums=new Map<number,number[]>([[0,[]]])
  for(const values of choices){const next=new Map<number,number[]>();for(const [sum,path] of sums)for(const v of values)if(!next.has(sum+v))next.set(sum+v,[...path,v]);sums=next}
  return sums.get(target)??null
}
export function variantsFor(s:Occurrence) {
  return s.blokada||s.migawka||!['G07','T2','T10','T15','A01','P3','A04','SHORT','F02','TWO','F03','PRO','F06','STOP'].includes(s.id)?[]:[...(stepCatalog(s).indeks[s.id]?.alternatywy_czasu??[])]
}
// Elastic rest is opt-in, stored in the schema's window role, never applied to movement.
export function elasticPause(preferred:number,min:number,max:number):Exercise {
  if(min<5||min>preferred||preferred>max||max>7200)throw Error('Niepoprawny zakres odpoczynku.')
  const e=pauseExercise(preferred)
  return {...e,kontrola:'sprawdzono na treningu',okna:[{od_ms:0,do_ms:preferred*1000,rola:'odpoczynek elastyczny:'+min+':'+preferred+':'+max}]}
}
function elasticChoices(s:Occurrence):Occurrence[] {
  const e=s.migawka,m=e?.okna[0]?.rola.match(/^odpoczynek elastyczny:(\d+):(\d+):(\d+)$/)
  if(s.blokada||!e||!m||e.kategoria!=='Organizacja'||e.kontrola!=='sprawdzono na treningu'||e.wypady!==0||e.serie_szybkie!==0||e.zdarzenia.length!==1||e.okna.length!==1)return []
  const min=Math.ceil(Number(m[1])/5)*5,max=Math.floor(Number(m[3])/5)*5
  if(min<5||min>max||max>7200)return []
  return Array.from({length:(max-min)/5+1},(_,i)=>min+i*5).filter(t=>t!==s.czas_s).map(t=>({...s,czas_s:t,migawka:{...e,czas_s:t,okna:[{...e.okna[0],do_ms:t*1000}]}}))
}
export function fitPlan(p:Plan) {
  const report=inspectPlan(p),delta=report.difference
  const target=p.budżet_s
  const unchanged={delta,proposal:null as Plan|null,nearest:[report.time.seconds],rule:''}
  if(delta===0||target===null||report.invalid||report.uncertain)return unchanged
  const active=activeSteps(p,planConditions(p).partnerka)
  const fixed=report.time.seconds-active.reduce((t,s)=>t+stepSeconds(s),0)
  type Choice={steps:Occurrence[];swaps:number;cost:number;dose:Record<string,number>;total:number;rest:number}
  let states=new Map<string,Choice>([['',{steps:[],swaps:0,cost:0,dose:{},total:fixed,rest:0}]])
  const compare=(a:Choice,b:Choice)=>a.swaps-b.swaps||a.cost-b.cost
  // Keep different movement doses and different recovery between dynamic
  // blocks separate, even when two paths have the same total duration.
  const dynamic=(s:Occurrence)=>['F04','F05','F08','N01'].includes(sourceId(s))||s.migawka?.wypady||s.migawka?.serie_szybkie
  const lastDynamic=active.reduce((latest,s,i)=>dynamic(s)?i:latest,-1)
  let interval=0
  for(const [i,s] of active.entries()){
    const next=new Map<string,Choice>()
    const variants=[s,...variantsFor(s).filter(id=>stepCatalog(s)!==legacy||id!=='G07'||sourceId(active[i+1]??s)==='G08').map(id=>({...s,id,czas_s:stepCatalog(s).bloki[id].czas_s})),...elasticChoices(s)]
    const preference=Number(s.migawka?.okna[0]?.rola.match(/^odpoczynek elastyczny:\d+:(\d+):\d+$/)?.[1]??s.czas_s)
    if(dynamic(s))interval++
    for(const path of states.values())for(const step of variants){
      const changed=step.id!==s.id,total=path.total+stepSeconds(step)
      if(total>3600)continue
      const dose={...path.dose}
      if(variants.length>1&&!s.migawka) dose[step.id]=(dose[step.id]??0)+step.serie
      const inGap=interval>0&&i<lastDynamic
      const motion=step.migawka?0:catalog.r07_3.bloki_ruchowe[step.id]?.ruch_s??0
      const rest=!inGap||dynamic(s)?0:Math.min(30,path.rest+stepSeconds(step)-motion*step.serie)
      if(inGap)dose['gap'+interval]=rest
      const key=total+'/'+Object.keys(dose).sort().map(k=>k+':'+dose[k]).join('/')
      const entry={steps:[...path.steps,step],swaps:path.swaps+Number(changed),cost:path.cost+(step.czas_s-preference)**2,dose,total,rest}
      const prev=next.get(key)
      if(!prev||compare(entry,prev)<0)next.set(key,entry)
    }
    states=next
  }
  let lower=0,upper=Infinity
  const exact:{plan:Plan;choice:Choice;warnings:number}[]=[]
  for(const choice of [...states.values()].sort((a,b)=>Math.abs(a.total-target)-Math.abs(b.total-target))){
    const t=choice.total
    if(t<=lower||t>=upper)continue
    const plan={...p,kroki:[...choice.steps,...p.kroki.slice(active.length)]}
    const test=inspectPlan(plan)
    if(test.blocking.length)continue
    if(t<target)lower=t
    else if(t>target)upper=t
    else exact.push({plan,choice,warnings:test.findings.filter(f=>f.level>=3).length})
  }
  exact.sort((a,b)=>a.warnings-b.warnings||compare(a.choice,b.choice))
  return {delta,proposal:exact[0]?.plan??null,nearest:exact.length?[target]:[lower,upper].filter(x=>x&&isFinite(x)),rule:exact.length?'A03':'A01'}
}
export function pauseExercise(seconds:number):Exercise {
  return {id:userId(),nazwa:'Odpoczynek',opis:'Spokojny odpoczynek bez dodatkowych ruchów.',kategoria:'Organizacja',wymagania:[],wypady:0,serie_szybkie:0,poziom:'lekka',powtórzenia:'Odpoczynek',czas_s:seconds,pochodzenie:'własne',bazowy_id:null,kontrola:'do sprawdzenia',zdarzenia:[{od_ms:0,typ:'mowa',tekst:'Odpoczynek. Rozluźnij się.'}],okna:[]}
}
// Schema subset is deliberately bounded to the keywords used in the supplied, immutable schema.
type Schema={type?:string;const?:unknown;enum?:unknown[];$ref?:string;properties?:Record<string,Schema>;required?:string[];additionalProperties?:boolean;items?:Schema;anyOf?:Schema[];oneOf?:Schema[];contains?:Schema;uniqueItems?:boolean;minItems?:number;maxItems?:number;minLength?:number;pattern?:string;minimum?:number;maximum?:number}
// R07.2A extends the portable v1 format additively; untouched R07B files remain the reference.
const compatibleSchema=structuredClone(schema) as unknown as Schema & {$defs:Record<string,Schema>}
const defs=compatibleSchema.$defs
const nonnegative={type:'integer',minimum:0}
Object.assign(defs.krok.properties!,{między_s:nonnegative,ze_szpadą:{type:'boolean'},czas_s:nonnegative})
Object.assign(defs.tresc.properties!,{szybkie_próby:nonnegative,liczniki:{type:'array',items:nonnegative},jednostka:{type:'string',minLength:1},
  osobne_sygnały:{const:true},brak_czasu:{const:true},nieznana_broń:{const:true},czas_s:nonnegative})
defs.tresc.properties!.zdarzenia.minItems=0
defs.krok.properties!.myśl_id={type:'string',minLength:1}
defs.tresc.properties!.opis_fabryczny={const:true}
defs.tresc.properties!.skrypt_fabryczny={const:true}
defs.krok.properties!.automatyczne_przygotowanie={const:true}
defs.tresc.properties!.funkcja={enum:Object.keys(areas)}
defs.plan.properties!.cel_potwierdzony={const:true}
defs.tresc.properties!.wersja_źródła={enum:['R07B-1.0',version]}
defs.plan.properties!.budżet_s={anyOf:[{type:'integer',minimum:1},{type:'null'}]}
defs.plan.properties!.swobodny={const:true}
defs.plan.properties!.tylko_wybrane={const:true}
compatibleSchema.properties!.ustawienia.properties!.kolejność_rozgrzewek={type:'array',uniqueItems:true,items:{type:'string',minLength:1}}
function matches(v:unknown,s:Schema):boolean {
  if(s.$ref)return matches(v,defs[s.$ref.split('/').at(-1)!])
  if(s.anyOf)return s.anyOf.some(x=>matches(v,x))
  if(s.oneOf)return s.oneOf.filter(x=>matches(v,x)).length===1
  if(Object.hasOwn(s,'const')&&v!==s.const)return false
  if(s.enum&&!s.enum.includes(v))return false
  if(s.type==='object'){
    if(v===null||typeof v!=='object'||Array.isArray(v)||![Object.prototype,null].includes(Object.getPrototypeOf(v)))return false
    const obj=v as Record<string,unknown>,props=s.properties??{}
    return (s.required??[]).every(k=>Object.hasOwn(obj,k))&&Object.entries(obj).every(([k,x])=>Object.hasOwn(props,k)?matches(x,props[k]):s.additionalProperties!==false)
  }
  if(s.type==='array')return Array.isArray(v)&&v.length<=2000&&v.length>=(s.minItems??0)&&v.length<=(s.maxItems??2000)&&(!s.uniqueItems||new Set(v).size===v.length)&&(!s.contains||v.some(x=>matches(x,s.contains!)))&&(!s.items||v.every(x=>matches(x,s.items!)))
  if(s.type==='string')return typeof v==='string'&&v.length<=16000&&v.length>=(s.minLength??0)&&(!s.pattern||new RegExp(s.pattern).test(v))
  if(s.type==='integer'||s.type==='number')return typeof v==='number'&&Number.isFinite(v)&&(s.type!=='integer'||Number.isSafeInteger(v))&&v>=(s.minimum??0)&&v<=(s.maximum??Number.MAX_SAFE_INTEGER)
  if(s.type==='boolean')return typeof v==='boolean'
  if(s.type==='null')return v===null
  return true
}
function requireValid(value:unknown,message:string):asserts value {if(!value)throw Error(message)}
const unique=(a:string[])=>new Set(a).size===a.length
export function validateWarmup(input:unknown,existing?:WarmupCopy|'read'):WarmupCopy {
  requireValid(matches(input,compatibleSchema),'Niepoprawny format lub wersja danych rozgrzewki.')
  const c=input as WarmupCopy
  requireValid(JSON.stringify(c).length<=5_000_000,'Kopia rozgrzewek jest za duża.')
  requireValid(c.pliki.length===0,'Kopia zawiera załączniki audio. Na tym etapie ich zawartość nie może zostać zweryfikowana; wybierz kopię bez plików.')
  const own=[...c.ćwiczenia,...c.myśli,...c.plany]
  requireValid(own.every(x=>x.id.startsWith('user.')&&userText(x.nazwa))&&unique(own.map(x=>x.id)),'Nieprawidłowe lub powtórzone identyfikatory własnych wpisów.')
  const allThoughts=thoughts(c).map(t=>t.id)
  requireValid(c.myśli.every(t=>userText(t.zdanie)&&c.kategorie.includes(t.kategoria))&&Object.values(c.ustawienia.role).every(id=>allThoughts.includes(id)),'Niepoprawne myśli lub przypisania.')
  requireValid(unique(c.ustawienia.ulubione)&&c.ustawienia.ulubione.every(id=>allThoughts.includes(id)||Object.hasOwn(catalog.bloki,id)||c.ćwiczenia.some(x=>x.id===id)||Object.hasOwn(catalog.programy,id)||c.plany.some(p=>p.id===id)),'Niepoprawne ulubione.')
  requireValid(!c.ustawienia.kolejność_rozgrzewek||c.ustawienia.kolejność_rozgrzewek.every(id=>physicalPlanIds(c).includes(id)),'Niepoprawna kolejność rozgrzewek.')
  requireValid(c.ustawienia.preferowany===null||c.plany.some(p=>p.id===c.ustawienia.preferowany),'Nieznany preferowany plan.')
  const steps=c.plany.flatMap(p=>p.kroki)
  requireValid(steps.every(s=>!s.automatyczne_przygotowanie||(s.id==='PRE'&&s.źródło==='fabryczne'&&s.serie===1&&!s.przerwa_po_s)),'Nieprawidłowe przygotowanie szpady.')
  requireValid(unique(steps.map(s=>s.uid))&&steps.every(s=>s.uid.startsWith('user.')),'Niepoprawne wystąpienie, wersja lub blokada.')
  for(const e of [...c.ćwiczenia,...steps.flatMap(s=>s.migawka?[s.migawka]:[])]){
    requireValid(e.id.startsWith('user.')&&userText(e.nazwa)&&userText(e.opis)&&(!e.bazowy_id||Object.hasOwn(catalog.bloki,e.bazowy_id)||e.bazowy_id==='K02'),'Niepoprawna migawka ćwiczenia.')
    if(!e.brak_czasu)requireValid(e.zdarzenia.length&&e.zdarzenia.every(x=>x.typ!=='mowa'||userText(x.tekst)),'Nieprawidłowa oś czasu własnego ćwiczenia.')
    if(c.ćwiczenia.includes(e)&&existing!=='read'&&!existing?.ćwiczenia.some(x=>x.id===e.id&&JSON.stringify(x)===JSON.stringify(e))){
      if(!steps.some(s=>s.id===e.id))requireValid(!prohibited([e.opis,e.nazwa,...e.wymagania]),'Wybierz ćwiczenie solo bez tarczy.')
      const step=customStep(e)
      requireValid(stepValid(step),'Sprawdź dane własnego ćwiczenia.')
      if(e.kategoria!=='Organizacja'||e.bazowy_id||e.okna.some(w=>/^ruch/i.test(w.rola))){
        const report=inspectPlan({...newFreePlan(),kroki:[step]})
        requireValid(!report.invalid,report.errors[0])
      }
    }
  }
  for(const p of c.plany){
    requireValid((p.budżet_s===null||p.budżet_s<=14400)&&p.rodzaj===catalog.programy[p.szablon].rodzaj&&(!(p.swobodny||p.tylko_wybrane)||p.rodzaj!=='mental')&&(!p.cel_potwierdzony||p.swobodny),'Nieprawidłowy czas lub rodzaj planu.')
    for(const s of p.kroki)requireValid(s.źródło==='fabryczne'?s.migawka===null&&(Object.hasOwn(catalog.bloki,s.id)||s.id==='K02'):s.migawka?.id===s.id,'Nieznane źródło ćwiczenia.')
    const report=inspectPlan(p)
    const frozen=existing==='read'||existing?.plany.some(old=>old.id===p.id&&JSON.stringify(old)===JSON.stringify(p))
    if(!frozen)requireValid(!report.saveErrors.length,p.nazwa+' • '+report.saveErrors[0])
  }
  return c
}
