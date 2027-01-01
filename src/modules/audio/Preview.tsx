import { Toggle } from '../../components/controls'
import { Demos } from './Demos'
import { MentalReview, ReviewPlayer } from './MentalReview'
import type { Review } from './review'
import { reviewMix, type ReviewMix } from './review-mix'
import durations from './durations.json' with {type:'json'}
import { useEffect, useRef, useState } from 'react'
import { Headphones } from 'lucide-react'
import { BackLink, ErrorText, Modal, SelectField } from '../../components/controls'
import { ScreenHeading, SectionPanel } from '../../components/VisualSystem'
import { formatClock } from '../../components/format-clock'
import { readSetting, readWarmup } from '../../data/db'
import { useLanguage } from '../../use-language'
import { Consent } from '../WarmupConsent'
import { useWarmupWorkspace } from '../WarmupCreator'
import { programIds, type ProgramId } from '../warmup-data'
import { catalog, newPlan, physicalIds, snapshotMental, type WarmupCopy } from '../warmup-plan'
import { type Change } from '../warmup-operation'
import { levels, type Levels } from './mixer'
import { nextSegment } from './timeline'
import { clearAudio } from './storage'
import { rate } from './speech'
import { check, proposal, type Request } from './script'
import { readSound, saveSound } from './preferences'
import { restore, prepare, playbackGate, errorMessage, type Prepared } from './prepare'
import '../warmup.css'

const clock = (samples:number)=>formatClock(Math.ceil(samples/rate))
const scores:Record<string,string>={
  B01:'Sparing od 0:0 do 5',B06:'Decydujące trafienie od 4:4',B09:'Decydujące trafienie od 14:14',
}
async function verify(request:Request) {
  const [copy,language] = await Promise.all([readWarmup(),readSetting('language')])
  if (language?.form!==request.form || JSON.stringify(copy)!==JSON.stringify(request.copy))
    throw Error('Dane się zmieniły. Otwórz podgląd ponownie.')
}

function Player({ready}:{ready:Prepared}) {
  const [index,setIndex] = useState(0)
  const [position,setPosition] = useState(0)
  const [ended,setEnded] = useState(false)
  const [playing,setPlaying] = useState(false)
  const [error,setError] = useState('')
  const attempt = useRef(0)
  const audio = useRef<HTMLAudioElement>(null)
  const [sparring,setSparring]=useState(false)
  const outro=useRef('')
  const mainUrl=useRef('')
  const track = ready.tracks[index]
  const current = ready.blobs[index]
  const offer=track.chapters.find(c=>c.id==='offer')
  const [gate,setGate] = useState<Change>()
  useEffect(()=>{
    const a=audio.current!
    const url=URL.createObjectURL(current)
    mainUrl.current=url
    a.src=url
    if(offer) outro.current=URL.createObjectURL(ready.blobs[1])
    return ()=>{ a.pause(); a.removeAttribute('src'); a.load(); URL.revokeObjectURL(url); if(outro.current) URL.revokeObjectURL(outro.current) }
  },[current,offer,ready])
  function handoff() {
    const a=audio.current!
    const sample=Math.round(a.currentTime*rate)
    if(!offer || sample<offer.start || sample>=offer.end) return
    const generation=++attempt.current
    a.pause()
    a.src=outro.current
    setSparring(true)
    setEnded(false)
    a.play().catch(()=>{
      if(generation===attempt.current) {setEnded(true);setError('Nie udało się odtworzyć pożegnania. Zdejmij słuchawki przed sparingiem.')}
    })
  }
  function seek(sample:number) {
    audio.current!.currentTime=sample/rate
    setPosition(sample)
    setEnded(false)
  }
  async function play(approval?:Change) {
    const a=audio.current
    if (!a) return
    const generation=++attempt.current
    setError('')
    try {
      await verify(ready.request)
      if (a!==audio.current || generation!==attempt.current) return
      const g=approval??playbackGate(ready,ready.request)
      if (g.pending) { setGate(g); return }
      if (!g.commit(ready.request.plan).applied) throw Error('Sprawdź warunki odtwarzania.')
      if (ended) seek(0)
      await a.play()
    } catch (e) { setError(errorMessage(e)) }
  }
  const quick = [{name:'Początek',start:0},...track.chapters.slice(1),
    {name:offer?'Zakończenie solo':track.closing?'Odliczanie i finał':'Przekazanie do sparingu',start:Math.max(track.chapters.at(-1)?.start??0,track.hold-rate)}]
  const remaining=Math.max(0,track.zero-position)
  return <SectionPanel id="playback" title={track.board?'Tablica Schultego • '+track.board+'/3':'Odsłuch'}>
    <div className="warmup-form">
      <audio key={index} ref={audio} onPlaying={()=>setPlaying(true)} onPause={()=>setPlaying(false)}
        onTimeUpdate={e=>setPosition(Math.round(e.currentTarget.currentTime*rate))}
        onEnded={()=>{setPlaying(false);setEnded(true)}}
        onError={()=>setError('Nie można odtworzyć pliku. Wyczyść pamięć audio i przygotuj ponownie.')}/>
      {sparring ? <>
        <p role="status">Zdejmij słuchawki. Wspólnie wybierzcie wariant sparingu.</p>
        {!ended && <button className="secondary-button" onClick={()=>{
          attempt.current++
          const a=audio.current!
          a.pause();a.removeAttribute('src');a.load()
          setEnded(true)
        }}>Stop</button>}
        <ul>{Object.entries(catalog.sparing).map(([id,s])=><li key={id}>{scores[id]??s.nazwa}</li>)}
          <li>Sparing od 3:4 do 5</li><li>Sparing od 4:3 do 5</li>
        </ul>
        {ended && <button className="secondary-button" onClick={()=>{
          audio.current!.src=mainUrl.current
          setSparring(false);setPlaying(false);setEnded(false);setPosition(0);setError('')
        }}>Wróć do odsłuchu</button>}
      </> : <>
      {!track.board && <SelectField label="Przejdź do fragmentu" value={String(quick.reduce((n,q,i)=>q.start<=position?i:n,0))}
        onChange={v=>seek(quick[Number(v)].start)}>
        {quick.map((c,i)=><option value={i} key={i}>{formatClock(Math.floor(c.start/rate))} • {c.name}</option>)}
      </SelectField>}
      <label className="field-label">Do końca • {clock(remaining)} &nbsp; Plik • {formatClock(Math.round(track.end/rate))}
        <input style={{width:'100%'}} type="range" min={0} max={track.end} step={1} value={Math.min(position,track.end)}
          onChange={e=>seek(e.target.valueAsNumber)}/>
      </label>
      <div className="warmup-actions">
        {offer && position>=offer.start && position<offer.end &&
          <button className="primary-button" onClick={handoff}>Przejdź do sparingu</button>}
        <button className="primary-button" onClick={()=>playing?audio.current?.pause():void play()}>
          {playing?'Pauza':ended?'Odtwórz ponownie':position?'Wznów':'Odtwórz'}</button>
        <button className="secondary-button" onClick={()=>{attempt.current++;audio.current?.pause();seek(0)}}>Stop</button>
        {track.board && ended && <button className="primary-button" onClick={()=>{
          const next=nextSegment(track,{phase:'result',boardNumber:index+1,results:Array(index+1).fill({elapsedMs:0,errors:0})})
          if (next!==undefined) { setIndex(next);setEnded(false);setPosition(0) }
        }}>Symuluj ukończenie tablicy {track.board}</button>}
      </div>
      {track.board && <p>Po zapowiedzi odsłuch czeka na zakończenie próby. Przycisk symuluje wynik tylko w podglądzie.</p>}
      {position>=track.zero && track.closing && <p role="status">{track.closing}</p>}
      {!track.board && !track.closing && <p>Przed sparingiem zdejmij słuchawki. Aplikacja nie prowadzi walki.</p>}
      </>}
      <ErrorText>{error}</ErrorText>
      {gate && <Consent copy={ready.request.copy} requests={[{plan:ready.request.plan,change:gate}]}
        cancel={m=>{gate.cancel();setGate(undefined);setError(m??'')}} accept={()=>{setGate(undefined);void play(gate)}}/>}
    </div>
  </SectionPanel>
}

function Studio({request,demo=false,review}:{request:Request;demo?:boolean;review?:Review}) {
  const mental = request.plan.rodzaj==='mental'
  const [options,setOptions]=useState(()=>{
    try { return readSound(mental) } catch { return levels({},mental) }
  })
  const [warning,setWarning]=useState('')
  const [message,setMessage]=useState('')
  const [error,setError]=useState('')
  const [working,setWorking]=useState(false)
  const [ready,setReady]=useState<Prepared|ReviewMix>()
  const [clear,setClear]=useState(false)
  const job=useRef<AbortController|null>(null)
  useEffect(()=>()=>{job.current?.abort();job.current=null},[])
  useEffect(()=>{
    const controller=new AbortController()
    if(demo)return
    const timer=setTimeout(()=>{
      const cached=review?reviewMix(review,options,controller.signal,()=>{},true):restore(request,options,controller.signal)
      cached.then(result=>{
        if (!controller.signal.aborted && !job.current && result) {
          setReady(result)
          setMessage('Nagranie jest gotowe do odsłuchu.')
        }
      }).catch(()=>{ /* Explicit preparation shows actionable errors. */ })
    },120)
    return ()=>{clearTimeout(timer);controller.abort()}
  },[request,options,demo,review])
  function update(patch:Partial<Levels>) {
    const value=levels({...options,...patch},mental)
    setError('')
    setReady(undefined)
    setMessage('')
    setOptions(value)
    try { saveSound(mental,value);setWarning('') }
    catch { setWarning('Nie udało się zapamiętać ustawień dźwięku.') }
  }
  async function build() {
    if (job.current) return
    const controller=new AbortController()
    job.current=controller
    setError('');setWorking(true);setMessage('Sprawdzam plan…')
    try {
      await verify(request)
      const report=(m:string)=>{if(!controller.signal.aborted)setMessage(m)}
      const result=review?await reviewMix(review,options,controller.signal,report):await prepare(request,options,controller.signal,report)
      controller.signal.throwIfAborted()
      if(!result)throw Error('Ponów przygotowanie nagrania.')
      setReady(result)
      const {total,fresh,ms,saved}=result.stats
      setMessage('Gotowe • '+(ms/1000).toFixed(1).replace('.',',')+' s • '+(fresh?'Nowe wypowiedzi '+fresh+' z '+total:'Bez syntezy głosu')+
        (saved?'':' • Za mało miejsca na zapis miksu. Możesz go teraz odsłuchać.'))
    } catch(e) {
      setMessage(controller.signal.aborted?'Anulowano. Gotowe wypowiedzi zachowano.':'')
      if (!controller.signal.aborted) setError(errorMessage(e))
    } finally { job.current=null;setWorking(false) }
  }
  return <>
    <SectionPanel id="sound" title="Dźwięk">
      <fieldset style={{minWidth:0}} disabled={working} className="warmup-form">
        <Toggle label="Muzyka" checked={options.enabled} onChange={enabled=>update({enabled})}/>
    {options.enabled&&<SelectField label="Utwór" value={options.bed} onChange={id=>update({bed:id as Levels['bed']})}>
      {mental ? <><option value="bed1">Harmonia</option><option value="bed3">Przypływ</option></>
            : <><option value="bed0">Impuls</option><option value="bed2">Puls</option></>}
    </SelectField>}
        {(['voice','music'] as const).filter(k=>k==='voice'||options.enabled).map(k=><label className="field-label" key={k}>
          {k==='voice'?'Lektor':'Muzyka'} • {Math.round(options[k]*100)}%
          <input style={{width:'100%'}} type="range" min={0} max={100} value={Math.round(options[k]*100)}
            aria-valuetext={Math.round(options[k]*100)+'%'} onChange={e=>update({[k]:e.target.valueAsNumber/100})}/>
        </label>)}
        {options.voice===0 && <p role="status">Lektor i sygnały są wyciszone.</p>}
        <button className="secondary-button" onClick={()=>update({voice:.7,music:.4})}>Przywróć domyślną głośność</button>
        <p>Głośność jest wspólna dla wszystkich programów. Zmiana proporcji wymaga nowego miksu.</p>
        <ErrorText>{warning}</ErrorText>
      </fieldset>
      {!demo && !ready && <button className="primary-button" disabled={working} onClick={()=>void build()}>
        {error?'Spróbuj ponownie':'Przygotuj audio'}</button>}
      {!working && message && <p role="status">{message}</p>}<ErrorText>{error}</ErrorText>
      {working && job.current && <Modal title="Przygotowuję Twój trening" onClose={()=>job.current?.abort()}>
        <div className="warmup-form">
          <p>Pierwsze przygotowanie może potrwać kilka minut. Zapiszę nagrania na tym urządzeniu, żeby kolejne uruchomienia były szybsze.</p>
          <strong role="status" aria-atomic="true">{message}</strong>
          <button className="secondary-button" onClick={()=>job.current?.abort()}>Anuluj przygotowanie</button>
        </div>
      </Modal>}
    </SectionPanel>
    {demo ? <Demos mental={mental} options={options} male={request.form==='male'}/> :
      ready && ('review' in ready?<ReviewPlayer ready={ready}/>:<Player ready={ready}/>)}
    <div className="warmup-actions">
      <a className="secondary-button" target="_blank" rel="noreferrer" href={import.meta.env.BASE_URL+'r08/credits.html'}>Dźwięk i licencje</a>
      <button className="secondary-button" disabled={working} onClick={()=>setClear(true)}>Wyczyść pamięć audio</button>
    </div>
    {clear && <Modal title="Usunąć lokalne nagrania i miksy?" onClose={()=>setClear(false)}>
      <p>Plany i historia pozostaną na urządzeniu. Ponowna synteza może wymagać sieci.</p>
      <button className="secondary-button" onClick={()=>setClear(false)}>Anuluj</button>
      <button className="primary-button" onClick={async()=>{
        setClear(false);setReady(undefined);setWorking(true)
        try { await clearAudio();setMessage('Usunięto nagrania i miksy.') }
        catch(e){setError(errorMessage(e))}finally{setWorking(false)}
      }}>Usuń nagrania</button>
    </Modal>}
  </>
}

function Selection({copy,id,current}:{copy:WarmupCopy;id:string;current:boolean}) {
  const form=useLanguage()
  if(id.startsWith('demo-')) return <Studio demo request={{copy,form,plan:newPlan(id==='demo-mind'?'mind':'full_weapon')}}/>
  const autoSolo=id==='solo-full'||id==='solo-short'
  const [original]=useState(()=>{
    if(id==='proposal'||id==='solo-full')return newPlan('full_weapon')
    if(id==='solo-short')return newPlan('short_weapon')
    if(id==='personal')return snapshotMental(copy,'Mój plan mentalny')
    return copy.plany.find(p=>p.id===id)??newPlan(id as ProgramId)
  })
  const [change,setChange]=useState(()=>id==='proposal'||id==='solo-full'?proposal(original):undefined)
  const [accepted,setAccepted]=useState(false)
  const [review,setReview]=useState(false)
  const [reason,setReason]=useState('')
  const base=change?.candidate??original
  const [spar,setSpar]=useState(base.sparing??'')
  const plan={...base,sparing:spar||null}
  const personal=id==='personal'||copy.plany.some(p=>p.id===id)
  const request:Request={plan,copy,form,proposal:!!change,autoSolo,
    profile:current || (personal && plan.rodzaj!=='mental') ? 'physical' : undefined}
  let problem=''
  try {check(request)} catch(e){problem=errorMessage(e)}
  return <>
    {autoSolo && <p>Po zapowiedzi sparingu rozgrzewka trwa dalej ze szpadą. Możesz wtedy przejść do sparingu.</p>}
    {!change && !autoSolo && !programIds.some(p=>p===id) && base.kroki.some(s=>s.id==='WYB_B') && <SelectField label="Zakończenie" value={spar} onChange={setSpar}>
      <option value="">Solo</option>
      {Object.entries(catalog.sparing).map(([v,s])=><option key={v} value={v}>{s.nazwa}</option>)}
    </SelectField>}
    <ErrorText>{problem}</ErrorText>
    {change && <div className="warmup-summary">
      {!autoSolo && <p>Wariant do oceny • trucht, spokojniejsze przejścia i dłuższa praca nóg. W wersji solo 19:04 ruchu i sześć wypadów. Bez zapisu zmian.</p>}
      <ErrorText>{reason||change.error}</ErrorText>
      {!accepted && !change.error && <button className="secondary-button" onClick={()=>change.pending?setReview(true):setAccepted(change.commit(original).applied)}>Sprawdź wariant</button>}
      {review && <Consent copy={copy} requests={[{plan:original,change}]} cancel={m=>{change.cancel();setChange(proposal(original));setReason(m??'');setReview(false)}}
        accept={()=>{setAccepted(change.commit(original).applied);setReview(false)}}/>}
    </div>}
    {!problem && (!change||accepted) && <Studio key={spar} request={request}/>}
  </>
}

export default function Preview(){
  const {copy,error}=useWarmupWorkspace()
  const [id,setId]=useState(()=>{
    const review=new URLSearchParams(location.search).get('mental')
    return review==='mind'||review==='reset'?'review-'+review:'b-solo-full'
  })
  const form=useLanguage()
  const time=(p:typeof physicalIds[number])=>formatClock(Math.round(durations[form][p]))
  return <div className="config-page warmup-page">
    <BackLink href="#/rozgrzewka"/>
    <ScreenHeading icon={<Headphones/>} title="Podgląd audio" description="Odsłuch testowy bez zapisu treningu"/>
    <ErrorText>{error}</ErrorText>
    {copy && <>
      <SelectField label="Program" value={id} onChange={setId}>
        <optgroup label="Mental • odsłuch R08.1E.3">
          <option value="review-mind">Mental przed walką • trzy tablice</option>
          <option value="review-reset">Mental po stracie trafienia</option>
        </optgroup>
        <optgroup label="Narracja B • czas z muzyką">
          <option value="b-solo-full">Pełna • B • {time('full_weapon')}</option>
          <option value="b-solo-short">Skrócona • B • {time('short_weapon')}</option>
          {physicalIds.slice(2).map(p=><option key={p} value={'b-'+p}>{catalog.programy[p].nazwa} • B • {time(p)}</option>)}
        </optgroup>
        <optgroup label="Porównanie tempa R08.1D.1"><option value="demo-body">Rozgrzewka fizyczna</option><option value="demo-mind">Trening mentalny</option></optgroup>
        <option value="solo-full">Pełna • R08.1D</option>
        <option value="solo-short">Skrócona • R08.1D</option>
        {programIds.map(p=><option key={p} value={p}>{catalog.programy[p].nazwa}{catalog.programy[p].rodzaj!=='mental'?' • poprzednia':''}</option>)}
        <option value="proposal">Pełna • R08.1B</option>
        <option value="personal">Mój plan mentalny</option>
        {copy.plany.map(p=><option key={p.id} value={p.id}>{p.nazwa}</option>)}
      </SelectField>
      {id==='review-mind'||id==='review-reset'
        ? <MentalReview key={form+id} copy={copy} program={id==='review-mind'?'mind':'reset'}
            studio={(request,review)=><Studio key={JSON.stringify([review.form,review.draft.ustawienia,review.draft.myśli])}
              request={request} review={review}/>}/>
        : <Selection copy={copy} key={form+id} id={id.replace(/^b-/,'')} current={id.startsWith('b-')}/>}
    </>}
  </div>
}
