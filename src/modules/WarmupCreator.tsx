import { useLanguage } from '../use-language'
import { factoryText } from './warmup-language'
import { Consent } from './WarmupConsent'
import { selectionCandidate } from './warmup-additions'
import { presentCount, simulateChange, previewGroup, mmss, type Change, type Operation } from './warmup-operation'
import { focusSuggestions, PlanStatus, PlanWarning, PurposeFields, Suggestions } from './WarmupSuggestions'
import { areas, needsPurpose } from './warmup-assessment'
import { Heart } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ErrorText, Modal, SelectField, Toggle } from '../components/controls'
import { SectionPanel } from '../components/VisualSystem'
import { readWarmup, writeWarmup } from '../data/db'
import { type ProgramId } from './warmup-data'
import { pickerFactoryText, pickerOwnText, stepDose, stepTiming } from './warmup-picker-display'
import { PickerCardContent } from './WarmupPickerCard'
import { librarySections, libraryVariantOpen, setLibraryVariantOpen } from './warmup-library'
import { ThoughtPreview } from './audio/ThoughtPreview'
import { Player } from './audio/Player'
import { reviewScript } from './audio/review'
import { exerciseDescription, weaponNeeded, armedMovement, selectionTime, syncWeaponPreparation, legacy, version, canUpdatePlan, updatedPlanCopy, stepCatalog, catalog, clock, contextWarning, customStep, defaultCopy, duplicatePlan, elasticPause, factoryStep, fitPlan, inspectPlan, move, newPlan, newFreeDraft, selectExercise, insertPlanExercises, replacePlanExercise, movePlanExercise, planSummary, orderedPhysical, reorderPhysical, isFavorite, toggleFavorite, deletePlan, pauseExercise, physicalIds, planTime, planConditions, withPlanConditions, reopenMental, reviseMental, replaceLegacy, roleNames, roles, savePlan, setStep, snapshotMental, sourceId, displayedStepName, stepSeconds, thoughts, userId, userText, variantsFor, validateWarmup, type Exercise, type Occurrence, type Plan, type Role, type Thought, type WarmupCopy } from './warmup-plan'

export function useWarmupWorkspace() {
  const [copy,setCopy]=useState<WarmupCopy>(),[error,setError]=useState(''),[busy,setBusy]=useState(false)
  useEffect(()=>{let alive=true;readWarmup().then(c=>{if(alive)setCopy(c)},e=>{if(alive)setError(e.message)});return()=>{alive=false}},[])
  async function commit(c:WarmupCopy) {
    setBusy(true);setError('')
    try{await writeWarmup(c,copy);setCopy(structuredClone(c));return true}
    catch(e){setError(e instanceof Error?e.message:'Nie udało się zapisać.');return false}
    finally{setBusy(false)}
  }
  return {copy,error,busy,commit}
}
type Commit=(copy:WarmupCopy)=>Promise<boolean>
const Button=({children,onClick,disabled=false,primary=false}:{children:ReactNode;onClick:()=>void;disabled?:boolean;primary?:boolean})=><button type="button" className={primary?'primary-button':'secondary-button'} disabled={disabled} onClick={e=>{if(e.detail<2)onClick()}}>{children}</button>
function TextField({label,value,onChange,area=false}:{label:string;value:string;onChange:(s:string)=>void;area?:boolean}) {
  return <label className="field-label">{label}{area?<textarea className="text-input" rows={3} value={value} onChange={e=>onChange(e.target.value)}/>:<input className="text-input" value={value} onChange={e=>onChange(e.target.value)}/>}</label>
}
function NumberField({label,value,onChange,min=0,max=7200}:{label:string;value:number;onChange:(n:number)=>void;min?:number;max?:number}) {
  return <label className="field-label">{label}<input className="text-input" type="number" inputMode="numeric" min={min} max={max} value={value} onChange={e=>{const n=e.target.valueAsNumber;if(Number.isInteger(n)&&n>=min&&n<=max)onChange(n)}}/></label>
}
function OrderButtons({index,length,onMove}:{index:number;length:number;onMove:(d:number)=>void}) {
  return <div className="warmup-actions"><Button disabled={index===0} onClick={()=>onMove(-1)}>↑ W górę</Button><Button disabled={index===length-1} onClick={()=>onMove(1)}>↓ W dół</Button></div>
}
const categories=['Rozgrzanie','Mobilizacja','Aktywacja','Praca nóg','Dynamika','Praca ręki i dystans','Organizacja']
function ExerciseForm({initial,source,origin,onClose,onSave,group,updateGroup,setGroup}:{group?:boolean;updateGroup?:boolean;setGroup?:(v:boolean)=>void;origin?:Occurrence;initial?:Exercise;source?:string;onClose:()=>void;onSave:(e:Exercise)=>void}) {
  const form=useLanguage()
  const data=origin?stepCatalog(origin):initial?.bazowy_id&&initial.wersja_źródła!==version?legacy:catalog
  const b=source?data.bloki[source]:undefined,ix=source?data.indeks[source]:undefined
  const prefill=b?.zdarzenia.filter(e=>e.typ==='mowa').map(e=>factoryText(e.tekst!,form)).join(' ')??''
  const [name,setName]=useState(initial?.nazwa??factoryText(b?.nazwa??'',form))
  const [desc,setDesc]=useState(initial?exerciseDescription(initial,form):prefill)
  const [goal,setGoal]=useState(factoryText(ix?.cel_na_ekran??'',form)),[dose,setDose]=useState(initial?.powtórzenia??ix?.dawka_na_ekran??''),[category,setCategory]=useState(initial?.kategoria??ix?.grupa??'')
  const [duration,setDuration]=useState(initial?.czas_s??b?.czas_s??60),[intro,setIntro]=useState(10),[end,setEnd]=useState(3),[sides,setSides]=useState(false),[rest,setRest]=useState(5),[instruction,setInstruction]=useState(''),[keep,setKeep]=useState(!!(initial||b))
  const [weapon,setWeapon]=useState(initial?.wymagania.includes('szpada')??(origin?.ze_szpadą??ix?.warunek==='szpada')),[wall,setWall]=useState(initial?.wymagania.includes('ściana do podparcia')??ix?.warunek==='ściana do podparcia'),[checked,setChecked]=useState(false),[error,setError]=useState('')
  const originId=initial?.bazowy_id??source
  const [dynamic,setDynamic]=useState(!initial||initial.wypady===null||initial.serie_szybkie===null?'?':initial.wypady?initial.serie_szybkie?'both':'lunges':initial.serie_szybkie?'fast':'no')
  const [lunges,setLunges]=useState(initial?.wypady||2),[fast,setFast]=useState(initial?.szybkie_próby??2)
  const [unknownTime,setUnknownTime]=useState(!!initial?.brak_czasu)
  const [unknownWeapon,setUnknownWeapon]=useState(!!initial?.nieznana_broń)
  const [coverage,setCoverage]=useState<Exercise['funkcja']>(initial?.funkcja)
  const remaining=duration-intro-end-(sides?rest+3:0),each=sides?remaining/2:remaining
  const script=instruction.trim()||desc.trim(),text=name.trim()+'. '+(script.toLowerCase().startsWith(name.trim().toLowerCase())?script.slice(name.trim().length).replace(/^[\s.,:;-]+/,''):script)+(sides?' Zacznij od pierwszej strony.':'')
  function make():Exercise {

    if(!userText(name))throw Error('Podaj nazwę ćwiczenia.')
    if(!unknownTime&&!keep&&(!Number.isInteger(each)||each<1))throw Error('Ustal poprawne czasy instrukcji i ruchu. Obie strony muszą mieć równy czas.')
    if(!unknownTime&&keep&&duration!==(initial?.czas_s??b?.czas_s))throw Error('Przy zachowanym skrypcie czas jest stały. Dodaj przerwę lub wybierz własne okna.')
    const baseId=initial?.bazowy_id??source??null
    if(baseId&&!keep&&['F04','F05','F08','N01'].includes(baseId))throw Error('Zachowaj chronione okna. Dla innego przebiegu dodaj własny ruch.')
    const events:Exercise['zdarzenia']=keep?(initial?.zdarzenia??b!.zdarzenia.map(e=>e.typ==='mowa'?{od_ms:e.od_s*1000,typ:'mowa',tekst:e.tekst!}:{od_ms:e.od_s*1000,typ:'sygnał'})):[{od_ms:0,typ:'mowa',tekst:text},{od_ms:intro*1000,typ:'sygnał'},...(sides?[{od_ms:(intro+each)*1000,typ:'mowa' as const,tekst:'Zmień stronę. Przygotuj drugą stronę.'},{od_ms:(intro+each+rest+3)*1000,typ:'sygnał' as const}]:[]),{od_ms:(duration-end)*1000,typ:'mowa',tekst:'Koniec ruchu. Zatrzymaj się.'}]
    const windows:Exercise['okna']=keep?(initial?.okna??(source&&data===catalog?catalog.r07_3.bloki_ruchowe[source]?.odcinki.map(w=>({od_ms:w.od_s*1000,do_ms:w.do_s*1000,rola:w.typ})):undefined)??ix!.chronione_odcinki_ruchu_s.map(([lo,hi])=>({od_ms:lo*1000,do_ms:hi*1000,rola:'ruch chroniony'}))):[{od_ms:intro*1000,do_ms:(intro+each)*1000,rola:sides?'ruch — pierwsza strona':'ruch'},...(sides?[{od_ms:(intro+each)*1000,do_ms:(intro+each+rest+3)*1000,rola:'zmiana strony i odpoczynek'},{od_ms:(intro+each+rest+3)*1000,do_ms:(duration-end)*1000,rola:'ruch — druga strona'}]:[])]
    const l=dynamic==='both'||dynamic==='lunges',f=dynamic==='both'||dynamic==='fast'
    const base=baseId?data.bloki[baseId]:null
    const result:Exercise={id:initial?.id??userId(),nazwa:name.trim(),opis:(goal.trim()?'Cel: '+goal.trim()+'\n':'')+ (desc.trim()||name.trim()),kategoria:category||'Własne',...(coverage&&category!=='Organizacja'?{funkcja:coverage}:{}),wymagania:[...(weapon?['szpada']:[]),...(wall?['ściana do podparcia']:[])],wypady:base?initial?.wypady??base.obciążenie_wypadami:dynamic==='?'?null:l?lunges:0,serie_szybkie:base?initial?.serie_szybkie??Number(baseId==='F08'):dynamic==='?'?null:Number(f),...(f&&!base?{szybkie_próby:fast}:{}),poziom:initial?.poziom??'nieustalona',powtórzenia:dose.trim()||'Na czas',zdarzenia:unknownTime?[]:structuredClone(events),czas_s:unknownTime?0:duration,...(unknownTime?{brak_czasu:true}:{}),...(unknownWeapon?{nieznana_broń:true}:{}),pochodzenie:baseId?'kopia':'własne',...(baseId?{wersja_źródła:data===legacy?'R07B-1.0':version}:{}),bazowy_id:baseId,kontrola:checked?'sprawdzono na treningu':'do sprawdzenia',okna:unknownTime?[]:structuredClone(windows)}
    const keptDescription=initial
      ? initial.opis_fabryczny && result.opis===exerciseDescription(initial,form)
      : b && ix && goal===factoryText(ix.cel_na_ekran,form) && desc===prefill
    if(keptDescription) result.opis_fabryczny=true
    if(keep && !unknownTime && (initial ? initial.skrypt_fabryczny : b)) result.skrypt_fabryczny=true
    if(initial&&dose===initial.powtórzenia&&keep){
      if(initial.liczniki)result.liczniki=initial.liczniki
      if(initial.jednostka)result.jednostka=initial.jednostka
      if(initial.osobne_sygnały)result.osobne_sygnały=true
      if(base&&initial.szybkie_próby!==undefined)result.szybkie_próby=initial.szybkie_próby
    }
    const check=inspectPlan({...newFreeDraft(),kroki:[customStep(result)]})
    if(check.invalid)throw Error(check.errors[0])
    return result
  }
  return <Modal title={initial?'Edytuj własne ćwiczenie':source?'Własna wersja ćwiczenia':'Dodaj własne ćwiczenie'} onClose={onClose}><div className="warmup-form"><TextField label="Nazwa" value={name} onChange={setName}/><SelectField label="Rodzaj ćwiczenia" value={category} onChange={setCategory}><option value="">Wybierz rodzaj</option>{[...new Set([...categories,category])].filter(Boolean).map(c=><option key={c} value={c}>{({Rozgrzanie:"Ogólne rozgrzanie",Mobilizacja:"Mobilizacja stawów",Aktywacja:"Aktywacja mięśni", "Praca nóg":"Szermiercza praca nóg",Dynamika:"Ćwiczenia dynamiczne","Praca ręki i dystans":"Praca ręki i dystans",Organizacja:"Przerwa lub przygotowanie"} as Record<string,string>)[c]??c}</option>)}</SelectField><TextField label="Cel" value={goal} onChange={setGoal}/><TextField label="Wykonanie i kierunki ruchu" value={desc} onChange={setDesc} area/><TextField label="Powtórzenia i sposób wykonania" value={dose} onChange={setDose} area/>
    {category!=='Organizacja'&&<SelectField label="Co zastępuje?" value={coverage??''} onChange={v=>setCoverage(v as Exercise['funkcja']||undefined)}><option value="">Bez wskazania</option>{Object.entries(areas).map(([id,a])=><option key={id} value={id}>{a.etykieta}</option>)}</SelectField>}
    {originId&&catalog.indeks[originId]?.warunek==='szpada'?<p>Wymagana szpada</p>:<Toggle checked={weapon} onChange={setWeapon} label="Wymagana szpada"/>}<Toggle checked={wall} onChange={setWall} label="Ściana z boku do podparcia"/>
    {!originId&&category!=='Organizacja'&&<>
      <SelectField label="Są tu wypady albo szybkie starty?" value={dynamic} onChange={setDynamic}>
        <option value="no">Nie</option><option value="lunges">Wypady</option><option value="fast">Szybkie starty</option><option value="both">Oba</option><option value="?">Nie wiem</option>
      </SelectField>
      {['both','lunges'].includes(dynamic)&&<NumberField label="Wypady na serię" value={lunges} onChange={setLunges} min={1}/>}
      {['both','fast'].includes(dynamic)&&<NumberField label="Szybkie starty na serię" value={fast} onChange={setFast} min={1}/>}
      <Toggle checked={unknownWeapon} onChange={setUnknownWeapon} label="Jeszcze nie wiem, czy ze szpadą"/>
      <Toggle checked={unknownTime} onChange={v=>{setUnknownTime(v);setKeep(false);if(!v&&!duration)setDuration(60)}} label="Uzupełnię czas później"/>
    </>}
    {!unknownTime&&<DurationField label="Czas ćwiczenia" value={duration} onChange={setDuration} min={1}/>}{(initial||b)&&<Toggle checked={keep} onChange={setKeep} label="Zachowaj istniejące instrukcje i okna"/>}
    {!unknownTime&&!keep&&<><TextField label="Instrukcja lektora (puste = opis)" value={instruction} onChange={setInstruction} area/><NumberField label="Szacowany czas instrukcji (s)" value={intro} onChange={setIntro} min={1}/><NumberField label="Komenda końcowa (s)" value={end} onChange={setEnd} min={1}/><Toggle checked={sides} onChange={setSides} label="Dwie strony, równa dawka"/>{sides&&<NumberField label="Przerwa na zmianę strony (s)" value={rest} onChange={setRest}/>}<p>Ruch: {Math.max(0,each)} s {sides?'na stronę':''}. Tekst wejścia: {text}</p></>}
    {group&&setGroup&&<Toggle label="Zaktualizuj także w zapisanych planach" checked={!!updateGroup} onChange={setGroup}/>}
    <p>Okna głosu szacunkowe — wymagają pomiaru przy przygotowaniu audio.</p><Toggle checked={checked} onChange={setChecked} label="Ćwiczenie sprawdzone na treningu"/><ErrorText>{error}</ErrorText><div className="warmup-actions"><Button onClick={onClose}>Anuluj</Button><Button primary onClick={()=>{try{onSave(make())}catch(e){setError((e as Error).message)}}}>Zapisz ćwiczenie</Button></div></div></Modal>
}
export function FavoriteButton({favorite,onClick,disabled=false,label}:{favorite:boolean;onClick:()=>void;disabled?:boolean;label:string}) {
  return <button type="button" className="icon-button warmup-heart" aria-pressed={favorite} aria-label={(favorite?'Usuń z ulubionych: ':'Dodaj do ulubionych: ')+label} title={favorite?'Usuń z ulubionych':'Dodaj do ulubionych'} disabled={disabled} onClick={onClick}><Heart size={23} fill={favorite?'currentColor':'none'}/></button>
}
function DurationField({label,value,onChange,min=0,max=7200}:{label:string;value:number;onChange:(n:number)=>void;min?:number;max?:number}) {
  const change=(n:number)=>{if(n>=min&&n<=max)onChange(n)}
  return <fieldset className="warmup-duration"><legend className="field-label">{label}</legend><div className="warmup-duration-pair"><NumberField label="Minuty" value={Math.floor(value/60)} onChange={n=>change(n*60+value%60)} max={Math.floor(max/60)}/><NumberField label="Sekundy" value={value%60} onChange={n=>change(Math.floor(value/60)*60+n)} max={59}/></div></fieldset>
}
function ExercisePicker({copy,plan,replace,onChoose,onClose}:{copy:WarmupCopy;plan:Plan;replace?:Occurrence;onChoose:(s:Occurrence[])=>void;onClose:()=>void}) {
  const form=useLanguage()
  const [query,setQuery]=useState(''),[group,setGroup]=useState(''),[favorite,setFavorite]=useState(false),[selected,setSelected]=useState<Occurrence[]>([]),[closed,setClosed]=useState<string[]>([])
  const {extras}=selectionCandidate(plan,selected)
  const picked=selectionTime(plan,[...extras,...selected]),report=inspectPlan(plan)
  const note=(s:Occurrence,label:string)=>[label,presentCount(report,s)?'W planie ×'+presentCount(report,s):''].filter(Boolean).join(' • ')
  const variants=replace?variantsFor(replace):[]
  const pick=(s:Occurrence)=>{if(replace){onChoose([s]);return}setSelected(prev=>selectExercise(prev,s))}
  const item=(id:string)=>{const checked=selected.some(s=>s.id===id);return <button key={id} type="button" className={'warmup-choice '+(checked?'primary-button':'secondary-button')} aria-pressed={replace?undefined:checked} onClick={e=>{if(e.detail<2)pick(factoryStep(id))}}><PickerCardContent text={pickerFactoryText(id,form)} checked={checked} note={note(factoryStep(id),variants.includes(id)?'Inny czas tego ćwiczenia':'')}/></button>}
  const available=librarySections(copy),filtered=librarySections(copy,{form,query,group,favorite})
  return <Modal title={replace?'Zamień ćwiczenie':'Wybierz ćwiczenia'} onClose={onClose}><div className="warmup-form warmup-picker"><div className="warmup-form warmup-picker-scroll"><TextField label="Szukaj ćwiczenia" value={query} onChange={setQuery}/><SelectField label="Grupa" value={group} onChange={setGroup}><option value="">Wszystkie grupy</option>{available.map(s=><option key={s.key} value={s.key}>{s.title}</option>)}</SelectField><Toggle label="Tylko ulubione" checked={favorite} onChange={setFavorite}/>
    {!replace&&selected.length>0&&<details><summary>Wybrane ćwiczenia</summary>{selected.map(s=><div className="warmup-row" key={s.uid}><span>{displayedStepName(s,form)} • {clock(s.czas_s)}</span><Button onClick={()=>setSelected(x=>x.filter(y=>y.uid!==s.uid))}>Odznacz</Button></div>)}</details>}
    {!filtered.length&&<p>Brak ćwiczeń pasujących do filtrów.</p>}
    {filtered.map(section=><section className="warmup-form" key={section.key}><h3>{section.title}</h3>{section.cards.map(card=>{
      if(card.kind==='own'){const e=card.exercise,checked=selected.some(s=>s.id===e.id);return <button key={card.key} type="button" className={'warmup-choice '+(checked?'primary-button':'secondary-button')} aria-pressed={replace?undefined:checked} onClick={event=>{if(event.detail<2)pick(customStep(e))}}><PickerCardContent text={pickerOwnText(e,form)} checked={checked} note={note(customStep(e),"Własne")}/></button>}
      if(!card.selectable)return <div key={card.key} className="warmup-thought warmup-choice"><PickerCardContent text={pickerFactoryText(card.ids[0],form)} note="W gotowym zakończeniu rozgrzewki."/></div>
      if(card.ids.length===1)return item(card.visibleIds[0])
      return <details className="warmup-card" key={card.key} open={libraryVariantOpen(card,closed)} onToggle={event=>{const open=event.currentTarget.open;setClosed(prev=>setLibraryVariantOpen(prev,card.key,open))}}><summary>{card.title} {selected.some(s=>card.ids.includes(s.id))?'✓':''}</summary><div className="warmup-detail">{card.visibleIds.map(id=>item(id))}</div></details>
    })}</section>)}
    </div>{!replace&&<div className="warmup-selection"><strong role="status">Wybrano {selected.length} • {clock(picked.seconds)}</strong>{extras.length>0&&<small>W tym wymagane ćwiczenia • {extras.map(s=>displayedStepName(s,form)).join(', ')}</small>}{picked.preparation>0&&<small>W tym przygotowanie szpady • {clock(picked.preparation)} z głosem</small>}<Button primary disabled={!selected.length} onClick={()=>onChoose(selected)}>Dodaj wybrane ({selected.length})</Button></div>}</div></Modal>
}

// Only the latest successful save in this tab has an in-memory undo trail.
// No UI decision or history is taken from a backup.
let lastEdit:{snapshot:string;history:Plan[]}|undefined
export function PlanEditor({initial,copy,commit,onClose,busy}:{initial:Plan;copy:WarmupCopy;commit:Commit;onClose:()=>void;busy:boolean}) {
  const form=useLanguage()
  const [plan,setPlan]=useState(()=>structuredClone(initial)),[picker,setPicker]=useState<string|null>(),[own,setOwn]=useState<{uid?:string;initial?:Exercise;source?:string}>(),[proposal,setProposal]=useState<Plan>(),[fitNotice,setFitNotice]=useState(''),[error,setError]=useState(''),[pause,setPause]=useState(30),[confirmCancel,setConfirmCancel]=useState(false),[confirmSuggestions,setConfirmSuggestions]=useState(false),[fitOpen,setFitOpen]=useState(false),[target,setTarget]=useState(initial.budżet_s??Math.max(300,planTime(initial).seconds))
  const [elastic,setElastic]=useState(false),[minRest,setMinRest]=useState(20),[maxRest,setMaxRest]=useState(45)
  const [orderNotice,setOrderNotice]=useState<{uid:string;message:string}>()
  const conditions=planConditions(plan),report=inspectPlan(plan,conditions),summary=planSummary(plan),problems=report.saveErrors
  const saved=copy.plany.find(p=>p.id===initial.id)
  const fromWarning=saved&&saved.kroki.length<initial.kroki.length?saved:undefined
  const [undo,setUndo]=useState<Plan[]>(()=>fromWarning?[fromWarning]:lastEdit?.snapshot===JSON.stringify(initial)?lastEdit.history:[])
  const [tipAction,setTipAction]=useState<'added'|'undone'|null>(fromWarning?'added':null)
  const previous=undo.at(-1)
  const added=tipAction==='added'&&previous?summary.count-planSummary(previous).count:0
  const prepared=added>0&&previous&&plan.kroki.length-previous.kroki.length>added
  useEffect(()=>{if(tipAction)focusSuggestions()},[tipAction,plan])
  const hasWeapon=plan.kroki.some(s=>armedMovement(plan,s))
  const awaitingPurpose=needsPurpose(plan)&&!plan.kroki.length
  const [pending,setPending]=useState<Change>()
  const live=useRef(plan)
  const trigger=useRef<HTMLButtonElement>(null)
  const returnFocus=useRef<HTMLElement|null>(null)
  const apply=(change:Change)=>{
    const result=change.commit(live.current)
    if(!result.applied){if(result.rule==='D04')setError('Plan się zmienił. Sprawdź sumę.');return}
    const back=change.kind==='undo'
    live.current=result.plan
    setTipAction(back&&tipAction==='added'?'undone':change.kind==='suggest'||change.kind==='repair'?'added':null)
    setUndo(stack=>back?stack.slice(0,-1):[...stack.slice(-29),plan])
    setPlan(result.plan);setPending(undefined);setProposal(undefined);setFitNotice('');setError('');setOrderNotice(undefined)
  }
  const update=(next:Plan,kind:Operation='edit')=>{
    if(pending||busy||live.current!==plan)return
    const change=simulateChange(plan,next,kind)
    if(change.error&&!(report.invalid&&change.scope==='5N'&&(change.after.time.seconds<report.time.seconds||change.after.findings.filter(f=>f.level===5).length<report.findings.filter(f=>f.level===5).length))){
      setError(change.error)
      requestAnimationFrame(()=>document.querySelector('.warmup-edit [role=alert]')?.scrollIntoView({block:'center'}))
      return
    }
    if(change.error){
      // A rescue copy may need several reductions. Never persist intermediate states.
      live.current=next;setPlan(next);setError(change.error);return
    }
    if(change.pending){
      returnFocus.current=picker!==undefined||own?trigger.current:document.activeElement as HTMLElement
      setPending(change)
    }
    else apply(change)
  }
  const addTip=(next:Plan)=>update(next,report.urgent?'repair':'suggest')
  const goBack=()=>{if(previous)update(previous,'undo')}
  const applyStep=(uid:string,fn:(x:Occurrence)=>Occurrence)=>update(syncWeaponPreparation(setStep(plan,uid,fn)))
  const add=(steps:Occurrence[])=>{
    const {candidate,extras}=selectionCandidate(plan,steps)
    update(candidate,extras.length?'repair':'edit')
  }
  const replace=(uid:string,fn:(x:Occurrence)=>Occurrence)=>{const old=plan.kroki.find(s=>s.uid===uid);if(old)update(replacePlanExercise(plan,uid,fn(old)),'replace')}
  const moveExercise=(index:number,delta:number)=>{const result=movePlanExercise(plan,index,delta);if(result.message)setOrderNotice({uid:plan.kroki[index].uid,message:result.message});else update(result.plan)}
  const upsert=(steps:Occurrence[])=>{if(picker){const s=steps[0];replace(picker,old=>({...s,uid:old.uid,przerwa_po_s:old.przerwa_po_s,serie:old.serie,między_s:old.między_s??0,blokada:false}))}else add(steps);setPicker(undefined)}
  const persist=async()=>{
    try{
      const result=simulateChange(plan,plan,'save').commit(plan)
      if(!result.applied)throw Error('Sprawdź dane przed zapisem.')
      const next=savePlan(copy,result.plan),stored=next.plany.find(p=>p.id===plan.id)!
      if(await commit(next)){
        lastEdit={snapshot:JSON.stringify(stored),history:undo.map(p=>({...p,rewizja:stored.rewizja,własne_zmiany:stored.własne_zmiany}))}
        onClose();location.hash="#/rozgrzewka"
      }
    }catch(e){setError((e as Error).message)}
  }
  const save=()=>{if(!userText(plan.nazwa)||!plan.kroki.length){setError('Wpisz nazwę i dodaj przynajmniej jedno ćwiczenie.');return}if(problems.length){setError('Popraw wskazane problemy przed zapisem.');return}if(report.warning||saved)setConfirmSuggestions(true);else void persist()}
  return <div className="warmup-edit" onKeyDownCapture={e=>{if(e.repeat&&['Enter',' '].includes(e.key))e.preventDefault()}} data-preserve-on-update="">
    <SectionPanel id="warmup-edit-title" title="Twoja rozgrzewka"><div className="warmup-form warmup-purpose">
      <TextField label="Nazwa rozgrzewki" value={plan.nazwa} onChange={n=>update({...plan,nazwa:n})}/>
      <PurposeFields plan={plan} initial={initial} onChange={update}/>
      {awaitingPurpose?<p>Wybierz cel, żeby dodać ćwiczenia.</p>:<PlanStatus plan={plan} report={report} link/>}
      {undo.length>0&&<Button onClick={goBack}>Cofnij</Button>}
    </div></SectionPanel>
    {awaitingPurpose?<Button onClick={()=>setConfirmCancel(true)}>Anuluj</Button>:<SectionPanel id="warmup-edit-steps" title="Ćwiczenia"><div className="warmup-actions"><button ref={trigger} className="primary-button" type="button" onClick={()=>setPicker(null)}>Dodaj z biblioteki</button><Button onClick={()=>setOwn({})}>Własne ćwiczenie</Button></div>
    {plan.kroki.map((s,index)=>s.id==='PRE'&&s.automatyczne_przygotowanie?<div className="warmup-step-row" key={s.uid}>
      <details className="warmup-card"><summary><span><strong>{index+1}. {displayedStepName(s,form)}</strong><small>Automatycznie • {clock(stepSeconds(s))} z głosem</small></span></summary>
        <div className="warmup-detail">5 s na komunikat i 30 s na przygotowanie szpady przed pierwszym ćwiczeniem z bronią.</div>
      </details>
    </div>:<div key={s.uid}><div className="warmup-step-row"><details className="warmup-card"><summary><span><strong>{index+1}. {displayedStepName(s,form)}</strong><small>{stepDose(s)&&stepDose(s)+' • '}Łącznie: {clock(stepSeconds(s))}{s.serie>1?' • '+s.serie+' ×':''}</small></span></summary><div className="warmup-detail">
      {s.migawka?.opis&&<p>{exerciseDescription(s.migawka,form)}</p>}{stepDose(s)&&<p>{stepDose(s)}</p>}<p>{stepTiming(s)}</p><p><strong>Dostępny sprzęt:</strong> {s.migawka?.wymagania.join(', ')||stepCatalog(s).indeks[s.id]?.warunek||'bez sprzętu'}</p>
      {s.migawka&&copy.ćwiczenia.some(e=>e.id===s.id&&JSON.stringify(e)!==JSON.stringify(s.migawka))&&<Button onClick={()=>{const e=copy.ćwiczenia.find(e=>e.id===s.id)!;if(window.confirm('Zaktualizować to ćwiczenie? '+e.powtórzenia+', '+clock(e.czas_s)+'.'))replace(s.uid,k=>({...customStep(e),uid:k.uid,serie:k.serie,przerwa_po_s:k.przerwa_po_s,między_s:k.między_s??0,blokada:false}))}}>Aktualizuj z biblioteki</Button>}
      <NumberField label="Liczba serii całego ćwiczenia" value={s.serie} onChange={n=>applyStep(s.uid,k=>({...k,serie:n}))} min={1} max={3600}/>
      {s.serie>1&&<DurationField label="Przerwa między seriami" value={s.między_s??0} onChange={n=>applyStep(s.uid,k=>({...k,między_s:n}))}/>}
      {sourceId(s)==='N02'&&<Toggle checked={weaponNeeded(plan,s)} label="Ze szpadą" onChange={v=>applyStep(s.uid,k=>({...k,ze_szpadą:v}))}/>}<DurationField label="Przerwa po ćwiczeniu" value={s.przerwa_po_s} onChange={n=>applyStep(s.uid,k=>({...k,przerwa_po_s:n}))}/>
      <div className="warmup-actions">{sourceId(s)==='K02'?<Button onClick={()=>{if(window.confirm('Zastąpić starsze ćwiczenie zatwierdzonymi dwoma krokami?'))update(replaceLegacy(plan,s.uid))}}>Zastąp starsze ćwiczenie</Button>:<>{(s.id!=='PRE'||!hasWeapon)&&<Button onClick={()=>setPicker(s.uid)}>Zmień ćwiczenie lub czas</Button>}{(s.migawka||catalog.indeks[s.id]?.rodzaj==='ruch')&&<Button onClick={()=>setOwn({uid:s.uid,initial:s.migawka??undefined,source:s.migawka?undefined:s.id})}>Edytuj wykonanie</Button>}{!s.migawka&&catalog.indeks[s.id]?.rodzaj==='ruch'&&!['K01','K03'].includes(s.id)&&<Button onClick={()=>setOwn({source:s.id})}>Dodaj własną kopię</Button>}</>}
      {s.id!=='PRE'&&<Button onClick={()=>update(insertPlanExercises(plan,[{...structuredClone(s),uid:userId()}],index+1))}>Dodaj jeszcze raz</Button>}{(s.id!=='PRE'||!hasWeapon||plan.kroki.filter(k=>k.id==='PRE').length>1)&&<Button onClick={()=>update(syncWeaponPreparation({...plan,kroki:plan.kroki.filter(x=>x.uid!==s.uid)}))}>Usuń</Button>}</div>
      <Toggle checked={s.blokada} onChange={v=>applyStep(s.uid,k=>({...k,blokada:v}))} label="Nie zmieniaj przy dopasowywaniu czasu"/>
      </div></details><div className="warmup-arrows"><button type="button" className="icon-button" aria-label={'Przesuń w górę: '+displayedStepName(s,form)} disabled={index===0} onClick={()=>moveExercise(index,-1)}>↑</button><button type="button" className="icon-button" aria-label={'Przesuń w dół: '+displayedStepName(s,form)} disabled={index===plan.kroki.length-1} onClick={()=>moveExercise(index,1)}>↓</button></div></div>{orderNotice?.uid===s.uid&&<p className="error-text" role="status">{orderNotice.message}</p>}</div>)}
    <details className="warmup-card"><summary>Dodaj przerwę</summary><div className="warmup-detail"><DurationField label="Odpoczynek" value={pause} onChange={setPause} min={1}/><Toggle checked={elastic} onChange={setElastic} label="Pozwól dopasować długość przerwy"/>{elastic&&<><DurationField label="Najkrótsza przerwa" value={minRest} onChange={setMinRest} min={5}/><DurationField label="Najdłuższa przerwa" value={maxRest} onChange={setMaxRest} min={5}/></>}<Button onClick={()=>{try{add([customStep(elastic?elasticPause(pause,minRest,maxRest):pauseExercise(pause))])}catch(e){setError((e as Error).message)}}}>Dodaj przerwę</Button></div></details>
    <details className="warmup-card"><summary>Szczegóły</summary><div className="warmup-detail"><p>Wypady: {report.lunges} • Szybkie serie: {report.speed}</p><h3>Dostępny sprzęt</h3><Toggle checked={conditions.szpada} onChange={v=>update(withPlanConditions(plan,{...conditions,szpada:v}))} label="Mam szpadę"/><Toggle checked={conditions.ściana} onChange={v=>update(withPlanConditions(plan,{...conditions,ściana:v}))} label="Mam ścianę do podparcia"/><Toggle checked={conditions.partnerka} onChange={v=>update(withPlanConditions(plan,{...conditions,partnerka:v}))} label={factoryText('Mam partnerkę do końcowego sparingu',form)}/>{!plan.swobodny&&catalog.programy[plan.szablon].wariant_sparing&&<SelectField label="Zakończenie" value={plan.sparing??''} onChange={v=>update({...plan,sparing:v||null})}><option value="">Dwa zadania solo</option>{conditions.partnerka&&Object.entries(catalog.sparing).map(([id,s])=><option key={id} value={id}>{s.nazwa}</option>)}</SelectField>}<TextField label="Notatka" value={plan.notatka} onChange={n=>update({...plan,notatka:n})} area/></div></details>
    <details className="warmup-card" open={fitOpen} onToggle={e=>setFitOpen(e.currentTarget.open)}><summary>Dopasuj do czasu</summary><div className="warmup-detail"><DurationField label="Dostępny czas" value={target} onChange={n=>{setTarget(n);setProposal(undefined);setFitNotice('')}} min={1} max={14400}/><Button onClick={()=>update({...plan,budżet_s:target})}>Ustaw cel czasowy</Button><Button onClick={()=>{const result=fitPlan({...plan,budżet_s:target});setProposal(result.proposal??undefined);setFitNotice((!result.proposal&&result.nearest.length?'Najbliższy czas • '+result.nearest.map(mmss).join(' lub ')+'. ':'')+(result.delta<0?'Obecny plan jest dłuższy o '+clock(-result.delta)+'. ':'')+(result.delta===0?'Czas już zgodny.':result.proposal?'Sprawdź proponowane zmiany.':result.delta<0?'Nie da się bezpiecznie skrócić tego planu do wybranego czasu.':'Możesz zakończyć wcześniej lub dodać przerwę.'))}}>Zaproponuj dopasowanie</Button>{fitNotice&&<p role="status">{fitNotice}</p>}{proposal&&<><strong>Proponowany czas: {clock(planTime(proposal).seconds)}</strong>{proposal.kroki.map((s,i)=>(s.id!==plan.kroki[i].id||s.czas_s!==plan.kroki[i].czas_s)&&<p key={s.uid}><StepDifference before={plan.kroki[i]} after={s}/></p>)}<Button primary onClick={()=>update(proposal,'fit')}>Zastosuj zmiany</Button><Button onClick={()=>{setProposal(undefined);setFitNotice('')}}>Odrzuć propozycję</Button></>}{plan.budżet_s!==null&&<Button onClick={()=>update({...plan,budżet_s:null})}>Bez docelowego czasu</Button>}</div></details>
    {problems.length>0&&plan.kroki.length>0&&<div className="warmup-detail" role="status"><strong>Sprawdź dane ćwiczenia</strong>{problems.map(x=><p key={x}>{x}</p>)}</div>}
    {plan.kroki.length>0&&(tipAction||report.warning||report.assessment.extras.length>0||report.assessment.notes.length>0||report.assessment.covered.length>0)&&<div id="warmup-suggestions" tabIndex={-1}>
      {tipAction&&<div className="warmup-summary warmup-added">
        <p role="status">{tipAction==='undone'?'Cofnięto zmianę':added===0?'Zmieniono kolejność':<>Dodano {added} {added===1?'ćwiczenie':added<5?'ćwiczenia':'ćwiczeń'}{prepared?' i przygotowanie szpady':''}</>} • Razem {clock(report.time.seconds)}</p>
        {tipAction==='added'&&<Button onClick={goBack}>Cofnij</Button>}
      </div>}
      <Suggestions key={JSON.stringify([plan.szablon,plan.tylko_wybrane,plan.kroki.map(s=>[s.uid,s.id,s.serie,s.czas_s,s.blokada,s.przerwa_po_s]),conditions,plan.budżet_s])} plan={plan} report={report} onAdd={addTip}/>
    </div>}
    <div className="warmup-summary" aria-live="polite"><strong>Łączny czas: {clock(summary.seconds)}</strong><p>Ćwiczenia: {summary.count}{summary.pauses>0?' • Przerwy: '+clock(summary.pauses):''}</p>{summary.finishPending&&<small>Końcowy komunikat głosowy może wydłużyć czas.</small>}</div>
    <ErrorText>{error}</ErrorText><div className="warmup-actions"><Button disabled={busy} onClick={()=>setConfirmCancel(true)}>Anuluj</Button><Button primary disabled={busy} onClick={save}>Zapisz rozgrzewkę</Button></div></SectionPanel>}
    {pending&&<Consent requests={[{plan,change:pending}]} copy={copy} cancel={message=>{
      pending.cancel();setPending(undefined);setError(message??'')
      if(!message)requestAnimationFrame(()=>{(returnFocus.current?.isConnected&&returnFocus.current!==document.body?returnFocus.current:trigger.current)?.focus()})
    }} accept={()=>apply(pending)}/>}
    {picker!==undefined&&<ExercisePicker plan={plan} copy={copy} replace={plan.kroki.find(s=>s.uid===picker)} onChoose={upsert} onClose={()=>setPicker(undefined)}/>}
    {own&&<ExerciseForm origin={plan.kroki.find(s=>s.uid===own.uid)} initial={own.initial} source={own.source} onClose={()=>setOwn(undefined)} onSave={e=>{if(own.uid)replace(own.uid,s=>({...customStep(e),uid:s.uid,przerwa_po_s:s.przerwa_po_s,serie:s.serie,między_s:s.między_s??0,blokada:false}));else add([customStep(e)]);setOwn(undefined)}}/>}
    {confirmSuggestions&&<Modal title={saved?"Zastąpić zapisany plan?":"Sugestie asystenta"} onClose={()=>setConfirmSuggestions(false)}><div className="warmup-form">{saved&&<p>{mmss(planTime(saved).seconds)} → {mmss(report.time.seconds)}</p>}<PlanStatus plan={plan} report={report}/><div className="warmup-actions"><Button onClick={()=>{setConfirmSuggestions(false);requestAnimationFrame(focusSuggestions)}}>Wróć do sugestii</Button><Button primary disabled={busy} onClick={()=>{setConfirmSuggestions(false);void persist()}}>{report.warning?'Zapisz mimo to':'Zastąp plan'}</Button></div></div></Modal>}
    {confirmCancel&&<Modal title="Anulować edycję?" onClose={()=>setConfirmCancel(false)}><p>Ostatni zapis pozostanie bez zmian.</p><div className="warmup-actions"><Button onClick={()=>setConfirmCancel(false)}>Kontynuuj edycję</Button><Button onClick={onClose}>Odrzuć zmiany</Button></div></Modal>}
  </div>
}

function ThoughtForm({initial,onSave,onClose}:{initial?:Thought;onSave:(t:Thought)=>void;onClose:()=>void}) {
  const [t,setT]=useState<Thought>(initial??{id:userId(),nazwa:'',zdanie:'',kategoria:'Moje zadania',kiedy_stosować:'',co_ci_to_daje:''}),[error,setError]=useState('')
  return <Modal title="Własna myśl" onClose={onClose}><div className="warmup-form">{([['nazwa','Nazwa'],['zdanie','Pełna treść'],['kategoria','Kategoria'],['kiedy_stosować','Kiedy stosować?'],['co_ci_to_daje','Co Ci to daje?']] as const).map(([key,label])=><TextField key={key} label={label} value={t[key]} area={key!=='nazwa'&&key!=='kategoria'} onChange={v=>setT({...t,[key]:v})}/>)}<ThoughtPreview key={t.zdanie} text={t.zdanie}/><ErrorText>{error}</ErrorText><Button primary onClick={()=>{if(!userText(t.nazwa)||!userText(t.zdanie)||!userText(t.kategoria)){setError('Podaj nazwę, treść i kategorię.');return}onSave(t)}}>Zapisz myśl</Button></div></Modal>
}
function ThoughtDisplay({t}:{t:Thought}){return <article className="warmup-thought"><strong>{t.nazwa}</strong><p>{t.zdanie}</p>{(t.kiedy_stosować||t.co_ci_to_daje)&&<details><summary>Dowiedz się więcej</summary>{t.kiedy_stosować&&<p><strong>Kiedy stosować?</strong> {t.kiedy_stosować}</p>}{t.co_ci_to_daje&&<p><strong>Co Ci to daje?</strong> {t.co_ci_to_daje}</p>}</details>}</article>}
function MentalEditor({copy,commit,onClose,busy,initial}:{copy:WarmupCopy;commit:Commit;onClose:()=>void;busy:boolean;initial?:Plan}) {
  const form=useLanguage()
  const [draft,setDraft]=useState(()=>initial?reopenMental(copy,initial):structuredClone(copy)),[choose,setChoose]=useState<Role>(),[filter,setFilter]=useState(''),[favorite,setFavorite]=useState(false),[edit,setEdit]=useState<Thought|null>(),[name,setName]=useState(initial?.nazwa??'Mój plan mentalny'),[warning,setWarning]=useState('')
  const list=thoughts(draft,form),active=draft.ustawienia.aktywne,preview=reviewScript({program:'mind',form,draft}),setSettings=(u:WarmupCopy['ustawienia'])=>setDraft({...draft,ustawienia:u})
  const toggleFavorite=(id:string)=>setSettings({...draft.ustawienia,ulubione:draft.ustawienia.ulubione.includes(id)?draft.ustawienia.ulubione.filter(x=>x!==id):[...draft.ustawienia.ulubione,id]})
  const remove=(t:Thought)=>{const uses=roles.filter(r=>draft.ustawienia.role[r]===t.id);if(!window.confirm('Usunąć własną myśl? '+(uses.length?'Zastąpi to jej aktywne przypisania domyślnymi. ':'')+'Zapisane plany pozostaną bez zmian.'))return;setDraft({...draft,myśli:draft.myśli.filter(x=>x.id!==t.id),ustawienia:{...draft.ustawienia,role:{...draft.ustawienia.role,...Object.fromEntries(uses.map(r=>[r,r]))},ulubione:draft.ustawienia.ulubione.filter(x=>x!==t.id)}})}
  return <div className="warmup-edit" data-preserve-on-update=""><SectionPanel id="warmup-mental-edit" title={initial?"Edytuj zapisany plan":"Mój plan"}>{initial&&<p>Zmiany dotyczą wyłącznie tej kopii. Domyślne przypisania i pozostałe plany pozostają bez zmian.</p>}<p>Od jednej do trzech myśli. Główna wraca na końcu. Bez losowania i ponownego wyboru przed treningiem.</p>
    {active.map((r,i)=>{const t=list.find(t=>t.id===draft.ustawienia.role[r])!;return <div key={r} className="warmup-detail"><h3>{roleNames[r]}{r==='walka'?' — główna':''}</h3><ThoughtDisplay t={t}/>{contextWarning(r,t)&&<p role="status">Uwaga: treść może nie odpowiadać zapowiedzi tej roli. Zmień przypisanie lub sprawdź kontekst.</p>}<div className="warmup-actions"><Button onClick={()=>{setChoose(r);setFilter('');setFavorite(false)}}>Zmień</Button><Button onClick={()=>toggleFavorite(t.id)}>{draft.ustawienia.ulubione.includes(t.id)?'Usuń z ulubionych':'Polub'}</Button>{r!=='walka'&&<Button onClick={()=>setSettings({...draft.ustawienia,aktywne:active.filter(x=>x!==r)})}>Wyłącz</Button>}</div><OrderButtons index={i} length={active.length} onMove={d=>setSettings({...draft.ustawienia,aktywne:move(active,i,d)})}/></div>})}
    {roles.filter(r=>!active.includes(r)).map(r=><Button key={r} onClick={()=>setSettings({...draft.ustawienia,aktywne:[...active,r]})}>Włącz: {roleNames[r]}</Button>)}
    <Button onClick={()=>setSettings({...draft.ustawienia,role:defaultCopy().ustawienia.role,aktywne:[...roles]})}>Przywróć trzy domyślne myśli</Button>
    <p>Trzy tablice 5×5 bez limitu czasu. Czas nagrania zobaczysz po przygotowaniu.</p>
    <details className="warmup-card"><summary>Podgląd treningu</summary><div className="warmup-detail">{preview.map(b=><div key={b.id}><strong>{b.name}</strong>{b.events.map((e,i)=>e.text&&<p key={i}>{e.text}</p>)}</div>)}</div></details>
    {initial&&<TextField label="Nazwa zapisanego planu" value={name} onChange={setName}/>}
    <div className="warmup-actions"><Button disabled={busy} onClick={onClose}>Anuluj</Button>{initial?<Button primary disabled={busy||!name.trim()} onClick={()=>{void commit(savePlan(copy,reviseMental(initial,draft,name))).then(ok=>{if(ok)onClose()})}}>Zapisz plan</Button>:<><Button primary disabled={busy} onClick={()=>{void commit(draft).then(ok=>{if(ok)onClose()})}}>Zapisz mój plan</Button><details className="warmup-card"><summary>Zapisz też jako osobny plan</summary><div className="warmup-detail"><TextField label="Nazwa planu" value={name} onChange={setName}/><Button disabled={busy||!name.trim()} onClick={()=>{void commit(savePlan(draft,snapshotMental(draft,name))).then(ok=>{if(ok)onClose()})}}>Zapisz osobny plan</Button></div></details></>}</div>
  </SectionPanel><SectionPanel id="warmup-own-thoughts" title="Własne myśli"><Button onClick={()=>setEdit(null)}>Napisz własną</Button>{draft.myśli.map(t=><div key={t.id} className="warmup-detail"><ThoughtDisplay t={t}/><div className="warmup-actions"><Button onClick={()=>setEdit(t)}>Edytuj</Button><Button onClick={()=>toggleFavorite(t.id)}>{draft.ustawienia.ulubione.includes(t.id)?'Usuń z ulubionych':'Polub'}</Button><Button onClick={()=>remove(t)}>Usuń</Button></div></div>)}</SectionPanel>
  {choose&&<Modal title={'Wybierz myśl — '+roleNames[choose]} onClose={()=>{setChoose(undefined);setWarning('')}}><div className="warmup-form"><SelectField label="Sytuacja" value={filter} onChange={setFilter}><option value="">Wszystkie</option>{[...new Set(list.map(t=>t.kategoria))].map(s=><option key={s}>{s}</option>)}</SelectField><Toggle label="Ulubione" checked={favorite} onChange={setFavorite}/><ErrorText>{warning}</ErrorText>{list.filter(t=>(!filter||t.kategoria===filter)&&(!favorite||draft.ustawienia.ulubione.includes(t.id))).map(t=><div key={t.id} className="warmup-detail"><ThoughtDisplay t={t}/><div className="warmup-actions"><Button onClick={()=>{if(contextWarning(choose,t)&&!window.confirm('Treść może nie pasować do zapowiedzi. Czy świadomie przypisać tę myśl?')){setWarning('Wybierz myśl zgodną z kontekstem.');return}setSettings({...draft.ustawienia,role:{...draft.ustawienia.role,[choose]:t.id}});setChoose(undefined);setWarning('')}}>Wybierz</Button><Button onClick={()=>toggleFavorite(t.id)}>{draft.ustawienia.ulubione.includes(t.id)?'Usuń z ulubionych':'Polub'}</Button>{!t.id.startsWith('user.')&&<Button onClick={()=>{setChoose(undefined);setEdit({...t,id:userId()})}}>Utwórz własną kopię</Button>}</div></div>)}<Button onClick={()=>{setChoose(undefined);setEdit(null)}}>Napisz własną</Button></div></Modal>}
  {edit!==undefined&&<ThoughtForm initial={edit??undefined} onClose={()=>setEdit(undefined)} onSave={t=>{setDraft({...draft,myśli:[...draft.myśli.filter(x=>x.id!==t.id),t],kategorie:[...new Set([...draft.kategorie,t.kategoria])]});setEdit(undefined)}}/>}
  </div>
}
export function OwnExercises({copy,commit,busy,entries,showAdd=true}:{copy:WarmupCopy;commit:Commit;busy:boolean;entries:readonly Exercise[];showAdd?:boolean}) {
  const form=useLanguage()
  const [own,setOwn]=useState<Exercise|null>()
  const [batch,setBatch]=useState<ReturnType<typeof previewGroup>>()
  const [message,setMessage]=useState('')
  const [group,setGroup]=useState(false)
  return <>{showAdd&&<Button onClick={()=>setOwn(null)}>Dodaj własne ćwiczenie</Button>}{entries.map(e=><article className="warmup-thought" key={e.id}><div className="warmup-row"><h3>{e.nazwa}</h3><FavoriteButton label={e.nazwa} favorite={isFavorite(copy,e.id)} disabled={busy} onClick={()=>void commit(toggleFavorite(copy,e.id))}/></div><p>{clock(e.czas_s)} • {e.kategoria}</p><details className="warmup-card"><summary>Szczegóły</summary><div className="warmup-detail"><p>{exerciseDescription(e,form)}</p><p>{e.powtórzenia} • {e.wymagania.join(', ')||'bez sprzętu'}</p><div className="warmup-actions"><Button onClick={()=>{setGroup(false);setOwn(e)}}>Edytuj</Button><Button disabled={busy} onClick={()=>{if(window.confirm('Usunąć z biblioteki? Zapisane plany zachowają ćwiczenie.'))void commit({...copy,ćwiczenia:copy.ćwiczenia.filter(x=>x.id!==e.id),ustawienia:{...copy.ustawienia,ulubione:copy.ustawienia.ulubione.filter(x=>x!==e.id)}})}}>Usuń</Button></div></div></details></article>)}
  {message&&<ErrorText>{message}</ErrorText>}
  {batch&&<Consent requests={batch.changes.map(change=>({change,plan:copy.plany.find(p=>p.id===change.candidate.id)!}))} copy={copy}
    cancel={text=>{setMessage(text??'');setBatch(undefined)}} accept={()=>{try{void commit(batch.apply(copy))}catch(e){setMessage((e as Error).message)}setBatch(undefined)}}/>}
  {own!==undefined&&<ExerciseForm group={!!own&&copy.plany.some(p=>p.kroki.some(s=>s.id===own.id))} updateGroup={group} setGroup={setGroup} initial={own??undefined} onClose={()=>setOwn(undefined)} onSave={e=>{if(own&&group&&copy.plany.some(p=>p.kroki.some(s=>s.id===e.id))){const proposal=previewGroup(copy,e);if(proposal.error)throw Error(proposal.error);setBatch(proposal);setOwn(undefined);setGroup(false);return}const next={...copy,ćwiczenia:[...copy.ćwiczenia.filter(x=>x.id!==e.id),e]};validateWarmup(next);void commit(next).then(ok=>{if(ok)setOwn(undefined)})}}/>}</>
}
function StepDifference({before,after}:{before:Occurrence;after:Occurrence}){
  const form=useLanguage()
  const describe=(s:Occurrence)=>[displayedStepName(s,form),stepDose(s),clock(s.czas_s),stepCatalog(s).indeks[s.id]?.warunek!==stepCatalog(before).indeks[before.id]?.warunek?stepCatalog(s).indeks[s.id]?.warunek:''].filter(Boolean).join(' • ')
  return <>{describe(before)} → {describe(after)}{describe(before)===describe(after)?' • Nowa instrukcja':''}</>
}

function UpdatePreview({original,draft,onClose,onAccept}:{original:Plan;draft:Plan;onClose:()=>void;onAccept:()=>void}){
  return <Modal title="Porównaj rozgrzewki" onClose={onClose}>
    <div className="warmup-form">
      <p>{original.nazwa} • {clock(planTime(original).seconds)} → {clock(planTime(draft).seconds)}</p>
      <p>Zmienią się instrukcje i dawki fabryczne. Zachowasz kolejność, wszystkie wystąpienia, własne ćwiczenia, serie, przerwy i blokady. Oryginał pozostanie bez zmian.</p>
      {draft.kroki.map((after,i)=>{
        const before=original.kroki[i]
        if(before.wersja===after.wersja||JSON.stringify(stepCatalog(before).bloki[before.id])===JSON.stringify(catalog.bloki[after.id]))return null
        return <p key={after.uid}>{i+1}. <StepDifference before={before} after={after}/>{before.serie>1?' × '+before.serie:''}</p>
      })}
      <div className="warmup-actions"><Button onClick={onClose}>Anuluj</Button><Button primary onClick={onAccept}>Otwórz kopię do edycji</Button></div>
    </div>
  </Modal>
}

export function Workspace({copy,commit,busy,view="create"}:{copy:WarmupCopy;commit:Commit;busy:boolean;view?:"create"|"saved"|"mental"}) {
  const [update,setUpdate]=useState<{original:Plan;draft:Plan}>()
  const [draft,setDraft]=useState<Plan>(),[inspect,setInspect]=useState<string>(),[mentalEdit,setMentalEdit]=useState<Plan>()
  if(draft)return <PlanEditor key={draft.id} initial={draft} copy={copy} commit={commit} onClose={()=>setDraft(undefined)} busy={busy}/>
  if(mentalEdit)return <MentalEditor key={mentalEdit.id} initial={mentalEdit} copy={copy} commit={commit} onClose={()=>setMentalEdit(undefined)} busy={busy}/>
  if(view==="mental")return <MentalEditor copy={copy} commit={commit} onClose={()=>{location.hash="#/rozgrzewka"}} busy={busy}/>
  const ids=orderedPhysical(copy)
  function remove(p:Plan){if(window.confirm('Usunąć plan „'+p.nazwa+'”?'))void commit(deletePlan(copy,p.id))}
  return <>
    {update&&<UpdatePreview {...update} onClose={()=>setUpdate(undefined)} onAccept={()=>{setDraft(update.draft);setUpdate(undefined)}}/>}
    {view==="create"?<SectionPanel id="warmup-create" title="Stwórz rozgrzewkę"><Button primary onClick={()=>setDraft(newFreeDraft())}>Od podstaw</Button><details className="warmup-card"><summary>Utwórz kopię gotowej rozgrzewki</summary><div className="warmup-detail">{physicalIds.map(id=><Button key={id} onClick={()=>setDraft({...newPlan(id),budżet_s:null})}>{catalog.programy[id].nazwa} • {clock(catalog.programy[id].czas_s)}</Button>)}</div></details></SectionPanel>:<SectionPanel id="warmup-create" title="Zarządzaj rozgrzewkami"><p>Ulubione są zawsze na początku. Strzałkami zmienisz kolejność w każdej grupie.</p>{ids.map(id=>{const p=copy.plany.find(x=>x.id===id),frozen=p&&inspectPlan(p).invalid,name=p?.nazwa??catalog.programy[id].nazwa,group=ids.filter(x=>isFavorite(copy,x)===isFavorite(copy,id)),index=group.indexOf(id);return <article key={id} className="warmup-thought"><div className="warmup-row"><div><h3>{name}</h3><small>Baza kreatora • {clock(p?planTime(p).seconds:catalog.programy[id].czas_s)}{p?.tylko_wybrane?' • Wybrane ćwiczenia':''}</small></div>{p&&<PlanWarning copy={copy} plan={p} onEdit={setDraft}/>}<FavoriteButton label={name} favorite={isFavorite(copy,id)} disabled={busy} onClick={()=>void commit(toggleFavorite(copy,id))}/></div><div className="warmup-actions"><Button primary onClick={()=>setInspect(id)}>Trening</Button><OrderButtons index={index} length={group.length} onMove={d=>{if(!busy)void commit(reorderPhysical(copy,id,d))}}/>{p&&!frozen&&<Button onClick={()=>setDraft(structuredClone(p))}>Edytuj</Button>}<Button onClick={()=>{if(p)setDraft(duplicatePlan(p));else setDraft({...newPlan(id as ProgramId),budżet_s:null})}}>{frozen?'Napraw na kopii':'Utwórz kopię'}</Button>{p&&!frozen&&canUpdatePlan(p)&&<Button onClick={()=>setUpdate({original:p,draft:updatedPlanCopy(p)})}>Porównaj z nową wersją</Button>}{p&&!frozen&&<Button disabled={busy} onClick={()=>remove(p)}>Usuń</Button>}</div></article>})}</SectionPanel>}
    {view==="saved"&&copy.plany.some(p=>p.rodzaj==='mental')&&<SectionPanel id="warmup-saved-mental" title="Zapisane plany mentalne">{copy.plany.filter(p=>p.rodzaj==='mental').map(p=><article key={p.id} className="warmup-thought"><h3>{p.nazwa}</h3><div className="warmup-actions"><Button primary onClick={()=>setInspect(p.id)}>Trening</Button>{p.szablon==='mind'&&<Button onClick={()=>setMentalEdit(p)}>Edytuj</Button>}<Button disabled={busy} onClick={()=>void commit(savePlan(copy,duplicatePlan(p)))}>Utwórz kopię</Button><Button disabled={busy} onClick={()=>remove(p)}>Usuń</Button></div></article>)}</SectionPanel>}
    {inspect&&<Player key={inspect} copy={copy} id={inspect} onClose={()=>setInspect(undefined)}/>}
  </>
}
