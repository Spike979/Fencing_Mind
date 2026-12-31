export type PickerCardText={name:string;metric:string;dose:string;description:string;timing:string;condition:string}
export function PickerCardContent({text,checked=false,note=''}:{text:PickerCardText;checked?:boolean;note?:string}) {
  return <>
    <span className="warmup-choice-heading"><strong>{checked?'✓ ':''}{text.name}</strong><span className="warmup-choice-metric">{text.metric}</span></span>
    {text.description&&<span className="warmup-choice-description">{text.description}</span>}
    {text.dose!==text.metric&&<span className="warmup-choice-description">{text.dose}</span>}
    <span className="warmup-choice-description">{text.timing.split(' • ').map(line=><span className="warmup-choice-time" key={line}>{line}</span>)}</span>
    {text.condition&&<span className="warmup-choice-description">Sprzęt: {text.condition}</span>}
    {note&&<span className="warmup-choice-description">{note}</span>}
  </>
}
