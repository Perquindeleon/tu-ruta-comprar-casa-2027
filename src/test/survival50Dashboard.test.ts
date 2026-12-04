import {describe,it,expect} from 'vitest';
import {mkdirSync,writeFileSync} from 'node:fs';
import {formatUsd,parseUsdInput,formatRunway} from '../survival50/money';
import {analyzeDebts,EMPTY_SIMULATION,recommend,simulate,expenseDistribution} from '../survival50/analysis';
import {createDraft,toPlanInput} from '../survival50/questionnaire';
import {createReport} from '../survival50/report';
import {createPlanPdf} from '../survival50/pdf';
import {calculatePlan,classifyRunway,EXPENSE_KEYS,READINESS_KEYS} from '../survival50/engine';
const fixture=()=>{
 const d=createDraft();d.profile={name:'Ana Ejemplo',age:'55',employment:'employed',dependents:'2',region:'FL'};
 d.income={primary:'4000',partner:'500',other:'0',dependence:'multiple'};
 const costs={housing:2000,food:500,utilities:200,communications:100,transport:300,insurance:150,medical:100,debtMinimums:100,other:50};
 for(const key of EXPENSE_KEYS)d.expenses[key]=String(costs[key]);
 d.resources.savings='10000';for(const key of READINESS_KEYS)d.readiness[key]='no';
 d.debts=[{id:'one',type:'creditCard',balance:'3000',minimum:'100',apr:'24.99',status:'late',minimumIncludedInEssentials:true,includedExpense:'debtMinimums'}];
 return d;
};
describe('USD input and presentation',()=>{
 it.each([['1000',1000],['$1,000.00',1000],['USD $1,234.56',1234.56],['0.01',0.01],['.50',0.5],['',0],['  ',0],['1000.',1000]])('parses %s as %s',(raw,value)=>expect(parseUsdInput(raw as string)).toBe(value));
 it.each(['-1','($1.00)','NaN','Infinity','1,00','1,234.567','$-1','1e3','1.234,56','1000000001'])('rejects %s',value=>expect(parseUsdInput(value)).toBe(null));
 it.each([0,0.01,999.99,1000,123456.78,1000000000])('format round-trip preserves numeric value %s',n=>{
  expect(parseUsdInput(formatUsd(n))).toBe(n);expect(formatUsd(n)).toMatch(/\.\d{2}$/);
 });
 it('can require a nonempty value',()=>expect(parseUsdInput('',false)).toBe(null));
 it('starts monetary answers at zero while retaining optional profile fields',()=>{
  const d=createDraft();expect(d.income.primary).toBe('0');expect(d.resources.savings).toBe('0');expect(formatUsd(Number(d.expenses.food))).toBe('$0.00');expect(d.profile.name).toBe('');
 });
 it('shows short runway in days, not tiny decimal months',()=>{
  expect(formatRunway(0.01,'es')).toBe('Menos de un día');expect(formatRunway(0,'en')).toBe('Less than one day');
  expect(formatRunway(0.5,'es')).toBe('Aprox. 15 días');expect(formatRunway(3+1/3,'es')).toBe('3 meses y 10 días');
  expect(formatRunway(null,'es')).not.toContain('Infinity');
 });
 it('uses unrounded classification at every boundary',()=>{
  expect(classifyRunway(0.999999)).toBe('veryHigh');expect(classifyRunway(2.999999)).toBe('high');
  expect(classifyRunway(5.999999)).toBe('initial');expect(classifyRunway(11.999999)).toBe('solid');
 });
 it.each([[99.99,'veryHigh'],[299.99,'high'],[599.99,'initial'],[1199.99,'solid']] as const)('engine classifies $%s of reserves before presentation rounding',(savings,category)=>{
  const d=fixture();d.debts=[];for(const k of EXPENSE_KEYS)d.expenses[k]='0';d.expenses.housing='100';
  d.income.partner='0';d.income.other='0';d.resources.savings=String(savings);
  expect(calculatePlan(toPlanInput(d)).scenarios[0].category).toBe(category);
 });
});
describe('Simulation and deterministic recommendations',()=>{
 it('changes expenses and additional income once, without spending savings twice',()=>{
  const d=fixture(),input=toPlanInput(d),before=JSON.stringify(input);
  const sim=simulate(input,{expenseReduction:500,additionalIncome:500,monthlySavings:1000});
  expect(sim).toMatchObject({essentialExpenses:3000,availableIncome:1000,monthlyDeficit:2000,runwayMonths:5,targetFund:12000,savingsGap:2000,monthsToGoal:2});
  expect(JSON.stringify(input)).toBe(before);expect(calculatePlan(input).liquidResources).toBe(10000);
 });
 it('bounds every adjustment against declared conditions',()=>{
  const input=toPlanInput(fixture());const sim=simulate(input,{expenseReduction:9999,additionalIncome:9999,monthlySavings:9999});
  expect(sim.essentialExpenses).toBe(0);expect(sim.additionalIncome).toBe(4000);expect(sim.monthlySavings).toBe(8500);
  expect(sim.monthlyDeficit).toBe(0);expect(sim.runwayMonths).toBe(null);expect(sim.monthsToGoal).toBe(0);
 });
 it('warns when savings exceed declared surplus; does not assume feasibility',()=>{
  const input=toPlanInput(fixture());expect(simulate(input,{...EMPTY_SIMULATION,monthlySavings:1001})).toMatchObject({declaredSurplus:1000,savingsExceedSurplus:true});
 });
 it('does not invent a timeline with no savings',()=>expect(simulate(toPlanInput(fixture()),EMPTY_SIMULATION).monthsToGoal).toBe(null));
 it.each([-1,NaN,Infinity,0.001])('rejects invalid simulator amounts %s',value=>expect(()=>simulate(toPlanInput(fixture()),{...EMPTY_SIMULATION,monthlySavings:value})).toThrow());
 it('handles zero expenses without percentages or Infinity errors',()=>{
  const d=fixture();d.debts=[];for(const k of EXPENSE_KEYS)d.expenses[k]='0';
  expect(expenseDistribution(toPlanInput(d)).every(row=>row.percentage===0)).toBe(true);
  expect(calculatePlan(toPlanInput(d)).scenarios.every(row=>row.covered&&row.runwayMonths===null)).toBe(true);
  expect(recommend(d)[0].id).toBe('verifyExpenses');
 });
 it('preserves housing and vehicle minimums already counted in their categories',()=>{
  const d=fixture();d.debts=[{id:'h',type:'mortgage',balance:'200000',minimum:'1500',apr:'6',status:'current',minimumIncludedInEssentials:true,includedExpense:'housing'},
   {id:'v',type:'auto',balance:'10000',minimum:'200',apr:'',status:'current',minimumIncludedInEssentials:true,includedExpense:'transport'}];
  const input=toPlanInput(d);expect(calculatePlan(input).essentialExpenses).toBe(3500);expect(analyzeDebts(input).unknown).toHaveLength(1);
 });
 it('uses an explicit APR threshold and excludes unknown rates from avalanche ordering',()=>{
  const d=fixture();d.debts[0].apr='20';expect(analyzeDebts(toPlanInput(d)).high).toHaveLength(1);
  d.debts[0].apr='19.99';expect(analyzeDebts(toPlanInput(d)).high).toHaveLength(0);
  d.debts[0].apr='';expect(analyzeDebts(toPlanInput(d)).avalanche).toEqual([]);
 });
 it('priorities change with the answers and remain deterministic',()=>{
  const d=fixture(),risky=recommend(d).slice(0,3);expect(risky[0].id).toBe('lateDebt');
  expect(recommend(d)).toEqual(recommend(d));
  d.debts=[];d.resources.savings='50000';for(const k of READINESS_KEYS)d.readiness[k]='yes';
  const prepared=recommend(d);expect(prepared.length).toBeGreaterThanOrEqual(3);expect(prepared.map(r=>r.id)).not.toContain('lateDebt');
  expect(prepared.slice(0,3)).not.toEqual(risky);
 });
 it('always builds three priorities, including prepared households with a continuing deficit',()=>{
  const d=fixture();d.debts=[];d.resources.savings='50000';for(const k of READINESS_KEYS)d.readiness[k]='yes';
  expect(createReport(d,'en',new Date('2026-12-03T12:00:00Z')).recommendations).toHaveLength(3);
 });
});
describe('Local financial report and real PDF generation',()=>{
 it.each(['es','en'] as const)('produces a readable %s sample from the same report as the dashboard',lang=>{
  const report=createReport(fixture(),lang,new Date('2026-12-03T12:00:00Z'),{expenseReduction:500,additionalIncome:500,monthlySavings:1500},true);
  expect(report.result.scenarios[0]).toMatchObject({monthlyDeficit:3000,targetFund:18000,savingsGap:8000});
  expect(report.simulation.monthlyDeficit).toBe(2000);expect(report.recommendations).toHaveLength(3);expect(report.actions.map(a=>a.days)).toEqual([7,30,90,365]);
  const pdf=createPlanPdf(report),text=pdf.output();
  expect(text.startsWith('%PDF-')).toBe(true);expect(text).toContain('$18,000.00');expect(text).toContain('$8,000.00');expect(text).toContain('$2,000.00');
  expect(text).toContain(lang==='es'?'DATOS FICTICIOS':'FICTIONAL DATA');
  expect(pdf.getNumberOfPages()).toBeGreaterThanOrEqual(4);expect(pdf.getNumberOfPages()).toBeLessThan(12);
  mkdirSync('output/pdf',{recursive:true});writeFileSync(lang==='es'?'output/pdf/Mi_Plan_Financiero_50_Ejemplo.pdf':'output/pdf/My_Financial_Plan_50_Example_EN.pdf',Buffer.from(pdf.output('arraybuffer')));
 });
 it('paginates a long debt list instead of dropping rows',()=>{
  const d=fixture();d.debts=Array.from({length:100},(_,i)=>({id:String(i),type:'personal',balance:'1000',minimum:'1',apr:'',status:'current',minimumIncludedInEssentials:true,includedExpense:'debtMinimums'}));
  const pdf=createPlanPdf(createReport(d,'es',new Date('2026-12-03T12:00:00Z')));
  expect(pdf.getNumberOfPages()).toBeGreaterThan(6);expect(pdf.output()).toContain('$100,000.00');
 });
});
