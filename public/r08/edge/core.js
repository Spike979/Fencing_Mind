// Machinekind Matcha-TTS-PL v2 playground (MIT), adapted for buffered Edge synthesis.
import { textToIpa, ipaToIds, initPhonemizer } from "./cleaner.js?v=20261012a";
import { initEnglish, markEnglish } from "./english.js?v=20261012a";
const SR=22050
let VJ, W, ERUNS=0
const STOCH=()=>true
export function configure(config){
 VJ=config
 W=VJ.presets[VJ.default].weights
}
function durFeeds(seq, temperature, tempo){ const st=STOCH(); return {...tensor(seq), scales:new ort.Tensor('float32',Float32Array.from(st?[temperature,tempo,VJ.durations.sdp.dur_temperature]:[temperature,tempo]),[st?3:2]), ...(st?{z_dur:new ort.Tensor('float32',gauss(seq.length),[1,1,seq.length])}:{})} }   // z_dur: one standard-normal draw per phoneme
function tensor(seq){ return {x:new ort.Tensor('int64',BigInt64Array.from(seq.map(BigInt)),[1,seq.length]), x_lengths:new ort.Tensor('int64',BigInt64Array.from([BigInt(seq.length)]),[1])} }
function spkEmb(){ const tot=Object.values(W).reduce((a,b)=>a+b,0); if(tot<=0) throw new Error('set a weight above 0 for at least one voice'); const e=new Float32Array(64); let nrm=0; for(const [i,w] of Object.entries(W)) if(w>0){ const v=VJ.speakers[i].emb; let q=0; for(let k=0;k<64;k++){ e[k]+=w/tot*v[k]; q+=v[k]*v[k] } nrm+=w/tot*Math.sqrt(q) } { let q=0; for(let k=0;k<64;k++) q+=e[k]*e[k]; const sc=nrm/Math.sqrt(q||1); for(let k=0;k<64;k++) e[k]*=sc } const st=''; if(st!==''){ const v=VJ.styles[st].emb; for(let k=0;k<64;k++) e[k]+=v[k] } return e }
export function splitSentences(text, minChars=40){
  const parts=(text.replace(/\s+/g,' ').match(/[^.!?\u2026]+[.!?\u2026]+[\u201d"\u00bb)]*\s*|[^.!?\u2026]+$/g)||[]).map(x=>x.trim()).filter(Boolean);
  const out=[];   // a piece without any letter (stray punctuation) joins the previous sentence; a sentence shorter than minChars is
                  // merged with the next one (very short inputs synthesise less stably)
  for(const x of parts){ if(out.length && (!/\p{L}/u.test(x) || out[out.length-1].length<minChars)) out[out.length-1]+=' '+x; else out.push(x) }
  if(out.length>1 && out[out.length-1].length<minChars){ const last=out.pop(); out[out.length-1]+=' '+last }
  return out;
}
function gauss(n){ const a=new Float32Array(n); for(let i=0;i<n;i+=2){ const u=1-Math.random(), v=Math.random(), r=Math.sqrt(-2*Math.log(u)); a[i]=r*Math.cos(2*Math.PI*v); if(i+1<n) a[i+1]=r*Math.sin(2*Math.PI*v) } return a }
function sliceT(src, T, a, b, L){ const out=new Float32Array(80*L); for(let c=0;c<80;c++) out.set(src.subarray(c*T+a, c*T+b), c*L); return out }   // [80,T] frames a..b -> [80,L] (zero-padded)
export async function edgeSentence(S, text, seq, spk, temperature, tempo, prm, onPiece){
  if(seq===null){ const t=text; const ipa=await textToIpa(markEnglish(t)); const r=ipaToIds(ipa); if(r.unknown.length) console.warn('unknown symbols',r.unknown); seq=r.seq }
  ERUNS++; try{
    const eo=await S.enc.run({...durFeeds(seq,temperature,tempo), spk_emb:spk});
    const T=Number(eo.mel_lengths.data[0]), Tf=eo.mu.dims[2], mu=sliceT(eo.mu.data, Tf, 0, T, T);
    const z=gauss(80*T), mel=new Float32Array(80*T), st=prm.stream;
    const chunk=st?prm.chunk:T, first=st?(prm.first||prm.chunk):T, oc=st?prm.ode:0, vc=st?prm.voc:0;
    const bounds=[0]; while(bounds[bounds.length-1]<T) bounds.push(Math.min(T, bounds[bounds.length-1]+(bounds.length===1?first:chunk)));
    let p=0; const temp=new ort.Tensor('float32',Float32Array.from([temperature]),[]);
    for(let k=0;k<bounds.length-1;k++){
      
      const s=bounds[k], e=bounds[k+1], a=Math.max(0,s-oc), b=Math.min(T,e+oc), L=Math.ceil((b-a)/4)*4;
      const mk=new Float32Array(L); mk.fill(1,0,b-a);
      const d=await S.dec.run({mu:new ort.Tensor('float32',sliceT(mu,T,a,b,L),[1,80,L]), mask:new ort.Tensor('float32',mk,[1,1,L]), z:new ort.Tensor('float32',sliceT(z,T,a,b,L),[1,80,L]), spk_emb:spk, temperature:temp});
      const md=d.mel.data; for(let c=0;c<80;c++) mel.set(md.subarray(c*L+(s-a), c*L+(e-a)), c*T+s);
      const q = e>=T ? T : e-vc;   // the vocoder runs vc frames behind the decoder
      if(q>p){ const va=Math.max(0,p-vc), vb=Math.min(T,q+vc);
        const w=await S.voc.run({mel:new ort.Tensor('float32',sliceT(mel,T,va,vb,vb-va),[1,80,vb-va])});
        const y=Float32Array.from(w.wav.data.subarray((p-va)*256,(q-va)*256), x=>Math.max(-1,Math.min(1,x))); p=q; await onPiece(y, q>=T) }
    }
  } finally{ ERUNS-- } }
export function speaker(){return new ort.Tensor('float32',spkEmb(),[1,64])}
export function wavBytes(f32){ const n=f32.length, buf=new ArrayBuffer(44+n*2), v=new DataView(buf); const w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))}; w(0,'RIFF'); v.setUint32(4,36+n*2,true); w(8,'WAVE'); w(12,'fmt '); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true); v.setUint32(24,SR,true); v.setUint32(28,SR*2,true); v.setUint16(32,2,true); v.setUint16(34,16,true); w(36,'data'); v.setUint32(40,n*2,true); for(let i=0;i<n;i++){ const s=Math.max(-1,Math.min(1,f32[i])); v.setInt16(44+i*2, s<0?s*32768:s*32767, true) } return buf }

export {initEnglish, initPhonemizer}

export {textToIpa,markEnglish,ipaToIds}
