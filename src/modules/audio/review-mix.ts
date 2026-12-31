import { fasterSpeech } from './mental-tempo.ts'
import library from './mental.json' with {type:'json'}
import { access, readClips, saveMix } from './storage.ts'
import { asset, clipKey, pcmOf, recording, validated, type Clip, type Progress } from './speech.ts'
import { header, bedOf, mix, type Levels } from './mixer.ts'
import { reviewScript, reviewTracks, type Review } from './review.ts'

const factory=new Map(Object.entries(library))
export const mentalKey=(text:string)=>'review-b106:'+(factory.get(text)??clipKey(text,false,'mental'))

export async function thoughtClip(text:string,signal:AbortSignal,progress:Progress,cached?:Clip) {
  const key=mentalKey(text)
  const hit=validated(cached??await access<Clip>('clips',key,undefined,signal),key,false)
  if(hit)return hit
  const file=factory.get(text)
  if(file){
    const response=await fetch(asset('clips/'+file+'.wav'),{signal})
    if(!response.ok)throw Error('Brak nagrania. Połącz się z serwerem i ponów próbę.')
    const wav=await response.arrayBuffer()
    const pcm=pcmOf(wav)
    await access('clips',key,{wav,id:key},signal)
    return {pcm,id:key,fresh:false}
  }
  const clip=await recording(text,false,signal,progress,undefined,'mental')
  const pcm=fasterSpeech(clip.pcm)
  const wav=await new Blob([header(pcm.length),pcm]).arrayBuffer()
  const id='b106:'+clip.id
  await access('clips',key,{wav,id},signal)
  return {...clip,pcm,id}
}

export async function reviewMix(review:Review, options:Levels, signal:AbortSignal, progress:Progress, cachedOnly=false) {
  const start=performance.now()
  const blocks=reviewScript(review)
  const texts=[...new Set(blocks.flatMap(b=>b.events.flatMap(e=>e.text?[e.text]:[])))]
  const keys=texts.map(mentalKey)
  const savedClips=await readClips<Clip>(keys,signal)
  const clips=new Map<string,Int16Array>()
  const ids=new Map<string,string>()
  let fresh=0, hits=0, saved=true
  for(const [i,text] of texts.entries()){
    signal.throwIfAborted()
    const key=keys[i]
    let clip=validated(savedClips[i],key,false)
    if(!clip){
      if(cachedOnly)return
      progress('Przygotowuję głos • '+(i+1)+' z '+texts.length)
      clip=await thoughtClip(text,signal,progress,savedClips[i])
      if(clip.fresh)fresh++
    }
    // Same silence threshold as voice.js. Include the trailing guard in the prescribed pause.
    let end=clip.pcm.length
    while(end && Math.abs(clip.pcm[end-1])<65)end--
    if(!end)throw Error('Brak głosu w wypowiedzi.')
    clips.set(text,clip.pcm.subarray(0,end))
    ids.set(text,clip.id)
  }
  const music=options.enabled && options.music>0
  const tracks=reviewTracks(blocks,clips,music)
  const blobs:Blob[]=[]
  const mixKeys:string[]=[]
  let bed:Float32Array|undefined
  for(const track of tracks){
    const key=JSON.stringify(['review-b106-v1',options.voice,music?[options.bed,options.music]:null,
      track.end,track.fade,track.hold,track.cues.map(c=>[c.at,c.length,ids.get(c.text!)])])
    mixKeys.push(key)
    const found=await access<{key:string;blob:Blob}>('mix',key,undefined,signal)
    if(found?.key===key && found.blob instanceof Blob && found.blob.size===44+track.end*2){
      hits++
      blobs.push(found.blob)
      continue
    }
    if(cachedOnly)return
    if(music)bed??=await bedOf(options.bed,signal)
    const label='Przygotowuję dźwięk • część '+(blobs.length+1)+' z '+tracks.length
    progress(label)
    const blob=await mix(track,clips,undefined,options,bed,signal,m=>progress(label+' • '+m))
    try { await saveMix(key,blob,signal) }
    catch(e){
      if(!(e instanceof DOMException && e.name==='QuotaExceededError'))throw e
      saved=false
    }
    blobs.push(blob)
  }
  return {review,tracks,blobs,mixKeys,stats:{total:texts.length,fresh,hits,saved,ms:performance.now()-start}}
}
export type ReviewMix=NonNullable<Awaited<ReturnType<typeof reviewMix>>>
