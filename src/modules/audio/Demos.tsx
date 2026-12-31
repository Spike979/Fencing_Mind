import {useEffect,useState} from 'react'
import {SelectField,ErrorText} from '../../components/controls'
import {SectionPanel} from '../../components/VisualSystem'
import {mix,bedOf,type Levels} from './mixer'
import {asset,pcmOf,rate} from './speech'
import {access,saveMix} from './storage'
import demos from './demos.json' with {type:'json'}

async function renderDemo(variant:typeof demos[number]['variants'][number],options:Levels,signal:AbortSignal){
  const key=JSON.stringify(['demo-v1',variant.version,options])
  const cached=await access<{blob:Blob}>('mix',key,undefined,signal)
  if(cached?.blob.size===44+variant.end*2)return cached.blob
  const clips=new Map<string,Int16Array>()
  const cues=[]
  let count:Int16Array|undefined
  for(const cue of variant.cues){
    const {file,at,lo,hi}=cue
    if(file && !clips.has(file)){
      const response=await fetch(asset(file),{signal})
      if(!response.ok)throw Error('Brak próbki')
      clips.set(file,pcmOf(await response.arrayBuffer(),cue.count))
    }
    const text=file+lo
    if(cue.count) count=clips.get(file)
    if(file)clips.set(text,clips.get(file)!.subarray(lo,hi))
    cues.push({at,length:hi-lo,text:file?text:undefined,count:cue.count})
  }
  const bed=options.enabled&&options.music?await bedOf(options.bed,signal):undefined
  const blob=await mix({cues,chapters:[],windows:[],hold:Infinity,end:variant.end,zero:variant.end,fade:rate*1.2},
    clips,count,options,bed,signal,()=>{})
  try {await saveMix(key,blob,signal)} catch {signal.throwIfAborted()}
  return blob
}

export function Demos({mental,options,male}:{mental:boolean;options:Levels;male:boolean}){
  const [index,select]=useState(0)
  const [choice,choose]=useState(0)
  const [url,setUrl]=useState('')
  const [error,setError]=useState(false)
  const items=demos.filter(d=>d.mental===mental && (d.name.startsWith('Po stracie')?d.name.includes('męska')===male:true))
  const variant=items[index].variants[choice]
  useEffect(()=>{
    const controller=new AbortController()
    let object=''
    setUrl('')
    setError(false)
    renderDemo(variant,options,controller.signal).then(blob=>{
      if(!controller.signal.aborted){
        object=URL.createObjectURL(blob)
        setUrl(object)
      }
    }).catch(()=>{if(!controller.signal.aborted)setError(true)})
    return ()=>{controller.abort();if(object)URL.revokeObjectURL(object)}
  },[variant,options])
  const seconds=(n:number)=>(n/rate).toFixed(2).replace('.',',')+' s'
  return <SectionPanel id="samples" title={mental?'Trening mentalny':'Rozgrzewka fizyczna'}>
    <div className="warmup-form">
      <SelectField label="Fragment" value={String(index)} onChange={v=>select(Number(v))}>
        {items.map((d,i)=><option key={i} value={i}>{d.name}</option>)}
      </SelectField>
      <div className="warmup-actions">
        {['A • Aktualne','B • Spokojniejsze','C • Najspokojniejsze'].map((label,i)=>
          <button key={i} aria-pressed={choice===i} className={choice===i?'primary-button':'secondary-button'} onClick={()=>choose(i)}>{label}</button>)}
      </div>
      <p>Wypowiedzi {seconds(variant.voice)} • Całość {seconds(variant.end)}</p>
      {error?<ErrorText>Sprawdź połączenie i wybierz wariant ponownie.</ErrorText>:url?
        <audio controls src={url} style={{width:'100%'}}/>:<p role="status">Przygotowuję próbkę…</p>}
      <p>{variant.cues.filter(c=>c.text!=='Sygnał').map(c=>c.text).join(' ')}</p>
    </div>
  </SectionPanel>
}
