import React, {useEffect, useRef, useState} from 'react';
import {useLanguage} from '../../context/LanguageContext';
import {getSurvival50Copy} from '../i18n';
import {getQuestionnaireCopy} from '../questionnaireCopy';
import {calculateDraft, createDraft, validateStep} from '../questionnaire';
import type {Draft, Errors, DebtDraft} from '../questionnaire';
import {EXPENSE_KEYS, READINESS_KEYS, FinancialInputError, MAX_MONEY} from '../engine';
import type {PlanResult} from '../engine';
import {MoneyInput} from './MoneyInput';
import {FinancialDashboard} from './FinancialDashboard';
import {AnswerSummary} from './AnswerSummary';
import {parseMoney} from '../questionnaire';
import '../questionnaire.css';

type Props = {onBackToOverview: () => void};
export const SurvivalQuestionnaire: React.FC<Props> = ({onBackToOverview}) => {
  const {lang}=useLanguage();
  const t=getQuestionnaireCopy(lang);
  const steps=getSurvival50Copy(lang).questionnairePreview.steps;
  const [draft,setDraft]=useState<Draft>(createDraft);
  const [step,setStep]=useState(0);
  const [errors,setErrors]=useState<Errors>({});
  const [result,setResult]=useState<PlanResult|null>(null);
  const [reset,setReset]=useState(false);
  const titleRef=useRef<HTMLHeadingElement>(null);
  const errorRef=useRef<HTMLDivElement>(null);
  const nextDebtId=useRef(1);
  useEffect(() => {
    if (!reset) titleRef.current?.focus();
  },[step,result,reset]);
  useEffect(() => {if (Object.keys(errors).length) errorRef.current?.focus();},[errors]);
  const update=(group:'profile'|'income'|'expenses'|'resources'|'readiness',key:string,value:string|boolean) => {
    setDraft(previous=>({...previous,[group]:{...previous[group],[key]:value}}));
  };
  const updateDebt=(id:string,key:keyof DebtDraft,value:string|boolean) => {
    setDraft(previous=>({...previous,debts:previous.debts.map(row=>row.id===id ? {...row,[key]:value} : row)}));
  };
  const errorFor=(id:string) => errors[id] ? <p id={`${id}-error`} className="p50-error">{t[errors[id]]}</p> : null;
  const field=(id:string,label:string,value:string,onChange:(value:string)=>void,
    kind:'money'|'integer'|'text'|'rate'='money',min=0,max=MAX_MONEY) => kind==='money' ? <MoneyInput key={id} id={id} label={label} value={parseMoney(value)} onValueChange={n=>onChange(n===null?'invalid':String(n))} error={errors[id]?t[errors[id]]:undefined} highThreshold={id.startsWith('resources.')||id.endsWith('.balance') ? 1000000 : 50000} hint={id==='resources.emergency' ? (lang==='es'?'Reserva líquida adicional que no está incluida en los ahorros. Ej.: $2,000.00 en otra reserva.':'Additional liquid reserve not included in savings. E.g. $2,000.00 in a separate reserve.') : id==='resources.severance' ? (lang==='es'?'Solo el importe neto confirmado y ya accesible; no una promesa o pago futuro.':'Only confirmed net money already available, not an expected future payment.') : undefined}/> : <div key={id}>
    <label htmlFor={id}>{label}</label>
    <div>
      <input id={id} name={id} type={kind==='text' ? 'text' : 'number'} value={value}
        inputMode={kind==='integer' ? 'numeric' : kind==='text' ? 'text' : 'decimal'}
        min={kind==='text' ? undefined : min} max={kind==='text' ? undefined : max}
        step={kind==='integer' ? 1 : kind==='text' ? undefined : '0.01'}
        maxLength={kind==='text' ? 80 : undefined} autoComplete="off"
        aria-required={kind!=='text' && kind!=='rate'}
        aria-invalid={Boolean(errors[id])} aria-describedby={errors[id] ? `${id}-error` : undefined}
        onChange={event=>onChange(event.target.value)}/>
    </div>{errorFor(id)}
  </div>;
  const select=(id:string,label:string,value:string,onChange:(value:string)=>void,options:[string,string][]) => <div key={id}>
    <label htmlFor={id}>{label}</label>
    <select id={id} name={id} value={value} onChange={event=>onChange(event.target.value)}
      aria-required="true"
      aria-invalid={Boolean(errors[id])} aria-describedby={errors[id] ? `${id}-error` : undefined}>
      <option value="">{t.choose}</option>
      {options.map(([key,text])=><option key={key} value={key}>{text}</option>)}
    </select>{errorFor(id)}
  </div>;
  const check=(id:string,label:string,checked:boolean,onChange:(value:boolean)=>void) => <label className="p50-check" htmlFor={id}>
    <input type="checkbox" id={id} checked={checked} onChange={event=>onChange(event.target.checked)}/><span>{label}</span>
  </label>;
  const submit=(event:React.FormEvent) => {
    event.preventDefault();
    const found=validateStep(draft,step); setErrors(found);
    if (Object.keys(found).length) return;
    if (step<5) setStep(step+1);
    else {
      try {setResult(calculateDraft(draft));}
      catch (error) {setErrors({[error instanceof FinancialInputError ? error.field : 'form']:
        error instanceof FinancialInputError && error.code==='debtCoverage' ? 'debtCoverage' : 'range'});}
    }
  };
  const expenseLabels={housing:t.housing,food:t.food,utilities:t.utilities,communications:t.communications,
    transport:t.transport,insurance:t.insurance,medical:t.medical,debtMinimums:t.debtMinimums,other:t.otherExpense};
  return <section className="plan50-wizard" aria-label={t.title} data-private="true">
    <div className="p50-actions">
      <button type="button" onClick={onBackToOverview}>{t.overview}</button>
      <button type="button" onClick={()=>setReset(true)}>{t.reset}</button>
    </div>
    <p className="p50-note">{t.privacy}</p>
    {reset && <div className="p50-panel" role="alertdialog" aria-modal="false" aria-labelledby="p50-reset-title" aria-describedby="p50-reset-text">
      <h2 id="p50-reset-title">{t.resetTitle}</h2><p id="p50-reset-text">{t.resetText}</p>
      <div className="p50-actions">
        <button type="button" onClick={()=>setReset(false)} autoFocus>{t.cancel}</button>
        <button className="p50-primary" type="button" onClick={()=>{setDraft(createDraft());setStep(0);setErrors({});setResult(null);setReset(false);}}>{t.erase}</button>
      </div>
    </div>}
    {!reset && (result ? <FinancialDashboard draft={draft} onEdit={target=>{setResult(null);setStep(target);setErrors({});}}/> : <form className="p50-panel" noValidate autoComplete="off" onSubmit={submit}>
      <div className="p50-progress-meta">
        <span>{t.step} {step+1} {t.of} 6</span>
        <span>{Math.round(((step + 1) / 6) * 100)}%</span>
      </div>
      <div
        className="p50-progress-track"
        role="progressbar"
        aria-valuenow={step + 1}
        aria-valuemin={1}
        aria-valuemax={6}
        aria-label={`${t.step} ${step+1} ${t.of} 6`}
      >
        <div
          className="p50-progress-fill"
          style={{ width: `${((step + 1) / 6) * 100}%` }}
        />
      </div>
      <h1 ref={titleRef} tabIndex={-1}>{steps[step].title}</h1>
      {Object.keys(errors).length>0 && <div className="p50-error-summary" role="alert" tabIndex={-1} ref={errorRef}>
        <p>{t.errors}</p>{errors.debtCoverage && <p>{t.debtCoverage}</p>}
      </div>}
      {[1,2].includes(step) && <p className="p50-note">{t.zero}</p>}
      {step===3 && <p className="p50-note">{lang==='es'?'Recursos líquidos totales disponibles hoy, no importes mensuales. Ej.: $10,000.00 ahorrados en total.':'Total liquid resources available today, not monthly amounts. E.g. $10,000.00 saved in total.'}</p>}
      {step===0 && <div className="p50-grid">
        {field('profile.name',t.name,draft.profile.name,v=>update('profile','name',v),'text')}
        {field('profile.age',t.age,draft.profile.age,v=>update('profile','age',v),'integer',18,120)}
        {select('profile.employment',t.employment,draft.profile.employment,v=>update('profile','employment',v),
          ['employed','selfEmployed','unemployed','retired','other'].map(key=>[key,t[key as keyof typeof t]]))}
        {field('profile.dependents',t.dependents,draft.profile.dependents,v=>update('profile','dependents',v),'integer',0,50)}
        {field('profile.region',t.region,draft.profile.region,v=>update('profile','region',v),'text')}
      </div>}
      {step===1 && <div className="p50-grid">
        {field('income.primary',t.primary,draft.income.primary,v=>update('income','primary',v))}
        {field('income.partner',t.partner,draft.income.partner,v=>update('income','partner',v))}
        {field('income.other',t.otherIncome,draft.income.other,v=>update('income','other',v))}
        {select('income.dependence',t.dependence,draft.income.dependence,v=>update('income','dependence',v),[['single',t.single],['multiple',t.multiple]])}
      </div>}
      {step===2 && <><p className="p50-note">{t.expenseNote}</p><div className="p50-grid">
        {EXPENSE_KEYS.map(key=>field(`expenses.${key}`,expenseLabels[key],draft.expenses[key],v=>update('expenses',key,v)))}
      </div></>}
      {step===3 && <><p className="p50-note">{t.resourceNote}</p><div className="p50-grid">
        {field('resources.savings',t.savings,draft.resources.savings,v=>update('resources','savings',v))}
        {field('resources.other',t.otherResources,draft.resources.other,v=>update('resources','other',v))}
      </div>
        {check('resources.emergencyIncluded',t.emergencyIncluded,draft.resources.emergencyIncluded,v=>update('resources','emergencyIncluded',v))}
        {!draft.resources.emergencyIncluded && field('resources.emergency',t.emergency,draft.resources.emergency,v=>update('resources','emergency',v))}
        {check('resources.severanceConfirmed',t.severanceConfirmed,draft.resources.severanceConfirmed,v=>update('resources','severanceConfirmed',v))}
        {draft.resources.severanceConfirmed && field('resources.severance',t.severance,draft.resources.severance,v=>update('resources','severance',v))}
        <div className="p50-grid">{select('targetMonths',t.targetMonths,draft.targetMonths,v=>setDraft(d=>({...d,targetMonths:v})),
          [3,6,12,24].map(n=>[String(n),`${n} ${t.months}`]))}</div>
      </>}
      {step===4 && <><p className="p50-note">{t.debtNote}</p>
        {!draft.debts.length && <p className="p50-note">{t.noDebt}</p>}
        {draft.debts.map((row,index)=><fieldset className="p50-debt" key={row.id}>
          <legend>{t.debt} {index+1}</legend>
          <div className="p50-grid">
            {select(`debt.${row.id}.type`,t.debtType,row.type,v=>updateDebt(row.id,'type',v),
              ['creditCard','personal','auto','student','mortgage','other'].map(key=>[key,t[key as keyof typeof t]]))}
            {field(`debt.${row.id}.balance`,t.balance,row.balance,v=>updateDebt(row.id,'balance',v))}
            {field(`debt.${row.id}.apr`,t.apr,row.apr,v=>updateDebt(row.id,'apr',v),'rate',0,1000)}
            {field(`debt.${row.id}.minimum`,t.minimum,row.minimum,v=>updateDebt(row.id,'minimum',v))}
            {select(`debt.${row.id}.status`,t.paymentStatus,row.status,v=>updateDebt(row.id,'status',v),
              ['current','late','paused'].map(key=>[key,t[key as keyof typeof t]]))}
          </div>
          {check(`debt.${row.id}.included`,t.included,row.minimumIncludedInEssentials,v=>updateDebt(row.id,'minimumIncludedInEssentials',v))}
          {row.minimumIncludedInEssentials && select(`debt.${row.id}.includedExpense`,t.includedExpense,
            row.includedExpense ?? 'debtMinimums',v=>updateDebt(row.id,'includedExpense',v),
            EXPENSE_KEYS.map(key=>[key,expenseLabels[key]]))}
          <button type="button" aria-label={`${t.removeDebt} ${index+1}`} onClick={()=>setDraft(d=>({...d,debts:d.debts.filter(r=>r.id!==row.id)}))}>{t.removeDebt}</button>
        </fieldset>)}
        <button type="button" disabled={draft.debts.length>=100} onClick={()=>{
          const id=String(nextDebtId.current++);
          setDraft(d=>({...d,debts:[...d.debts,{id,type:'',balance:'0',apr:'',minimum:'0',status:'',minimumIncludedInEssentials:false}]}));
        }}>{t.addDebt}</button>
      </>}
      {step===5 && <><AnswerSummary draft={draft} onEdit={target=>{setStep(target);setErrors({});}}/><p className="p50-note">{t.readinessNote}</p><div className="p50-grid">
        {READINESS_KEYS.map(key=>select(`readiness.${key}`,t[key],draft.readiness[key],v=>update('readiness',key,v),
          [['yes',t.yes],['inProgress',t.inProgress],['no',t.no]]))}
      </div></>}
      <div className="p50-actions">
        {step>0 && <button type="button" onClick={()=>{setErrors({});setStep(step-1);}}>{t.back}</button>}
        <button type="submit" className="p50-primary">{step===5 ? t.finish : t.next}</button>
      </div>
    </form>)}
  </section>;
};
