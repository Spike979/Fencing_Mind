import { useEffect, useRef, useState } from 'react'
import { ErrorText } from '../../components/controls'
import { userText } from '../warmup-plan'
import { thoughtClip } from './review-mix'
import { header } from './mixer'
import { errorMessage } from './prepare'

export function ThoughtPreview({text}:{text:string}){
  const audio=useRef<HTMLAudioElement>(null)
  const pending=useRef<AbortController|null>(null)
  const [progress,setProgress]=useState('')
  const [error,setError]=useState('')
  useEffect(()=>{
    const a=audio.current!
    return ()=>{
      pending.current?.abort()
      a.pause()
      if(a.src)URL.revokeObjectURL(a.src)
    }
  },[])
  async function listen(){
    if(pending.current){pending.current.abort();return}
    const a=audio.current!
    if(!a.paused){a.pause();setProgress('');return}
    const job=pending.current=new AbortController()
    setProgress('Przygotowuję głos…')
    setError('')
    try{
      if(!a.src){
        const {pcm}=await thoughtClip(text,job.signal,setProgress)
        job.signal.throwIfAborted()
        a.src=URL.createObjectURL(new Blob([header(pcm.length),pcm],{type:'audio/wav'}))
      }
      if(a.currentTime)a.currentTime=0
      await a.play()
      setProgress('Zatrzymaj odsłuch')
    }catch(e){
      if(!job.signal.aborted)setError(errorMessage(e))
      setProgress('')
    }finally{pending.current=null}
  }
  return <><audio ref={audio} onEnded={()=>setProgress('')}/>
    <button className="secondary-button" disabled={!userText(text)} onClick={()=>void listen()}>
      {progress&&progress!=='Zatrzymaj odsłuch'?'Anuluj • '+progress:progress||'Posłuchaj myśli'}
    </button><ErrorText>{error}</ErrorText></>
}
