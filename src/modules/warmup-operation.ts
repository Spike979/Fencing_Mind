import { planTechnique, policy, type Context } from './warmup-load.ts'
import { customStep, inspectPlan, planConditions, savePlan, sourceId, stepName, syncWeaponPreparation, userId, validateWarmup, type Exercise, type Plan, type WarmupCopy } from './warmup-plan.ts'

export type Operation='edit'|'replace'|'suggest'|'repair'|'fit'|'undo'|'start'|'resume'|'repeat'|'copy'|'group'|'open'|'save'
export type Report=ReturnType<typeof inspectPlan>
export type Question={id:string;rule:string;title:string;detail:string}
export const mmss=(s:number)=>Math.floor(s/60)+':'+String(Math.round(s%60)).padStart(2,'0')
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
function increases(before:Report,after:Report,level:number){
  return after.findings.some(f=>f.level>=level&&f.level<5&&!before.findings.some(b=>b.id===f.id&&b.metric===f.metric&&b.level>=f.level&&b.value>=f.value))
}
function violation(p:Plan,q:Plan,kind:Operation){
  if(['undo','copy','open','start','resume','repeat','save'].includes(kind))return false
  const kept=new Map(q.kroki.map(s=>[s.uid,s]))
  const order=p.kroki.filter(s=>kept.has(s.uid))
  const previous=new Set(order.map(s=>s.uid))
  const next=q.kroki.filter(s=>previous.has(s.uid))
  return p.kroki.some(s=>{
    const t=kept.get(s.uid)
    if(!s.blokada)return false
    if(kind==='edit'&&t&&!t.blokada)return !same({...s,blokada:false},t)
    return !same(s,t)||order.indexOf(s)!==next.findIndex(x=>x.uid===s.uid)
  })
}
function repeats(p:Plan,q:Plan,before:Report,after:Report){
  const questions:Question[]=[]
  const old=new Map(p.kroki.map(s=>[s.uid,s]))
  for(const [key,d] of after.doses){
    const occurrences=q.kroki.filter(s=>after.keys.get(s.uid)===key)
    const retained=occurrences.reduce((n,s)=>{
      const previous=old.get(s.uid)
      const sameSource=previous?.id===s.id&&!!s.migawka&&!s.migawka.bazowy_id&&!previous.migawka?.bazowy_id
      return n+(previous&&(before.keys.get(s.uid)===key||sameSource)?Math.min(s.serie,previous.serie):0)
    },0)
    const previous=before.doses.get(key)
    const amount=d.parts.length===2&&['M01','M02','M03','M04','SHORT','A05'].includes(key)?
      (d.parts[0]===d.parts[1]?'Po '+d.parts[0]+(['M04','A05'].includes(key)?' na stronę':' na nogę'):d.parts.join(' + '))+', razem '+d.count+'. ':
      d.count?d.count+(key==='P3'?' półprzysiadów. ':' powtórzeń. '):''
    const movement=key==='T2'?'Bieg ':'Ruch '
    const addition=previous&&previous.seconds<d.seconds?mmss(previous.seconds)+' + '+mmss(d.seconds-previous.seconds)+' = ':''
    const detail=amount+movement+addition+mmss(d.seconds)+'. Plan '+mmss(after.time.seconds)+'.'
    const sameOwn=key.startsWith('user:')&&new Set(occurrences.map(s=>s.id)).size>1
    for(let i=Math.max(1,retained);i<d.n;i++)questions.push({rule:'D05',id:userId(),
      title:sameOwn?'To kolejna seria tego samego ruchu?':d.name+' już jest w planie. Dodać ponownie?',
      detail:'Wykonanie '+(i+1)+' z '+d.n+'. '+detail})
  }
  return questions
}
const stale='Plan się zmienił. Sprawdź sumę.'
// The approval cursor and operation receipt are transient. No consent is
// serialized with the exercise or accepted from a backup.
export function simulateChange(p:Plan,q:Plan,kind:Operation='edit',context:Context={}){
  const token=JSON.stringify([policy,p,q,context]),id=userId()
  const before=inspectPlan(p,planConditions(p),context),after=inspectPlan(q,planConditions(q),context)
  const automatic=['suggest','fit','repair'].includes(kind),execution=['start','resume','repeat'].includes(kind)
  const delta=after.time.seconds-before.time.seconds
  const changed=!same(p.kroki,q.kroki)||!same(planConditions(p),planConditions(q))||p.sparing!==q.sparing||p.szablon!==q.szablon||p.tylko_wybrane!==q.tylko_wybrane
  const autoReview=automatic&&(increases(before,after,3)||after.difference<0||after.partial||context.tired)
  const actions:string[]=[]
  let error='',scope=''
  if(after.flags.E12){scope='5S';error=after.blocking[0]}
  else if(kind!=='copy'&&(p.rewizja!==q.rewizja||p.id!==q.id)){scope='5A';error=stale;actions.push('D04')}
  else if(violation(p,q,kind)){scope='5A';error='Ten fragment jest zablokowany. Najpierw go odblokuj.';actions.push('D07')}
  else if(kind!=='open'&&(after.invalid||after.flags.D01&&(execution||['group','copy','save'].includes(kind)))){scope='5N';error=after.saveErrors[0]}
  else if((execution||automatic)&&after.blocking.length){scope='5S';error=after.blocking[0]}
  else if(automatic&&(after.uncertain||context.tired)&&after.values.M>before.values.M){
    scope='5A';error='Sprawdź obciążenie i dodaj ćwiczenia ręcznie.';actions.push('A02')
  }
  const questions=error||['open','undo','copy','start','resume','save'].includes(kind)?[]:repeats(p,q,before,after)
  if(questions.length)actions.push('D05')
  if(autoReview)actions.push('A02')
  const replace=['fit','repair','replace','group'].includes(kind)
  if(replace)actions.push('A03')
  const review=execution?after.findings.some(f=>f.level===4):changed&&increases(before,after,4)
  if(!error&&!['open','copy','undo','save'].includes(kind)&&(autoReview||replace||review)){
    const reason=after.findings.find(f=>f.level>=3&&f.level<5)
    const detail=[reason?.text,after.difference<0?'Przekroczysz wybrany czas o '+(-after.difference)+' s.':'',
      'Plan '+mmss(before.time.seconds)+' → '+mmss(after.time.seconds)+'. Ruch '+mmss(after.values.M)+'.',
      'Wypady • '+after.lunges+'. Szybkie próby • '+after.values.fast+'.'].filter(Boolean).join(' ')
    questions.push({id:userId(),rule:autoReview?'A02':replace?'A03':reason?.id??'A05',title:'Sprawdź zmiany w planie',detail})
  }
  if(kind==='suggest'&&!error&&!questions.length)actions.push('A04')
  if(kind==='open')actions.push('A06')
  if(execution)actions.push('A05')
  let cursor=0,cancelled=false,receipt:Plan|undefined
  const gestures=new Set<string>()
  const valid=(current:Plan,now:Context)=>!cancelled&&!error&&token===JSON.stringify([policy,current,q,now])
  return {id,before,after,delta,questions:Object.freeze(questions),actions,error,scope,candidate:q,original:p,kind,
    get pending(){return questions[cursor] as Question|undefined},
    cancel(){cancelled=true},
    approve(question:string,gesture:string,current:Plan,now=context){
      if(!valid(current,now)){cancelled=true;return false}
      if(!gesture||gestures.has(gesture)||questions[cursor]?.id!==question)return false
      gestures.add(gesture);cursor++;return true
    },
    commit(current:Plan,now=context){
      if(receipt)return {plan:structuredClone(receipt),applied:false,rule:'D06'}
      if(!valid(current,now)){cancelled=true;return {plan:current,applied:false,rule:error?scope:'D04'}}
      if(cursor!==questions.length)return {plan:current,applied:false,rule:questions[cursor]?.rule}
      receipt=structuredClone(q)
      return {plan:structuredClone(receipt),applied:true,rule:actions.at(-1)??'A06'}
    }}
}
export type Change=ReturnType<typeof simulateChange>

// The player supplies actual completed occurrences and the still scheduled
// suffix. Skipped steps and spoken instructions never enter the dose ledger.
export function admission(plan:Plan,context:Context={},session?:{done:Plan['kroki'];remaining:Plan['kroki'];repeat?:Plan['kroki'][number];instruction?:boolean}){
  if(!session)return simulateChange(plan,plan,'start',context)
  const p={...plan,kroki:[...session.done,...session.remaining]}
  const again=session.instruction?undefined:session.repeat
  const q=again?{...p,kroki:[...session.done,{...again,uid:userId(),serie:1},...session.remaining]}:p
  return simulateChange(p,q,again?'repeat':'resume',context)
}

export function previewGroup(copy:WarmupCopy,e:Exercise){
  const changes=copy.plany.filter(p=>p.kroki.some(s=>s.id===e.id)).map(p=>{
    const kroki=p.kroki.map(s=>s.id===e.id?{...s,...customStep(e),uid:s.uid,serie:s.serie,przerwa_po_s:s.przerwa_po_s,blokada:s.blokada}:s)
    return simulateChange(p,syncWeaponPreparation({...p,kroki}),'group')
  })
  const failed=changes.find(x=>x.error)
  const snapshot=JSON.stringify(copy)
  return {changes,error:failed?failed.candidate.nazwa+' • '+failed.error:'',
    apply(current:WarmupCopy){
      if(JSON.stringify(current)!==snapshot||failed||changes.some(c=>c.pending))throw Error(stale)
      let next={...copy,ćwiczenia:copy.ćwiczenia.map(x=>x.id===e.id?e:x)}
      for(const c of changes){
        const original=copy.plany.find(p=>p.id===c.candidate.id)!
        const result=c.commit(original)
        if(result.rule==='D04')throw Error(stale)
        next=savePlan(next,result.plan)
      }
      return validateWarmup(next,current)
    }}
}
export function presentCount(report:Report,s:Plan['kroki'][number]){
  return report.doses.get(planTechnique(s,report.identity))?.n??0
}
export function differences(before:Plan,after:Plan){
  return after.kroki.flatMap((s,i)=>{
    const old=before.kroki.find(k=>k.uid===s.uid)
    if(old&&same(old,s)&&before.kroki.indexOf(old)===i)return []
    return [(i+1)+'. '+stepName(s)+' • '+(old&&sourceId(old)!==sourceId(s)?stepName(old)+' → ':'')+s.serie+' × '+mmss(s.czas_s)]
  })
}
