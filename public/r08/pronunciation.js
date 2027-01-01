const cluster=/trz|cz/giu
// Align spelling and IPA within each Polish token. Preserve the surrounding
// stress, voicing and consonants. Skip ambiguous alignments rather than alter cz.
export function pronunciation(text,ipa){
  if(!/trz/iu.test(text))return ipa
  const words=text.match(/[\p{L}\p{M}]+/gu)??[]
  const sounds=[...ipa.matchAll(/[\p{L}\p{M}ˈˌ]+/gu)]
  const targets=words.filter(w=>/trz|cz/iu.test(w))
  const candidates=sounds.filter(m=>m[0].includes('tʃ'))
  if(targets.length!==candidates.length)return ipa
  let offset=0
  let result=''
  for(const [i,match] of candidates.entries()){
    const spelling=targets[i].match(cluster)
    const token=match[0]
    if(token.split('tʃ').length-1!==spelling.length)continue
    let index=0
    result+=ipa.slice(offset,match.index)
    result+=token.replace(/tʃ/gu,()=>spelling[index++].length===3?'t ʃ':'tʃ')
    offset=match.index+token.length
  }
  return result+ipa.slice(offset)
}
