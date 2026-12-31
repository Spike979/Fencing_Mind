import { levels, type Levels } from './mixer.ts'

const key='fm.r081c.sound'
const legacy=(mental:boolean)=>mental?'fm.r081.mental':'fm.r081.ruch'
type Volume=Pick<Levels,'voice'|'music'>
type Music=Pick<Levels,'bed'|'enabled'>
type Preferences=Volume & {mental:Music;physical:Music}

function read(storage:Storage,name:string) {
  try { return JSON.parse(storage.getItem(name)??'null') }
  catch { return null }
}

function preferences(storage:Storage,mental:boolean):Preferences {
  const saved=read(storage,key)
  const old=[read(storage,legacy(false)),read(storage,legacy(true))]
  // Older versions saved both sliders even when only the music switch changed.
  const migrate=(k:keyof Volume,previous:number)=>{
    const values=[old[Number(mental)]?.[k],old[Number(!mental)]?.[k]]
    return values.find(v=>typeof v==='number' && v>=0 && v<=1 && v!==previous)
  }
  const {voice,music}=levels(saved??{voice:migrate('voice',.85),music:migrate('music',.28)},mental)
  const choice=(kind:boolean)=>{
    const {bed,enabled}=levels(saved?.[kind?'mental':'physical']??old[Number(kind)]??{},kind)
    return {bed,enabled}
  }
  return {voice,music,physical:choice(false),mental:choice(true)}
}

export function readSound(mental:boolean,storage:Storage=localStorage) {
  const prefs=preferences(storage,mental)
  if (!read(storage,key)) {
    try { storage.setItem(key,JSON.stringify(prefs)) } catch { /* Report on edit. */ }
  }
  const {voice,music}=prefs
  return {voice,music,...(mental?prefs.mental:prefs.physical)}
}
export function saveSound(mental:boolean,value:Levels,storage:Storage=localStorage) {
  const prefs=preferences(storage,mental)
  const {voice,music,bed,enabled}=levels(value,mental)
  storage.setItem(key,JSON.stringify({...prefs,voice,music,[mental?'mental':'physical']:{bed,enabled}}))
}

// A single, already mixed source can safely attenuate both channels together.
// A different ratio needs a new mix.
export function playbackGain(base:Levels,target:Levels) {
  const a=base.enabled?base.music:0, b=target.enabled?target.music:0
  if (b && base.bed!==target.bed) return
  const gain=base.voice?target.voice/base.voice:a?b/a:0
  if (gain<=1 && Math.abs(base.voice*gain-target.voice)<1e-8 && Math.abs(a*gain-b)<1e-8) return gain
}

export function applyPlaybackVolume(audio:Pick<HTMLMediaElement,'volume'>,base:Levels,target:Levels) {
  const gain=playbackGain(base,target)
  if (gain===undefined) return false
  try {
    audio.volume=gain
    return Math.abs(audio.volume-gain)<1e-6
  } catch { return false }
}
