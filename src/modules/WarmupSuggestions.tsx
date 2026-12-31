import { useLanguage } from '../use-language'
import { factoryText } from './warmup-language'
import { simulateChange, type Change } from './warmup-operation'
import { Consent } from './WarmupConsent'
import { TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Modal } from '../components/controls'
import { areas, needsPurpose, type Area } from './warmup-assessment'
import { previewOptional, previewSuggestions } from './warmup-additions'
import { catalog, clock, inspectPlan, planPurpose, displayedStepName, withPurpose, type PhysicalTemplate, type Plan, type WarmupCopy } from './warmup-plan'
import { movementDose, stepDose } from './warmup-picker-display'

type Report=ReturnType<typeof inspectPlan>
type Edit=(p:Plan)=>void
type Props={plan:Plan;report:Report}
const names=(keys:Area[])=>keys.map(k=>areas[k].etykieta).join(' • ')
const duration=(s:number)=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
const overrun=(report:Report)=>report.difference<0?'Przekraczasz wybrany czas o '+clock(-report.difference)+'. Możesz zmienić cel czasowy.':''
const missingGear='Bez szpady nie dodasz pracy z bronią. Możesz zapisać ten plan i wrócić do niego później.'

const purposes=[
  ['rozgrzewka','Rozgrzewka przed pierwszą walką','Pełne przygotowanie do rozpoczęcia walki.'],
  ['dogrzewanie','Dogrzewanie między walkami','Podtrzymanie lub odzyskanie gotowości do walki.'],
  ['wybrane','Zestaw wybranych ćwiczeń','Dowolne ćwiczenia bez wymogu pełnej rozgrzewki.'],
] as const

export function PurposeFields({plan,onChange,initial}:{plan:Plan;onChange:Edit;initial:Plan}){
  const purpose=needsPurpose(plan)?undefined:planPurpose(plan)
  return <fieldset className="choice-field warmup-goals">
    <legend>Co chcesz przygotować?</legend>
    {purposes.map(([key,title,description])=><label key={key}>
      <input type="radio" name="warmup-purpose" value={key} checked={purpose===key}
        onChange={()=>onChange(withPurpose(plan,key,initial.rodzaj===key?initial.szablon as PhysicalTemplate:undefined))}/>
      <span><strong>{title}</strong><small>{description}</small></span>
    </label>)}
  </fieldset>
}

function statusText({report,plan}:Props){
  const {braki,stan}=report.assessment
  if(stan==='pusty')return 'Dodaj pierwsze ćwiczenie'
  if(needsPurpose(plan))return 'Wybierz cel, żeby sprawdzić, czego brakuje.'
  if(plan.tylko_wybrane)return 'Wybrane ćwiczenia'
  if(braki.length)return 'W planie brakuje\n'+names(braki)
  if(report.urgent)return 'Sprawdź plan przed wykonaniem.'
  return report.assessment.extras.length
    ?'Podstawowe elementy uwzględnione. Możesz jeszcze rozszerzyć przygotowanie do walki.'
    :'Podstawowe elementy uwzględnione.'
}
function firstIssue(report:Report){
  return report.findings.find(f=>f.level>=3)?.text??report.conflicts[0]??report.suggestions[0]??'Sprawdź kolejność ćwiczeń.'
}
export function PlanStatus({plan,report,link=false}:{link?:boolean}&Props){
  const {stan,queue,extras,notes}=report.assessment
  const restricted=queue.some(t=>t.area==='blade'&&!t.ids.length)
  return <div className="warmup-summary warmup-status">
    <strong>Łączny czas z głosem • {duration(report.time.seconds)}</strong>
    <div role="status">
      <p>{!plan.kroki.length?statusText({plan,report}):report.urgent||report.findings.some(f=>f.level>=3)?firstIssue(report):report.partial?'Nie znam pełnego obciążenia.':restricted?missingGear:report.difference<0?overrun(report):statusText({plan,report})}</p>
      {plan.kroki.length>0&&<details className="warmup-card">
        <summary>Szczegóły oceny</summary>
        <div className="warmup-detail">
          {!needsPurpose(plan)&&<p>Odniesienie • {catalog.programy[plan.szablon].nazwa}</p>}
          <p>Ruch • {duration(report.values.M)}. Bieg • {duration(report.values.run)}. Wypady • {report.lunges}. Szybkie próby • {report.values.fast}.</p>
          {report.time.sparring&&<p>Liczniki obejmują ruch przed sparingiem. Liczba wypadów w walce jest nieznana.</p>}
          {[...new Set(report.review)].map(text=><p key={text}>{text}</p>)}
          {[...report.doses].map(([key,d])=>d.n>1&&<p key={key}>{d.name} ×{d.n} • {d.count?d.count+' powtórzeń • ':''}{duration(d.seconds)} ruchu</p>)}
        </div>
      </details>}
    </div>
    {link&&stan!=='pusty'&&(report.urgent||queue.length>0||extras.length>0||notes.length>0)&&<button type="button" className="secondary-button" onClick={focusSuggestions}>{report.urgent?'Sprawdź poprawki':'Zobacz sugestie'}</button>}
  </div>
}

function Summary({preview,accept,cancel}:{preview:ReturnType<typeof previewSuggestions>;accept:()=>void;cancel:()=>void}){
  const form=useLanguage()
  const {plan,added,moved,after,delta,error}=preview
  return <div className="warmup-form warmup-confirm">
    {error?<p role="alert">{error}</p>:<>
      <strong>Po zmianach • {duration(after.time.seconds)} (+{duration(delta)})</strong>
      {after.difference<0&&<p>{overrun(after)}</p>}
      {plan.kroki.map((s,i)=>added.includes(s)||moved.includes(s)?<div className="warmup-thought" key={s.uid}>
        <strong>{i+1}. {displayedStepName(s,form)}</strong>
        <p>{moved.includes(s)?'Przenieś istniejące ćwiczenie':stepDose(s)+' • +'+duration(s.czas_s)+' z głosem'}</p>
      </div>:null)}
    </>}
    <div className="warmup-actions">
      <button type="button" className="secondary-button" onClick={cancel}>Anuluj</button>
      {!error&&<button type="button" className="primary-button" onClick={accept}>Potwierdź</button>}
    </div>
  </div>
}

export function focusSuggestions(){
  const target=document.getElementById('warmup-suggestions')
  target?.focus({preventScroll:true})
  target?.scrollIntoView({block:'start'})
}

function RecommendationList({plan,report,onAdd,optional=false}:Props&{onAdd:Edit;optional?:boolean}){
  const form=useLanguage()
  const tips=optional?report.assessment.extras:report.assessment.queue
  if(!tips.length)return null
  const preview=optional?previewOptional:previewSuggestions
  const ids=tips.flatMap(t=>t.ids.slice(0,1))
  const batch=!report.urgent&&ids.length?preview(plan,ids):null
  const action=batch&&batch.added.length>0&&<div className="warmup-batch">
    <button type="button" className="primary-button" onClick={e=>{if(e.detail<2)onAdd(batch.plan)}}>
      {optional?'Dodaj wszystkie opcjonalne':'Dodaj wszystkie zalecane'}
    </button>
    <p>+{duration(batch.delta)} z instrukcjami • Razem {duration(batch.after.time.seconds)}</p>
    {batch.after.difference<0&&<small>{overrun(batch.after)}</small>}
    {ids.length<tips.length&&<small>Dodamy tylko dostępne ćwiczenia.</small>}
  </div>
  return <section className={'warmup-form '+(optional?'warmup-optional':'warmup-required')}>
    <strong>{optional?'Co jeszcze możesz dodać opcjonalnie?':'Zalecane ćwiczenia'}</strong>
    {batch?.error&&<p>Nie można dodać całego zestawu. {batch.error}</p>}
    {action}
    {tips.map(t=>{
      const id=t.ids[0]
      if(!id)return <p key={t.area}>{t.area==='blade'?missingGear:'Masz już szybką serię. Sprawdź, co obejmuje własne ćwiczenie.'}</p>
      const name=factoryText(catalog.bloki[id].nazwa,form)
      const result=report.urgent?null:preview(plan,[id])
      const prior=result?.added.filter(s=>s.id!==id)??[]
      return <article className="warmup-thought warmup-tip" key={id} aria-label={name}>
        <strong>{name}</strong>
        <small>{movementDose(id)} • +{duration(catalog.bloki[id].czas_s)} z głosem</small>
        <p>{t.reason}</p>
        {result&&prior.length>0&&<small>Wcześniej w planie • {prior.map(s=>displayedStepName(s,form)).join(' • ')}. {prior.some(s=>s.id==='W10')&&'Przy wyproście sprawdzisz chwyt. '}Cały zestaw +{duration(result.delta)}.</small>}
        {result?.error&&<p>{result.error}</p>}
        <button type="button" className="secondary-button" disabled={!result?.added.length} aria-label={'+ Dodaj — '+name} onClick={event=>{
          if(result&&event.detail<2)onAdd(result.plan)
        }}>+ Dodaj</button>
      </article>
    })}
    {action}
  </section>
}

export function Suggestions({plan,report,onAdd,insideDialog=false}:Props&{onAdd:Edit;insideDialog?:boolean}){
  const form=useLanguage()
  const {assessment,urgent,canRepair}=report
  const {braki,notes}=assessment
  const [pending,show]=useState(false)
  const repair=canRepair?previewSuggestions(plan,[]):null
  const confirm=pending&&repair&&<Summary preview={repair} cancel={()=>show(false)} accept={()=>{
    const checked=previewSuggestions(plan,[])
    if(!checked.error&&checked.plan!==plan)onAdd(checked.plan)
    show(false)
  }}/>
  if(insideDialog&&confirm)return <><h3>Zobacz, co dodać</h3>{confirm}</>
  return <section className="warmup-form warmup-tips">
    {!insideDialog&&<h3>Sugestie asystenta</h3>}
    {braki.length?<div><strong>Rozgrzewka jest niekompletna</strong><p>Brakujące elementy</p>{names(braki)}</div>:<strong>{statusText({plan,report})}</strong>}
    {urgent&&<div className="warmup-form">
      <strong>Najpierw sprawdź plan</strong>
      {report.conflicts.map(text=><p key={text}>{text}</p>)}
      {report.exercises.map(t=><p key={t.ids[0]}>{factoryText(catalog.bloki[t.ids[0]].nazwa,form)} — {t.reason}</p>)}
      {repair&&(repair.error?(!report.conflicts.includes(repair.error)&&<p>{repair.error}</p>):
        <button type="button" className="secondary-button" onClick={()=>show(true)}>{repair.added.length?'Zobacz, co dodać (+'+duration(repair.delta)+')':'Zobacz przesunięcie'}</button>)}
    </div>}
    <RecommendationList plan={plan} report={report} onAdd={onAdd}/>
    <RecommendationList plan={plan} report={report} onAdd={onAdd} optional/>
    {notes.map(text=><p key={text}>{text}</p>)}
    {!insideDialog&&confirm&&<Modal title="Zobacz, co dodać" onClose={()=>show(false)}>{confirm}</Modal>}
  </section>
}

export function PlanWarning({plan,onEdit,copy}:{plan:Plan;onEdit:Edit;copy:WarmupCopy}){
  const [open,setOpen]=useState(false)
  const [pending,setPending]=useState<Change>()
  const [error,setError]=useState('')
  const report=inspectPlan(plan)
  if(!report.warning)return null
  const reason=report.urgent||report.findings.some(f=>f.level>=3)?firstIssue(report):statusText({plan,report}).replace('\n',' ')
  return <>
    {pending&&<Consent requests={[{plan,change:pending}]} copy={copy} cancel={message=>{pending.cancel();setPending(undefined);setError(message??'');setOpen(true)}} accept={()=>{
      const result=pending.commit(plan)
      setPending(undefined)
      if(result.applied)onEdit(result.plan)
    }}/>}
    <button className="icon-button warmup-warning" type="button" aria-label={'Sugestie do planu „'+plan.nazwa+'”. '+reason} onClick={()=>setOpen(true)}><TriangleAlert size={20} aria-hidden="true"/></button>
    {open&&<Modal title="Sugestie asystenta" onClose={()=>setOpen(false)}>
      <div className="warmup-form"><strong>{plan.nazwa}</strong>
        <p>{clock(report.time.seconds)}</p>{error&&<p role="alert">{error}</p>}
        {report.invalid?<p>{reason}</p>:<Suggestions plan={plan} report={report} insideDialog onAdd={p=>{
          const change=simulateChange(plan,p,report.urgent?'repair':'suggest')
          if(change.error){setError(change.error);return}
          setOpen(false);setError('')
          if(change.pending)setPending(change)
          else onEdit(change.commit(plan).plan)
        }}/>}
        {!report.invalid&&<button type="button" className="secondary-button" onClick={()=>{setOpen(false);onEdit(plan)}}>Edytuj plan</button>}
      </div>
    </Modal>}
  </>
}
