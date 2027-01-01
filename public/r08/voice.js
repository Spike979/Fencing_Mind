// Dedicated classic worker. R06F.5 / Machinekind MIT, see credits.html.
importScripts('./edge/ort.all.min.js')
ort.env.wasm.numThreads = 1
ort.env.wasm.wasmPaths = new URL('./edge/', location.href).href

const stage=(phase,progress)=>postMessage({phase,progress})
const init=()=>stage('initialize','Przygotowuję syntezator')

async function download(url,number) {
  const label='Pobieram model głosowy • plik '+number+' z 3'
  stage('download',label)
  const response=await fetch(url)
  if (!response.ok) throw Error('Nie można pobrać modelu. Sprawdź połączenie.')
  const size=Number(response.headers.get('Content-Length'))
  if (!response.body || !size || response.headers.has('Content-Encoding')) return response.arrayBuffer()
  const bytes=new Uint8Array(size)
  const reader=response.body.getReader()
  let offset=0
  for (;;) {
    const {value,done}=await reader.read()
    if (done) break
    bytes.set(value,offset)
    offset+=value.length
    stage('download',label+' • '+Math.floor(100*offset/size)+'%')
  }
  if (offset!==size) throw Error('Pobieranie przerwane. Spróbuj ponownie.')
  return bytes.buffer
}

async function initialize() {
  init()
  const core = await import('./edge/core.js')
  const { pronunciation } = await import('./pronunciation.js')
  const config = await (await fetch('./edge/voices.json')).json()
  if (config.default !== 'male_voxcpm_2') throw Error('Niezgodny głos')
  core.configure(config)
  await core.initEnglish()
  await core.initPhonemizer()
  const graphs = config.graphs
  const files = {enc: graphs.int8.encoder_sdp, dec: graphs.int8.decoder[2], voc: graphs.vocoder.fp32}
  const cache = await self.caches?.open('fm-edge-int8-sdp-2-v1').catch(() => null)
  const sessions = {}
  for (const [key, file] of Object.entries(files)) {
    stage('modelRead','Sprawdzam zapisany model głosowy')
    const url = './edge/' + file
    const saved = await cache?.match(url).catch(() => null)
    const bytes = saved ? await saved.arrayBuffer() : await download(url,Object.keys(sessions).length+1)
    init()
    try {
      sessions[key] = await ort.InferenceSession.create(bytes, {executionProviders:['wasm'], graphOptimizationLevel:'all'})
    } catch (error) {
      if (saved) await cache.delete(url)
      throw error
    }
    if (cache && !saved) await cache.put(url, new Response(bytes)).catch(() => {})
  }
  return {core, sessions, pronunciation}
}

let engine
async function render(text, count, profile) {
  engine ??= initialize()
  const {core, sessions, pronunciation} = await engine
  stage('synthesis','Generuję brakujące wypowiedzi')
  const sentences = (profile?.parts ?? core.splitSentences(text)).flatMap((s,index) =>
    (s.match(/.{1,190}(?:\s|$)|.{1,190}/gu)??[]).map((sentence,chunk)=>({
      sentence,pause:chunk ? .2 : profile?.pauses[index-1] ?? .2,
    })))
  const speaker = core.speaker()
  const parts = []
  for (const [i, {sentence,pause}] of sentences.entries()) {
    if (i) parts.push(new Float32Array(Math.round(22050*pause)))
    const start=parts.length
    const ipa = await core.textToIpa(core.markEnglish(sentence))
    const ids = core.ipaToIds(pronunciation(sentence, ipa)).seq
    await core.edgeSentence(sessions, sentence, ids, speaker, .8, profile?.speed ?? .8,
      {stream:true, chunk:43, ode:16, voc:12, first:0}, async piece => {
        if (!piece.length || !piece.every(Number.isFinite)) throw Error('Uszkodzony fragment głosu')
        parts.push(piece)
      })
    if(profile){
      const samples=parts.splice(start)
      const buffer=new Float32Array(samples.reduce((n,p)=>n+p.length,0))
      let offset=0
      for(const sample of samples){buffer.set(sample,offset);offset+=sample.length}
      let lo=0,hi=buffer.length
      while(lo<hi && Math.abs(buffer[lo])<65/32768)lo++
      while(hi>lo && Math.abs(buffer[hi-1])<65/32768)hi--
      parts.push(buffer.subarray(Math.max(0,lo-440),hi+440))
    }
  }
  let pcm = new Float32Array(parts.reduce((n,p) => n+p.length,0))
  let offset = 0
  for (const part of parts) { pcm.set(part,offset); offset += part.length }
  if (!pcm.some(x => Math.abs(x) > .001)) throw Error('Brak sygnału mowy')
  if (count) {
    const {align} = await import('./align.js')
    pcm = align(pcm)
    if (!pcm) throw Error('Nie udało się wyrównać odliczania')
  }
  return core.wavBytes(pcm)
}

// The client posts only one request at a time.
self.onmessage = async ({data}) => {
  try {
    const wav = await render(data.text, data.count, data.profile)
    postMessage({wav}, [wav])
  } catch (error) { postMessage({error: error.message}) }
}
