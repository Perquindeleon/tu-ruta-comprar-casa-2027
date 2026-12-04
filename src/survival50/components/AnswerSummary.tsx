import React from 'react';
import type {Draft} from '../questionnaire';
import {answerSummary} from '../summary';
import {useLanguage} from '../../context/LanguageContext';
import {dashboardCopy} from '../dashboardCopy';
export const AnswerSummary:React.FC<{draft:Draft;onEdit:(step:number)=>void}>=({draft,onEdit})=>{
 const {lang}=useLanguage(),ui=dashboardCopy(lang);
 return <details className="p50-panel p50-answer-summary"><summary>{ui.inputs}</summary>
  {answerSummary(draft,lang).map(group=><section key={group.step}>
    <div className="p50-section-head"><h3>{group.title}</h3><button type="button" onClick={()=>onEdit(group.step)} aria-label={`${ui.edit}: ${group.title}`}>{ui.edit}</button></div>
    <dl>{group.rows.map(([label,value],i)=><div key={i}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </section>)}
 </details>;
};
