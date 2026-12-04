import React,{useState,useLayoutEffect,useRef} from 'react';
import {formatUsd,parseUsdInput} from '../money';
import {useLanguage} from '../../context/LanguageContext';
type Props={id:string;label:string;value:number|null;onValueChange:(value:number|null)=>void;
  optional?:boolean;error?:string;hint?:string;highThreshold?:number;max?:number};
export const MoneyInput:React.FC<Props>=({id,label,value,onValueChange,optional=true,error,hint,highThreshold=100000,max})=>{
  const {lang}=useLanguage();const en=lang==='en';
  const [raw,setRaw]=useState('');const [editing,setEditing]=useState(false);
  const [confirmed,setConfirmed]=useState<number|null>(null);
  const inputRef=useRef<HTMLInputElement>(null);
  useLayoutEffect(()=>{if(editing)inputRef.current?.select();},[editing]);
  const parse=(text:string)=>{const n=parseUsdInput(text,optional);return n!==null&&max!==undefined&&n>max?null:n;};
  const invalid=value===null || (max!==undefined && value>max);
  const shownError=error || (invalid && !editing ? (en?'Enter a valid nonnegative USD amount.':'Ingresa un importe válido en USD, sin negativos.') : undefined);
  const large=value!==null && value>highThreshold && value!==confirmed;
  return <div className="p50-money-field">
    <label htmlFor={id}>{label} (USD)</label>
    <input ref={inputRef} id={id} name={id} type="text" inputMode="decimal" autoComplete="off" spellCheck={false}
      value={editing || value===null ? raw : formatUsd(value)} aria-required={!optional}
      aria-invalid={Boolean(shownError)} aria-describedby={[hint?`${id}-hint`:'',shownError?`${id}-error`:'',large?`${id}-large`:''].filter(Boolean).join(' ')||undefined}
      onFocus={()=>{setRaw(value===null ? raw : String(value));setEditing(true);}}
      onChange={event=>{const next=event.target.value;setRaw(next);onValueChange(parse(next));}}
      onBlur={()=>{const next=parse(raw);onValueChange(next);setEditing(false);}}/>
    {hint && <p id={`${id}-hint`} className="p50-note">{hint}</p>}
    {shownError && <p id={`${id}-error`} className="p50-error">{shownError}</p>}
    {large && <div id={`${id}-large`} className="p50-large" role="status">
      <p>{en?'This amount is unusually high. Is it correct? You may continue without confirming.':'Este importe es inusualmente elevado. ¿Es correcto? Puedes continuar sin confirmarlo.'}</p>
      <button type="button" onClick={()=>setConfirmed(value)}>{en?'Yes, this amount is correct':'Sí, el importe es correcto'}</button>
    </div>}
  </div>;
};
