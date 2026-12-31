import { useEffect, useRef, useState } from 'react'
import { SelectField } from '../../components/controls'
import { SectionPanel } from '../../components/VisualSystem'
import { formatClock } from '../../components/format-clock'
import { isLanguageForm, languageOptions } from '../../language'
import { useLanguage } from '../../use-language'
import { contextWarning, defaultCopy, newPlan, reopenMental, roleNames, thoughts, type WarmupCopy } from '../warmup-plan'
import { rate } from './speech'
import type { ReviewMix } from './review-mix'
import type { Review } from './review'
import type { Request } from './script'

type Setup = {copy:WarmupCopy; program:Review['program']; studio:(request:Request,review:Review)=>React.ReactNode}

export function MentalReview({copy,program,studio}:Setup) {
  const language=useLanguage()
  const [form,setForm]=useState(language)
  const [source,setSource]=useState('default')
  const [plan]=useState(()=>newPlan(program))
  const plans=copy.plany.filter(p=>p.szablon==='mind')
  const [draft,setDraft]=useState(defaultCopy)
  const list=thoughts(draft,form)
  const updateSource=(id:string)=>{
    setSource(id)
    setDraft(id==='default'?defaultCopy():id==='personal'?copy:reopenMental(copy,plans.find(p=>p.id===id)!))
  }
  return <>
    <SectionPanel id="mental-review" title="Odsłuch R08.1E.3">
      <div className="warmup-form">
        <SelectField label="Forma językowa odsłuchu" value={form} onChange={v=>{if(isLanguageForm(v))setForm(v)}}>
          {languageOptions.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
        </SelectField>
        {program==='mind' && <>
          <p>Trzy tablice 5×5 • symulacja. Po każdej zapowiedzi potwierdź ukończenie próby lub wybierz dowolny fragment.</p>
          <SelectField label="Plan myśli" value={source} onChange={updateSource}>
            <option value="default">Trzy domyślne myśli</option>
            <option value="personal">Mój plan mentalny</option>
            {plans.map(p=><option key={p.id} value={p.id}>{p.nazwa}</option>)}
          </SelectField>
          {draft.ustawienia.aktywne.map(role=>{
            const thought=list.find(t=>t.id===draft.ustawienia.role[role])!
            return <div className="warmup-detail" key={role}>
              <SelectField label={roleNames[role]} value={thought.id} onChange={id=>{
                const next=structuredClone(draft)
                next.ustawienia.role[role]=id
                setDraft(next)
              }}>
                {list.map(t=><option value={t.id} key={t.id}>{draft.ustawienia.ulubione.includes(t.id)?'♥ ':''}{t.nazwa}</option>)}
              </SelectField>
              <p>{thought.zdanie}</p>
              {contextWarning(role,thought) && <p role="alert">Treść może nie pasować do zapowiedzi. Sprawdź wybór przed odsłuchem.</p>}
            </div>
          })}
          <p>Zmiany w odsłuchu dotyczą tylko tej próby.</p>
        </>}
      </div>
    </SectionPanel>
    {studio({plan,copy,form:language},{program,form,draft})}
  </>
}

export function ReviewPlayer({ready}:{ready:ReviewMix}) {
  const [segment,setSegment]=useState(0)
  const [position,setPosition]=useState(0)
  const [complete,setComplete]=useState(false)
  const audio=useRef<HTMLAudioElement>(null)
  const {tracks,blobs}=ready
  const track=tracks[segment]
  const chapters=tracks.flatMap((t,i)=>t.chapters.map(c=>({...c,segment:i})))
  const total=tracks.reduce((n,t)=>n+t.end,0)
  const voice=tracks.reduce((n,t)=>t.cues.reduce((a,c)=>a+c.length,n),0)
  const clock=(samples:number)=>formatClock(Math.round(samples/rate))
  const urls=useRef<string[]>([])
  useEffect(()=>{
    const a=audio.current!
    urls.current=blobs.map(b=>URL.createObjectURL(b))
    a.src=urls.current[0]
    return ()=>{a.pause();a.removeAttribute('src');a.load();urls.current.forEach(url=>URL.revokeObjectURL(url))}
  },[blobs])
  function jump(index:number,start:number,resume:boolean){
    const a=audio.current!
    if(index!==segment){
      a.src=urls.current[index]
      setSegment(index)
    }
    a.currentTime=start/rate
    setPosition(start)
    setComplete(false)
    if(resume)void a.play().catch(()=>setComplete(false))
  }
  return <SectionPanel id="playback" title="Odsłuch">
    <div className="warmup-form">
      <p>Audio • {clock(total)} {tracks.length>1?' + czas trzech tablic':''}<br/>
        Lektor z odstępami między zdaniami • {clock(voice)} • Pauzy • {clock(total-voice-tracks.at(-1)!.fade)}
        {tracks.at(-1)!.fade>0?' • Wyciszenie 1,2 s':''}</p>
      <SelectField label="Przejdź do fragmentu" value={String(chapters.reduce((n,c,i)=>c.segment===segment && c.start<=position?i:n,0))}
        onChange={v=>{
          const c=chapters[Number(v)]
          jump(c.segment,c.start,!audio.current!.paused)
        }}>
        {chapters.map((c,i)=><option value={i} key={i}>{c.name}</option>)}
      </SelectField>
      <audio ref={audio} controls aria-label="Nagranie treningu mentalnego" style={{width:'100%'}} onTimeUpdate={e=>setPosition(Math.round(e.currentTarget.currentTime*rate))}
        onEnded={()=>setComplete(true)} onPlay={()=>setComplete(false)}/>
      <div className="warmup-actions">
        <button className="secondary-button" onClick={()=>{audio.current!.pause();jump(0,0,false)}}>Od początku</button>
        {track.board && <button className="primary-button" disabled={!complete} onClick={()=>jump(segment+1,0,true)}>
          Symuluj ukończenie tablicy {track.board} z 3</button>}
      </div>
      {complete && !track.board && <p role="status">Koniec odsłuchu.</p>}
    </div>
  </SectionPanel>
}
