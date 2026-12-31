import { useEffect, useRef, useState } from 'react'
import { Modal } from '../components/controls'
import { readWarmup } from '../data/db'
import { catalog, type Plan, type WarmupCopy } from './warmup-plan'
import { differences, mmss, type Change } from './warmup-operation'

type Request={plan:Plan;change:Change}
export function Consent({requests,copy,cancel,accept}:{requests:Request[];copy:WarmupCopy;cancel:(message?:string)=>void;accept:()=>void}){
  const [,refresh]=useState(0)
  const active=useRef(true),last=useRef(performance.now()),working=useRef(false)
  const request=requests.find(x=>x.change.pending)??requests[0]
  const {plan,change}=request,question=change.pending
  const {after,candidate}=change
  const dismiss=useRef(cancel)
  useEffect(()=>{dismiss.current=cancel},[cancel])
  useEffect(()=>{
    active.current=true
    const mark=crypto.getRandomValues(new Uint32Array(2)).join('-')
    let mounted=true
    queueMicrotask(()=>{if(mounted)history.pushState({...history.state,warmupConsent:mark},'')})
    const back=()=>{active.current=false;dismiss.current()}
    const held=(e:KeyboardEvent)=>{if(e.repeat&&['Enter',' '].includes(e.key))e.preventDefault()}
    window.addEventListener('popstate',back)
    window.addEventListener('keydown',held,true)
    return ()=>{
      mounted=false
      active.current=false
      window.removeEventListener('popstate',back)
      window.removeEventListener('keydown',held,true)
      if(history.state?.warmupConsent===mark)history.back()
    }
  },[])
  useEffect(()=>{
    document.querySelector<HTMLButtonElement>('.warmup-consent .secondary-button')?.focus()
  },[question?.id])
  if(!question)return null
  const consent=async(detail:number,time:number)=>{
    if(detail>1||working.current||!active.current||time-last.current<300)return
    working.current=true
    last.current=time
    try{
      const latest=await readWarmup()
      if(!active.current)return
      if(JSON.stringify(latest)!==JSON.stringify(copy)){cancel('Plan się zmienił w innej karcie. Otwórz go ponownie.');return}
      if(!change.approve(question.id,String(time),plan)){cancel('Plan się zmienił. Sprawdź sumę.');return}
      if(requests.some(r=>r.change.pending))refresh(i=>i+1)
      else accept()
    }catch{cancel('Nie udało się potwierdzić aktualności planu. Spróbuj ponownie.')}
    finally{working.current=false}
  }
  return <Modal title={question.title} onClose={()=>cancel()}>
    <div className="warmup-form warmup-consent" key={question.id}>
      <div role="status">{requests.length>1&&<strong>{plan.nazwa}</strong>}<p>{question.detail}</p></div>
      {question.rule==='D05'&&after.findings.some(f=>f.level>=3)&&<p>{after.findings.find(f=>f.level>=3)?.text}</p>}
      <details className="warmup-card"><summary>Szczegóły zmiany</summary>
        <div className="warmup-detail">
          <p>{catalog.programy[candidate.szablon].nazwa} • Ruch {mmss(after.values.M)} • Wypady {after.lunges} • Szybkie próby {after.values.fast}</p>
          {[...new Set(after.findings.filter(f=>f.level>=3).map(f=>f.text))].map(t=><p key={t}>{t}</p>)}
          {differences(plan,candidate).map(t=><p key={t}>{t}</p>)}
        </div>
      </details>
      <div className="warmup-actions">
        <button type="button" className="secondary-button" onClick={()=>cancel()}>Anuluj</button>
        <button type="button" className="primary-button" onClick={e=>void consent(e.detail,e.timeStamp)}>{question.rule==='D05'?'Dodaj ponownie':'Potwierdź'}</button>
      </div>
    </div>
  </Modal>
}
