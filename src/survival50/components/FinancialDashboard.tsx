import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Download,ShieldCheck,Wallet,TrendingDown,BriefcaseBusiness,Landmark} from 'lucide-react';
import type {Draft} from '../questionnaire';
import {createReport} from '../report';
import {formatRunway,formatUsd} from '../money';
import {EMPTY_SIMULATION} from '../analysis';
import {countText} from '../grammar';
import {MoneyInput} from './MoneyInput';
import {AnswerSummary} from './AnswerSummary';
import {useLanguage} from '../../context/LanguageContext';
type Props={draft:Draft;onEdit:(step:number)=>void};
export const FinancialDashboard:React.FC<Props>=({draft,onEdit})=>{
 const {lang}=useLanguage();
 const [generatedAt]=useState(()=>new Date());
 const [adjustments,setAdjustments]=useState<{expenseReduction:number|null;additionalIncome:number|null;monthlySavings:number|null}>(EMPTY_SIMULATION);
 const [downloading,setDownloading]=useState(false);const [pdfError,setPdfError]=useState(false);
 const headingRef=useRef<HTMLHeadingElement>(null);
 const report=useMemo(()=>createReport(draft,lang,generatedAt,{
  expenseReduction:adjustments.expenseReduction??0,additionalIncome:adjustments.additionalIncome??0,monthlySavings:adjustments.monthlySavings??0,
 }),[draft,lang,generatedAt,adjustments]);
 const {ui,t,result,simulation,distribution,debt}=report;
 const loss=result.scenarios[0],m=formatUsd;
 useEffect(()=>{headingRef.current?.focus({preventScroll:true});headingRef.current?.scrollIntoView({block:'start'});},[]);
 const invalidSim=Object.values(adjustments).some(v=>v===null)||
  (adjustments.monthlySavings??0)>simulation.maxMonthlySavings;
 const priority=(p:'high'|'medium'|'maintenance')=>p==='high'?ui.highPriority:p==='medium'?ui.mediumPriority:ui.maintenance;
 const pair=(label:string,value:React.ReactNode)=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>;
 const percent=(n:number)=>`${new Intl.NumberFormat(lang==='es'?'es-US':'en-US',{maximumFractionDigits:1}).format(n)}%`;
 const download=async()=>{setDownloading(true);setPdfError(false);try{
  const {createPlanPdf}=await import('../pdf');createPlanPdf(report).save('Mi_Plan_Financiero_50.pdf');
 }catch{setPdfError(true);}finally{setDownloading(false);}};
 const downloadButton=()=> <button className="p50-primary p50-download" type="button" onClick={download} disabled={downloading||invalidSim}>
  <Download aria-hidden="true" size={22}/>{downloading?ui.downloading:ui.download}</button>;
 return <div className="p50-dashboard">
  <header className="p50-dashboard-heading"><div className="p50-eyebrow"><ShieldCheck size={22} aria-hidden="true"/>PLAN 50+ · {ui.summary}</div>
   <h1 ref={headingRef} tabIndex={-1}>{ui.title}{report.name ? <span className="p50-name">{report.name}</span>:null}</h1>
   <p>{ui.generated} {report.date} · {t.privacy.split('.')[0]}.</p>
  </header>
  <section className="p50-panel p50-executive" aria-labelledby="p50-summary">
   <p className="p50-eyebrow">{ui.snapshot}</p><h2 id="p50-summary">{loss.covered?ui.covered:formatRunway(loss.runwayMonths,lang)}</h2>
   {!loss.covered && <p className={`p50-category p50-risk-${loss.category}`}>{t[loss.category!]}</p>}
   <p>{report.explanation}</p>
   {!loss.covered && <div className="p50-scale" role="meter" aria-label={ui.scale} aria-valuemin={0} aria-valuemax={12}
     aria-valuenow={Math.min(12,loss.runwayMonths!)} aria-valuetext={`${formatRunway(loss.runwayMonths,lang)}. ${t[loss.category!]}`}>
    <div className="p50-scale-track"><span className="p50-scale-marker" style={{left:`${Math.min(100,loss.runwayMonths!/12*100)}%`}}/></div>
    <div className="p50-scale-ticks">{[0,1,3,6,12].map(n=><span key={n} style={{left:`${n/12*100}%`}}>{n}{n===12?'+':''}</span>)}</div>
   </div>}
   <p className="p50-note">{ui.estimate}</p>
   <details className="p50-scale-legend"><summary>{t.categoryNote}</summary><ul>
    {(['veryHigh','high','initial','solid','resilient'] as const).map((key,i)=><li key={key}>{['<1','1–<3','3–<6','6–<12','12+'][i]} {i===0?ui.month.toLowerCase():t.months}: {t[key]}</li>)}
   </ul></details>
   {downloadButton()}{pdfError&&<p role="alert" className="p50-error">{ui.downloadError}</p>}
   <div className="p50-metrics">
    {[[t.liquid,m(result.liquidResources),Wallet],[t.essentials,m(result.essentialExpenses),Landmark],
      [t.remaining,m(result.remainingIncome),BriefcaseBusiness],[t.deficit,m(loss.monthlyDeficit),TrendingDown]].map(([label,value,Icon])=>{
       const MetricIcon=Icon as typeof Wallet;return <div className="p50-metric" key={String(label)}><MetricIcon size={24} aria-hidden="true"/>
       <span>{String(label)}</span><strong>{String(value)}</strong></div>;
      })}
   </div>
  </section>
  <section className="p50-panel" aria-labelledby="p50-distribution"><h2 id="p50-distribution">{ui.distribution}</h2>
   {result.essentialExpenses===0 ? <p>{ui.zeroExpenses}</p> : <>
    <div className="p50-expenses-chart" role="img" aria-label={distribution.map(row=>`${report.labels[row.key]}: ${m(row.amount)} (${percent(row.percentage)})`).join('; ')}>
     {distribution.filter(row=>row.amount>0).map(row=><div className="p50-chart-row" key={row.key}>
       <div><span>{report.labels[row.key]}</span><strong>{m(row.amount)} · {percent(row.percentage)}</strong></div>
       <div className="p50-bar-track"><div className="p50-bar" style={{width:`${row.percentage}%`}}/></div>
     </div>)}
    </div><p className="p50-note">{ui.rounding}</p><h3>{ui.topThree}</h3><ol>{report.topExpenses.map(row=><li key={row.key}>{report.labels[row.key]}: {m(row.amount)} / {ui.month.toLowerCase()}</li>)}</ol>
    <p className="p50-note">{ui.reviewAreas}</p></>}
  </section>
  <section className="p50-panel" aria-labelledby="p50-scenarios"><h2 id="p50-scenarios">{ui.scenarios}</h2><p className="p50-note">{ui.barNote}</p>
   {result.scenarios.map(s=><section className="p50-scenario" key={s.id} aria-labelledby={`scenario-${s.id}`}>
    <h3 id={`scenario-${s.id}`}>{t[s.id]}</h3><strong>{s.covered?ui.covered:formatRunway(s.runwayMonths,lang)}</strong>
    {!s.covered && <div className="p50-bar-track"><div className="p50-bar" style={{width:`${Math.min(s.runwayMonths!/12*100,100)}%`}}/></div>}
    <dl>{pair(t.available,m(s.availableIncome))}{pair(t.expenses,m(s.essentialExpenses))}{pair(t.deficit,m(s.monthlyDeficit))}
     {pair(`${t.target} (${countText(result.targetMonths,'month',lang)})`,m(s.targetFund))}{pair(t.gap,m(s.savingsGap))}</dl>
   </section>)}
  </section>
  <section className="p50-panel" aria-labelledby="p50-fund"><h2 id="p50-fund">{ui.fund}</h2><p>{countText(result.targetMonths,'month',lang)}</p>
   {loss.targetFund===0?<p>{ui.noFundNeeded}</p>:<><label htmlFor="p50-fund-progress">{ui.progress}: {percent(Math.min(100,result.liquidResources/loss.targetFund*100))}</label>
    <progress id="p50-fund-progress" value={Math.min(result.liquidResources,loss.targetFund)} max={loss.targetFund}/></>}
   <dl>{pair(ui.selectedGoal,m(loss.targetFund))}{pair(t.liquid,m(result.liquidResources))}{pair(t.gap,m(loss.savingsGap))}{pair(t.conservative,m(loss.conservativeFund))}</dl>
   <p className="p50-note">{ui.fundNote}</p>
  </section>
  <section className="p50-panel p50-simulator" aria-labelledby="p50-simulator"><h2 id="p50-simulator">{ui.simulator}</h2><p>{ui.simIntro}</p>
   <div className="p50-grid">{(['expenseReduction','additionalIncome','monthlySavings'] as const).map((key,i)=><MoneyInput key={key} id={`simulation.${key}`} label={ui[key]} value={adjustments[key]}
    onValueChange={value=>setAdjustments(s=>({...s,[key]:value}))} max={[simulation.maxReduction,simulation.maxAdditionalIncome,simulation.maxMonthlySavings][i]}
    highThreshold={50000} hint={`${lang==='es'?'Máximo':'Maximum'}: ${m([simulation.maxReduction,simulation.maxAdditionalIncome,simulation.maxMonthlySavings][i])}`}/>)}</div>
   <p className="p50-note">{ui.simLimits}</p><p className="p50-note">{ui.simAssumptions}</p>
   {simulation.savingsExceedSurplus && <p role="status" className="p50-warning">{ui.savingsWarning} ({m(simulation.declaredSurplus)}/ {ui.month.toLowerCase()})</p>}
   <div aria-live="polite" aria-atomic="true"><dl>{pair(t.deficit,m(simulation.monthlyDeficit))}{pair(t.runway,formatRunway(simulation.runwayMonths,lang))}
    {pair(t.target,m(simulation.targetFund))}{pair(t.gap,m(simulation.savingsGap))}
    {pair(ui.timeToGoal,simulation.monthsToGoal===null?ui.noContribution:simulation.monthsToGoal===0?ui.goalMet:countText(simulation.monthsToGoal,'month',lang))}</dl></div>
   <button type="button" onClick={()=>setAdjustments({...EMPTY_SIMULATION})}>{ui.resetSim}</button>
  </section>
  <section className="p50-panel" aria-labelledby="p50-debts"><h2 id="p50-debts">{ui.debts}</h2>
   <dl>{pair(ui.balance,m(debt.totalBalance))}{pair(ui.minimums,m(debt.totalMinimum))}{pair(ui.late,debt.late.length)}{pair(ui.high,debt.high.length)}{pair(ui.unknown,debt.unknown.length)}</dl>
   <p className="p50-note">{ui.debtRule}</p>
   {debt.totalBalance===0?<p>{ui.noDebts}</p>:<div className="p50-grid">
    <div><h3>{ui.avalanche}</h3><p>{ui.avalancheText}</p>{debt.avalanche[0]&&<p className="p50-note">{ui.firstCandidate}: {t[debt.avalanche[0].type as keyof typeof t]} ({debt.avalanche[0].apr}% APR)</p>}</div>
    <div><h3>{ui.snowball}</h3><p>{ui.snowballText}</p>{debt.snowball[0]&&<p className="p50-note">{ui.firstCandidate}: {t[debt.snowball[0].type as keyof typeof t]} ({m(debt.snowball[0].balance)})</p>}</div>
   </div>}<p className="p50-note">{ui.debtSafety}</p>
  </section>
  <section className="p50-panel" aria-labelledby="p50-readiness"><h2 id="p50-readiness">{ui.readiness}</h2>
   <ul className="p50-readiness">{report.readiness.map(row=><li key={row.key}><span>{row.label}</span><strong className={row.value==='yes'?'p50-ready':'p50-pending'}>{row.status}</strong></li>)}</ul>
  </section>
  <section className="p50-panel" aria-labelledby="p50-recommendations"><h2 id="p50-recommendations">{ui.recommendations}</h2>
   <ol className="p50-recommendations">{report.recommendations.map(rec=><li key={rec.id}><span className="p50-priority">{priority(rec.priority)}</span><h3>{rec.title}</h3>
     <p>{rec.description}</p><p className="p50-note">{ui.reason}: {rec.reason}</p></li>)}</ol><p className="p50-note">{ui.rules}</p>
  </section>
  <section className="p50-panel" aria-labelledby="p50-action"><h2 id="p50-action">{ui.actionPlan}</h2><div className="p50-action-grid">
   {report.actions.map(action=><article key={action.days}><span className="p50-horizon">{countText(action.days,'day',lang)}</span><h3>{action.title}</h3>
    <p>{action.description}</p><p><strong>{ui.measurable}:</strong> {action.measure}</p><p className="p50-note">{ui.priority}: {priority(action.priority)}</p></article>)}
   </div></section>
  <AnswerSummary draft={draft} onEdit={onEdit}/>
  <section className="p50-panel"><h2>{ui.assumptions}</h2><p className="p50-note">{ui.assumptionsText}</p><p className="p50-note">{ui.disclaimer}</p>
   <h3>{ui.sources}</h3><ul>{report.sources.map(source=><li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a></li>)}</ul>
   {downloadButton()}
  </section>
 </div>;
};
