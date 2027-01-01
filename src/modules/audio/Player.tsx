import { useEffect, useReducer, useRef, useMemo, useState } from 'react'
import { ErrorText, Modal, SelectField, Toggle } from '../../components/controls'
import { SessionTimer } from '../../components/VisualSystem'
import { formatClock } from '../../components/format-clock'
import { readSetting, readWarmup } from '../../data/db'
import { useLanguage } from '../../use-language'
import { guardTrainingRoute } from '../training-navigation'
import { useWakeLock } from '../use-wake-lock'
import { Consent } from '../WarmupConsent'
import { isPhysical } from '../warmup-load'
import { activeSteps, weaponNeeded, sourceId, catalog, withPlanConditions, displayedStepName, type WarmupCopy } from '../warmup-plan'
import { soloTasks } from './ending'
import { admission, type Change } from '../warmup-operation'
import { check, script } from './script'
import { errorMessage } from './prepare'
import { readSound, saveSound } from './preferences'
import type { Levels } from './mixer'
import { reviewScript } from './review'
import { restorePause } from './recovery'
import { lastRun, recover, Session } from './session'
import { motionTime, plannedMotion, assess, checkBudget, compile, editRun, estimate, phaseAt, personalized, physicalDose, seconds, total, training, type Training } from './training'

function Sound({value,mental,change}:{value:Levels;mental:boolean;change:(v:Levels)=>void}){
  return <>
    <Toggle label="Muzyka" checked={value.enabled} onChange={enabled=>change({...value,enabled})}/>
    {value.enabled&&<SelectField label="Utwór" value={value.bed} onChange={id=>change({...value,bed:id as Levels['bed']})}>
      {mental?<><option value="bed1">Harmonia</option><option value="bed3">Przypływ</option></>
        :<><option value="bed0">Impuls</option><option value="bed2">Puls</option></>}
    </SelectField>}
    {(['voice','music'] as const).filter(k=>k==='voice'||value.enabled).map(k=><label key={k} className="field-label">
      {k==='voice'?'Lektor':'Muzyka'} • {Math.round(value[k]*100)}%
      <input type="range" min={0} max={100} value={Math.round(value[k]*100)}
        onChange={e=>change({...value,[k]:e.target.valueAsNumber/100})}/>
    </label>)}
    {!value.voice&&<p role="status">Lektor i sygnały są wyciszone.</p>}
    <button className="secondary-button" onClick={()=>change({...value,voice:.7,music:.4})}>Przywróć domyślną głośność</button>
  </>
}

function Outline({t}:{t:Training}){
  if(t.review)return <details className="warmup-card"><summary>Zadania i myśli</summary>
    {reviewScript(t.review).map(b=><details key={b.id} className="warmup-card"><summary>{b.name}</summary>
      <div className="warmup-detail">{b.events.map((e,i)=><p key={i}>{e.text??(e.trial?'Tablica '+e.trial:'Pauza • '+e.seconds+' s')}</p>)}</div>
    </details>)}</details>
  try{
    const blocks=script(t.request).blocks
    return <details className="warmup-card"><summary>Przebieg rozgrzewki</summary>
      {blocks.map(b=><details key={b.uid+b.series} className="warmup-card"><summary>{b.name}</summary>
        <div className="warmup-detail">{b.lines.map((l,i)=>l.text&&<p key={i}>{l.text}</p>)}</div>
      </details>)}</details>
  }catch{return null}
}

function Board({session:s}:{session:Session}){
  const frame=s.board.frame()
  return <div className="schulte-session warmup-board">
    <p>Tablica {frame.boardNumber} z 3 • Znajdź <strong>{frame.expected}</strong></p>
    <div className="schulte-grid" aria-label="Tablica 5 na 5" role="group">
      {frame.cells.map(n=><button type="button" className="schulte-cell" key={n}
        data-found={n<frame.expected||undefined} onClick={e=>s.press(n,e.timeStamp)}>{n}</button>)}
    </div>
    <small>Wybieraj kolejno od 1 do 25. Bez limitu czasu.</small>
  </div>
}

function Progress({session:s}:{session:Session}){
  const t=s.training,track=s.track,pos=s.position
  const p=phaseAt(track,pos,!!t.review)
  const before=s.transfer??s.ready!.tracks.slice(0,s.segment).reduce((n,x)=>n+x.end,0)
  const duration=s.transfer===undefined?total(s.ready!,t):before+track.end
  const timer=(n:number)=>formatClock(seconds(n))
  return <>
    {s.state==='board'?<Board session={s}/>:<div className="warmup-now">
      <strong className="warmup-time">{s.state==='paused'?'Pauza • ':''}{s.boardOpen?'Tablica Schultego':p.label}</strong>
      <h3>{s.transfer!==undefined?'Przejście do sparingu':p.chapter?.name??(p.ending?'Zakończenie':'Odliczanie')}</h3>
      {!s.boardOpen&&<SessionTimer placement="round" label="Pozostało w tej części">{timer(p.left)}</SessionTimer>}
      {p.cue?.text&&<p>{p.cue.text}</p>}
      {!p.cue&&p.next&&<small>Dalej • {p.next.name}</small>}
    </div>}
    <div>
      <progress aria-label="Postęp nagrania" max={duration} value={before+pos}/>
      <p>Audio • {timer(before+pos)} / {timer(duration)}</p>
      {!t.review&&<small>Do końca ćwiczeń • {timer(Math.max(0,track.zero-pos))}</small>}
    </div>
  </>
}

const sparringNames:Record<string,string>={B01:'Sparing od 0:0 do 5',B06:'Decydujące trafienie od 4:4',B09:'Decydujące trafienie od 14:14'}
function Summary({session:s}:{session:Session}){
  return <>
    <h3 role="status">{s.state==='complete'?'Trening zakończony':s.state==='handoff'?'Koniec części indywidualnej':
      s.state==='error'?'Błąd odtwarzania':'Przerwano sesję'}</h3>
    {s.state==='handoff'&&<>
      <p>Zdejmij słuchawki i przygotuj się do walki w pełnym wyposażeniu. Wybierzcie sparing.</p>
      <ul>{Object.entries(catalog.sparing).map(([id,v])=><li key={id}>{sparringNames[id]??v.nazwa}</li>)}
        <li>Sparing od 3:4 do 5</li><li>Sparing od 4:3 do 5</li></ul>
    </>}
    {s.state==='stopped'&&!s.training.review&&<p>Jeśli odczuwasz ból lub tracisz kontrolę nad ruchem, powiedz o tym trenerowi.</p>}
  </>
}

type Props={id:string;copy:WarmupCopy;onClose:()=>void}
export function Player(props:Props){
  const form=useLanguage()
  const [selection]=useState(()=>{
    try{return {training:training(props.id,props.copy,form)}}catch{return {error:'Sprawdź zapisany plan w kreatorze.'}}
  })
  if(!selection.training)return <Modal title="Sprawdź plan" onClose={props.onClose}><ErrorText>{selection.error}</ErrorText></Modal>
  return <Controller initial={selection.training} onClose={props.onClose}/>
}

function pausedSteps(s:Session){
  if(s.state!=='paused'||s.training.review)return []
  const {finished}=s.editHistory()
  return s.training.request.plan.kroki.filter(step=>isPhysical(step)&&finished.includes(step.uid))
}

function Controller({initial,onClose}:{initial:Training;onClose:()=>void}){
  const [,refresh]=useReducer(n=>n+1,0)
  const mental=!!initial.review
  const [s]=useState(()=>new Session(initial,readSound(mental),refresh))
  const [resume,setResume]=useState<ReturnType<typeof recover>>()
  const [audioEdit,setAudioEdit]=useState<Levels>()
  const [choice,setChoice]=useState<number>()
  const [picking,setPicking]=useState(false)
  const [confirm,setConfirm]=useState(false)
  const [question,setQuestion]=useState<{change:Change;accept:()=>void}>()
  const [job,setJob]=useState('')
  const pending=useRef<AbortController|null>(null)
  const element=useRef<HTMLAudioElement>(null)
  const guard=useRef<ReturnType<typeof guardTrainingRoute>|undefined>(undefined)
  const t=s.training,plan=t.request.plan
  useWakeLock(s.state==='board')

  function cancel(){
    pending.current?.abort()
    pending.current=null
    setJob('')
  }
  function stop(){
    cancel()
    s.finish()
    setQuestion(undefined)
    setConfirm(false)
    setAudioEdit(undefined)
    guard.current?.finish()
  }
  function close(){
    if(!s.active){cancel();s.release();onClose();return}
    if(pending.current)cancel()
    if(s.listening)s.instruction()
    s.pause()
    setConfirm(true)
  }
  function save(sound:Levels){
    try{saveSound(mental,sound)}catch{s.warning='Nie udało się zapamiętać ustawień dźwięku.'}
  }
  function watch(){
    if(guard.current)return
    const navigation=guard.current=guardTrainingRoute(s.id)
    navigation.subscribe(()=>{navigation.cancel();s.pause();setConfirm(true)})
  }

  useEffect(()=>{
    s.audio=element.current!
    const sync=()=>{
      if(s.state==='board'&&document.hidden)s.pause()
      else s.tick()
    }
    const hide=()=>{cancel();s.pause();s.release()}
    const device=()=>{if(s.state==='playing'){s.pause();s.message='Sprawdź słuchawki przed wznowieniem.';refresh()}}
    document.addEventListener('visibilitychange',sync)
    window.addEventListener('pageshow',sync)
    window.addEventListener('pagehide',hide)
    navigator.mediaDevices?.addEventListener('devicechange',device)
    const timer=setInterval(()=>s.tick(),150)
    return ()=>{
      clearInterval(timer)
      document.removeEventListener('visibilitychange',sync)
      window.removeEventListener('pageshow',sync)
      window.removeEventListener('pagehide',hide)
      navigator.mediaDevices?.removeEventListener('devicechange',device)
      pending.current?.abort()
      pending.current=null
      s.detach()
      s.release()
      guard.current?.finish()
    }
  },[s])
  useEffect(()=>{if(s.terminal)guard.current?.finish()},[s.terminal])

  async function run(label:string,task:(signal:AbortSignal,progress:(m:string)=>void)=>Promise<void>){
    if(pending.current)return
    const controller=pending.current=new AbortController()
    const signal=controller.signal
    s.message=''
    setJob(label)
    try{
      await task(signal,m=>{if(!signal.aborted)setJob(m)})
    }catch(error){
      if(!signal.aborted){s.message=errorMessage(error);refresh()}
    }finally{
      if(pending.current===controller){pending.current=null;setJob('')}
    }
  }

  function build(cached=false,checkpoint?:NonNullable<typeof resume>){
    void run(cached?'Sprawdzam zapisany trening…':'Sprawdzam plan…',async(signal,progress)=>{
      if(cached&&!mental){
        await restorePause(lastRun,signal)
        signal.throwIfAborted()
        setResume(recover(initial))
      }
      const chosen=checkpoint?{...initial,request:{...initial.request,plan:checkpoint.plan}}:s.training
      const sound=checkpoint?.sound??s.sound
      const set=await compile(chosen,sound,signal,progress,cached)
      signal.throwIfAborted()
      if(!set)return
      if(checkpoint){
        await s.claim(signal)
        signal.throwIfAborted()
        const latest=recover(initial)
        if(!latest||latest.id!==checkpoint.id||latest.pausedAt!==checkpoint.pausedAt){s.release();throw Error('Sesja już się zmieniła. Otwórz plan ponownie.')}
        if(set.tracks[0].end!==checkpoint.duration){s.release();throw Error('Nagranie się zmieniło. Rozpocznij nową sesję.')}
        s.training=chosen
        s.sound=sound
        setChoice(undefined)
        s.restore(checkpoint,set)
        watch()
        setResume(undefined)
      }else {
        s.ready=set
        s.state='ready'
      }
      refresh()
    })
  }
  const startup=useRef(build)
  useEffect(()=>{startup.current(true)},[])

  async function current(signal:AbortSignal){
    const [copy,language]=await Promise.all([readWarmup(),readSetting('language')])
    signal.throwIfAborted()
    if(JSON.stringify(copy)!==JSON.stringify(initial.request.copy)||language?.form!==initial.request.form)
      throw Error('Plan lub profil się zmienił. Otwórz Asystenta ponownie.')
  }
  function approve(change:Change,apply:()=>void){
    const accept=()=>{
      setQuestion(undefined)
      if(!change.commit(change.original).applied){s.message='Sprawdź warunki ponownie.';refresh();return}
      apply()
    }
    if(change.pending)setQuestion({change,accept})
    else accept()
  }
  function selectionGate(index:number,now:ReturnType<typeof assess>){
    const selected=s.track.chapters[index]
    const {done,incomplete}=s.editHistory()
    const steps=activeSteps(now.plan)
    const from=steps.findIndex(step=>step.uid===selected.uid)
    let remaining=steps.slice(from)
    if(from<0){
      const tasks=soloTasks(plan.szablon==='short_weapon',t.request.profile?t.request.form:undefined)
      const task=tasks.findIndex(step=>step.id===selected.id)
      if(!t.request.autoSolo||task<0)throw Error('Sprawdź plan i wybierz ćwiczenie ponownie.')
      remaining=tasks.slice(task)
    }
    remaining[0]={...remaining[0],serie:remaining[0].serie-selected.series+1}
    const gate=admission(now.plan,{...now.context,incomplete},{done,remaining})
    if(gate.error||gate.scope)throw Error(gate.error||'Sprawdź przygotowanie przed ćwiczeniem.')
    check({...t.request,...now,context:{...now.context,incomplete},autoSolo:from>=0&&t.request.autoSolo,plan:gate.candidate})
    return gate
  }
  function start(){
    if(!s.ready||s.listening||confirm||question||picking||s.state==='starting')return
    void run('Sprawdzam warunki…',async signal=>{
      await current(signal)
      const now=assess(plan,s.env,s.pauseMs)
      let gate=check({...t.request,...now})
      if(choice!==undefined&&s.track.chapters[choice].start!==s.position){
        const at=s.track.chapters[choice].start
        checkBudget(t,s.ready!,s.extraSamples+Math.max(0,s.position-at))
        gate=selectionGate(choice,now)
      }
      if(s.reviewConditions&&!s.env.tired&&!s.env.cold)throw Error('Sprawdź samopoczucie po przerwie i potwierdź gotowość.')
      checkBudget(t,s.ready!,s.extraSamples)
      await s.claim(signal)
      signal.throwIfAborted()
      approve(gate,()=>{
        try{checkBudget(t,s.ready!,s.extraSamples)}catch(e){s.message=errorMessage(e);refresh();return}
        watch()
        setResume(undefined)
        if(choice!==undefined){
          s.selectStart(s.track.chapters[choice].start)
          setChoice(undefined)
        }
        s.play()
      })
    })
  }
  function remix(){
    if(!audioEdit||s.listening)return
    void run('Przygotowuję dźwięk…',async(signal,progress)=>{
      await current(signal)
      const set=await compile(t,audioEdit,signal,progress)
      signal.throwIfAborted()
      if(!set||s.position>=set.tracks[s.segment].end&&!s.boardOpen)throw Error('Dokończ wyciszenie z obecnymi ustawieniami.')
      if(set.tracks.length!==s.ready!.tracks.length||set.tracks.some((track,i)=>track.zero!==s.ready!.tracks[i].zero||JSON.stringify(track.cues)!==JSON.stringify(s.ready!.tracks[i].cues)))throw Error('Czas ścieżki uległ zmianie. Zachowano poprzednią wersję.')
      checkBudget(t,set,s.extraSamples)
      s.replace(t,set,audioEdit)
      save(audioEdit)
      setAudioEdit(undefined)
    })
  }
  function edit(uid?:string){
    void run('Sprawdzam obciążenie…',async signal=>{
      await current(signal)
      const op=editRun(t,s.track,s.position,s.env,uid,s.editHistory())
      const apply=()=>void run('Aktualizuję trening…',async(signal,progress)=>{
        await current(signal)
        const set=await compile(op.next,s.sound,signal,progress)
        signal.throwIfAborted()
        if(!set)return
        const prefix=(track:typeof s.track)=>track.chapters.filter(c=>c.end<=op.offset)
        if(JSON.stringify(prefix(s.track))!==JSON.stringify(prefix(set.tracks[0])))throw Error('Zmiana naruszyłaby wykonane kroki.')
        const elapsed=s.position-op.offset
        checkBudget(op.next,set,s.extraSamples+elapsed)
        if(s.anchor||s.ranges.length){
          s.ranges=s.remapRanges(set.tracks[0],op.offset)
          s.anchor=op.offset
        }
        s.extra+=elapsed
        if(op.skipped)s.skipped.push(op.skipped)
        setChoice(undefined)
        s.replace(op.next,set,s.sound,op.offset)
        s.message='Plan zmieniony. Sprawdź następne ćwiczenie.'
      })
      if(op.change.pending)approve(op.change,apply)
      else {pending.current=null;setJob('');approve(op.change,apply)}
    })
  }
  const steps=activeSteps(plan)
  const weapon=!mental&&steps.some(step=>weaponNeeded(plan,step))
  const support=!mental&&steps.some(step=>['M02','M03'].includes(sourceId(step))||catalog.indeks[sourceId(step)]?.warunek==='ściana do podparcia'||step.migawka?.wymagania.includes('ściana do podparcia'))
  const equipment=!mental&&<section className="warmup-card">
    <h3>Co będzie potrzebne?</h3>
    <ul>
      {weapon&&<li>Szpada.</li>}
      {support&&<li>Ściana, barierka lub pomoc trenera, partnera albo partnerki do podtrzymania równowagi.</li>}
      {(t.request.autoSolo||plan.sparing)&&<li>Partner lub partnerka do sparingu{t.request.autoSolo?' (opcjonalnie)':''}.</li>}
      {!weapon&&!support&&!plan.sparing&&!t.request.autoSolo&&<li>Wolne miejsce do ćwiczeń.</li>}
    </ul>
  </section>
  const conditions=!mental&&!s.listening&&<details className="warmup-card"><summary>Zmień warunki po przerwie</summary>
    <div className="warmup-detail">{([
      ['space','Mam miejsce do ćwiczeń'],['szpada','Mam szpadę'],['ściana','Mam ścianę do podparcia'],
      ['partnerka','Mogę sparować'],['tired','Czuję zmęczenie'],['cold','Zaczynam bez rozgrzania'],
    ] as const).map(([key,label])=><Toggle key={key} label={label} checked={s.env[key]} onChange={v=>{
      s.env[key]=v
      s.message=''
      if(!s.started){
        cancel()
        s.training={...initial,request:{...initial.request,plan:withPlanConditions(initial.request.plan,s.env)}}
        s.ready=undefined
        s.state='setup'
        build(true)
      }
      s.conditionsChanged()
    }}/>)}</div>
  </details>
  const track=!mental&&s.ready?s.ready.tracks[0]:undefined
  const offset=track&&choice!==undefined?track.chapters[choice].start:s.position
  const unknown=!!initial.request.copy.plany.some(p=>p.id===t.id)||t.id==='mind'&&personalized(t.request.copy)
  const checking=job==='Sprawdzam zapisany trening…'
  const length=s.ready?seconds(total(s.ready,t)):!unknown?estimate(plan.szablon,t.request.form,s.sound):undefined
  const planned=useMemo(()=>plannedMotion(t),[t])
  const movement=track?motionTime(track.windows,offset):planned
  const times=movement!==undefined&&s.transfer===undefined&&<div className="warmup-times">
    <div>{offset?'Pozostały czas':'Całkowity czas'}<strong>{s.ready?formatClock(seconds(total(s.ready,t)-offset)):length?'≈ '+formatClock(length):'Po przygotowaniu audio'}</strong></div>
    <div>Czas w ruchu<strong>{formatClock(seconds(movement))}</strong></div>
  </div>
  const currentChapter=s.ready&&phaseAt(s.track,s.position,mental).chapter
  const completed=pausedSteps(s)
  const isMind=plan.szablon==='mind'
  const paused=s.state==='paused'
  return <Modal title={t.title} onClose={close}>
    <div className="warmup-form warmup-player" data-preserve-on-update="" data-state={s.state} aria-busy={!!job}>
      <audio ref={element} preload="auto"/>
      {s.terminal?<><Summary session={s}/><button className="primary-button" onClick={onClose}>Wróć do planów</button></>:<>
        {s.active?<div className="warmup-actions warmup-transport">
          {s.state==='playing'||s.state==='board'?<button className="primary-button" onClick={()=>s.pause()}>Pauza</button>:
            paused&&!job&&!audioEdit&&!s.listening&&<button className="primary-button" onClick={start}>Wznów</button>}
          <button className="danger-button" onClick={stop}>Stop</button>
          {s.state!=='starting'&&!s.inFade&&!s.listening&&!job&&!audioEdit&&<button className="secondary-button" onClick={()=>{s.pause();setAudioEdit(s.sound)}}>Dźwięk</button>}
        </div>:<>
          {resume&&<button className="secondary-button" disabled={!!job} onClick={()=>build(false,resume)}>Wróć do pauzy • {formatClock(seconds(resume.position))}</button>}
          {times??<p><strong>{s.ready?'Łącznie':length?'Około':'Czas po przygotowaniu'} {length&&formatClock(length)}</strong>{isMind?' + czas trzech tablic 5×5':''}</p>}
          {t.request.autoSolo&&<p>Po zapowiedzi możesz przejść do sparingu. Bez wyboru ćwiczysz dalej ze szpadą.</p>}
          {!mental&&<small>Przy bólu lub utracie kontroli naciśnij Stop.</small>}
        </>}
        {track&&(!s.active||paused)&&!question&&!job&&!audioEdit&&!s.listening&&s.transfer===undefined&&<>
          {paused&&times}
          <button className="secondary-button" onClick={()=>setPicking(true)}>Wybierz ćwiczenie</button>
          {choice!==undefined&&<p>Od pozycji {choice+1} • {track.chapters[choice].name}. Sprawdź przygotowanie, sprzęt i miejsce. <button className="secondary-button" onClick={()=>setChoice(undefined)}>Anuluj wybór</button></p>}
          {picking&&<Modal title="Wybierz ćwiczenie" onClose={()=>setPicking(false)}>
            {track.chapters.map((c,i)=>c.id!=='offer'&&<button key={i} className="secondary-button" onClick={()=>{setChoice(i);setPicking(false);s.message=''}}>
              {i+1}. {c.name} • {formatClock(seconds(c.end-c.start))}
              {s.started&&c.start<=s.position&&s.position<c.end?' • Teraz':''}
            </button>)}
            <button className="secondary-button" onClick={()=>setPicking(false)}>Anuluj</button>
          </Modal>}
        </>}
        {job&&!checking?<><strong role="status">{job}</strong><button className="secondary-button" onClick={cancel}>Anuluj</button></>:
          audioEdit?<><p>Trening jest wstrzymany. Po zmianie dźwięku wrócisz do tego samego miejsca.</p>
            <Sound mental={mental} value={audioEdit} change={setAudioEdit}/>
            <button className="primary-button" onClick={remix}>Zastosuj dźwięk</button>
            <button className="secondary-button" onClick={()=>setAudioEdit(undefined)}>Anuluj</button></>:
          !s.active?<>
            <Sound mental={mental} value={s.sound} change={sound=>{
              setChoice(undefined);s.position=0;s.sound=sound;save(sound);s.ready=undefined;s.state='setup';refresh();cancel();build(true)
            }}/>
            {equipment}
            <button className="primary-button" disabled={checking} onClick={s.ready?start:()=>build()}>{checking?job:s.ready?'Start':s.message?'Spróbuj ponownie':'Przygotuj audio'}</button>
            <Outline t={t}/>
            {isMind&&<a href="#/rozgrzewka-mental" className="secondary-button" onClick={onClose}>Mój plan mentalny</a>}
          </>:<>
            {s.inOffer&&s.state==='playing'&&s.env.partnerka&&<button className="primary-button" onClick={()=>s.handoff()}>Przejdź do sparingu</button>}
            <Progress session={s}/>
            {paused&&<>
              {conditions}
              {s.reviewConditions&&<button className="secondary-button" onClick={()=>{s.reviewConditions=false;s.message='';s.conditionsChanged()}}>Potwierdzam samopoczucie po przerwie</button>}
              {!mental&&s.transfer===undefined&&!s.inFade&&<details className="warmup-card"><summary>Ćwiczenia</summary>
                <div className="warmup-detail">
                  {currentChapter&&<button className="secondary-button" onClick={()=>s.instruction()}>{s.listening?'Zatrzymaj odsłuch':'Posłuchaj instrukcji'}</button>}
                  {!s.listening&&<>
                    <small>Zmiany są możliwe przed ruchem. Wykonane serie pozostają w planie.</small>
                    {currentChapter&&<button className="secondary-button" onClick={()=>edit()}>Pomiń ćwiczenie</button>}
                    {completed.map(step=><button className="secondary-button" key={step.uid} onClick={()=>edit(step.uid)}>
                      Powtórz • {displayedStepName(step,t.request.form)} • {physicalDose(plan,step.uid)}</button>)}
                  </>}
                </div></details>}
            </>}
            <button className="secondary-button" onClick={close}>Zakończ wcześniej</button>
          </>}
      </>}
      {s.ready&&!s.ready.stats.saved&&<p>Nie udało się zachować dźwięku do użycia offline.</p>}
      <ErrorText>{s.warning}</ErrorText><ErrorText>{s.message}</ErrorText>
      {question&&<Consent copy={initial.request.copy} requests={[{plan:question.change.original,change:question.change}]}
        cancel={m=>{question.change.cancel();if(!s.active)s.release();setQuestion(undefined);s.message=m??''}} accept={question.accept}/>}
      {confirm&&<Modal title="Zakończyć wcześniej?" onClose={()=>setConfirm(false)}>
        <div className="warmup-actions"><button className="secondary-button" onClick={()=>setConfirm(false)}>Wróć do pauzy</button>
          <button className="danger-button" onClick={stop}>Przerwij trening</button></div>
      </Modal>}
    </div>
  </Modal>
}
