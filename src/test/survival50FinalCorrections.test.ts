import {describe,it,expect} from 'vitest';
import {createDraft,toPlanInput} from '../survival50/questionnaire';
import {calculatePlan,EXPENSE_KEYS,READINESS_KEYS} from '../survival50/engine';
import {recommend} from '../survival50/analysis';
import {createReport} from '../survival50/report';
import {createPlanPdf} from '../survival50/pdf';
import {formatRunway} from '../survival50/money';
import {countText} from '../survival50/grammar';
import {coverageTerritory} from '../survival50/healthCoverage';

const fixture=()=>{
 const d=createDraft();d.profile={name:'EJEMPLO - DATOS FICTICIOS',age:'55',employment:'unemployed',dependents:'1',region:'FL'};
 d.income={primary:'5000',partner:'0',other:'500',dependence:'multiple'};
 const costs={housing:2000,food:600,utilities:250,communications:100,transport:300,insurance:300,medical:200,debtMinimums:200,other:50};
 for(const key of EXPENSE_KEYS)d.expenses[key]=String(costs[key]);d.resources.savings='8000';
 for(const key of READINESS_KEYS)d.readiness[key]='no';
 d.debts=[{id:'late',type:'creditCard',balance:'2000',minimum:'200',apr:'24',status:'late',minimumIncludedInEssentials:true,includedExpense:'debtMinimums'}];
 return d;
};
const date=new Date('2026-12-04T12:00:00Z');
describe('Final corrections: coverage priority and territory',()=>{
 it.each(['no','inProgress'] as const)('unemployed with coverage %s leads even arrears, zero expenses and reserve gaps',health=>{
  const d=fixture();d.readiness.healthCoverage=health;
  expect(recommend(d)[0]).toMatchObject({id:'healthCoverage',priority:'high',rule:'healthUrgent'});
  for(const lang of ['es','en'] as const){const r=createReport(d,lang,date);expect(r.actions[0]).toMatchObject({days:7,priority:'high',title:r.recommendations[0].title});expect(r.actions.map(a=>a.days)).toEqual([7,30,90,365]);}
  d.debts=[];for(const key of EXPENSE_KEYS)d.expenses[key]='0';expect(recommend(d)[0].id).toBe('healthCoverage');
 });
 it.each(['employed','selfEmployed','retired','other'])('%s does not receive the unemployment emergency rule',employment=>{
  const d=fixture();d.profile.employment=employment;
  expect(recommend(d).find(r=>r.id==='healthCoverage')?.rule).toBe('healthMissing');
  expect(recommend(d)[0].id).toBe('lateDebt');
 });
 it.each(['employed','unemployed'])('confirmed alternative for %s does not trigger coverage recommendation',employment=>{
  const d=fixture();d.profile.employment=employment;d.readiness.healthCoverage='yes';
  expect(recommend(d).some(r=>r.id==='healthCoverage')).toBe(false);
 });
 it.each(['PR','Puerto Rico','San Juan, PR','pr','VI','USVI','Islas Vírgenes de EE. UU.','U.S. Virgin Islands','GU','Guam','MP','CNMI','Northern Mariana Islands','Islas Marianas del Norte','AS','American Samoa','Samoa Americana','otro territorio'])('adapts territory input %s in ES/EN',region=>{
  expect(coverageTerritory(region)).not.toBeNull();const d=fixture();d.profile.region=region;
  for(const lang of ['es','en'] as const){
   const r=createReport(d,lang,date),rec=r.recommendations[0];expect(r.actions[0].days).toBe(7);
   expect(rec.description).toContain(lang==='es'?'autoridad sanitaria local':'local health authorities');
   expect(rec.description).toContain(lang==='es'?'No se presupone acceso al Marketplace federal':'Federal Marketplace access');
   expect(rec.description).not.toContain(lang==='es'?'normalmente debes solicitar cobertura dentro':'normally apply within');
   expect(rec.description).toContain('Medicaid/CHIP');
  }
 });
 it.each(['FL','Florida','Washington, DC','','Massachusetts','Kansas'])('does not misclassify %s as a territory',region=>expect(coverageTerritory(region)).toBeNull());
 it.each(['es','en'] as const)('shares deadline, options and no-guarantee wording with the %s PDF',lang=>{
  const r=createReport(fixture(),lang,date);const description=r.recommendations[0].description;
  for(const word of ['Marketplace','COBRA','Medicaid',lang==='es'?'pareja':'partner'])expect(description).toContain(word);
  expect(description).toContain(lang==='es'?'60 días posteriores':'60 days after');
  expect(description).toContain(lang==='es'?'puede permitir un período especial':'may allow a Special Enrollment Period');
  expect(description).toContain(lang==='es'?'No se garantiza elegibilidad, subsidios ni cobertura':'Eligibility, subsidies, and coverage are not guaranteed');
  expect(r.actions[0].description).toBe(description);
  const pdf=createPlanPdf(r).output();expect(pdf).toContain('60');expect(pdf).toContain('COBRA');
  expect(pdf).toContain(lang==='es'?'garantiza':'guaranteed.');
  expect(r.sources.some(s=>s.url==='https://www.healthcare.gov/have-job-based-coverage/if-you-lose-job-based-coverage/')).toBe(true);
 });
});
describe('Final corrections: shared grammar and unchanged calculations',()=>{
 it.each([
  [8000/3900,'es','2 meses y 1 día'],[8000/3900,'en','2 months and 1 day'],
  [1/30,'es','Aprox. 1 día'],[2/30,'es','Aprox. 2 días'],[1/30,'en','Approx. 1 day'],[2/30,'en','Approx. 2 days'],
  [1,'es','1 mes'],[2,'es','2 meses'],[1,'en','1 month'],[2,'en','2 months'],
  [1+1/30,'es','1 mes y 1 día'],[1+2/30,'en','1 month and 2 days'],
 ] as const)('formats %s in %s as %s',(n,lang,text)=>expect(formatRunway(n,lang)).toBe(text));
 it.each(['es','en'] as const)('uses singular/plural for debts, rates and dependents in %s',lang=>{
  const d=fixture();const one=createReport(d,lang,date);
  expect(one.allRecommendations.find(r=>r.id==='lateDebt')?.measure).toContain(lang==='es'?'1 deuda atrasada':'1 overdue debt');
  expect(one.allRecommendations.find(r=>r.id==='highRate')?.description).toContain(lang==='es'?'1 deuda alcanza':'1 debt meets');
  expect(one.actions[3].description).toContain(lang==='es'?'1 dependiente':'1 dependent');
  d.debts[0].apr='';
  const rates=createReport(d,lang,date).allRecommendations.find(r=>r.id==='rates')!;
  expect(rates.measure).toContain(lang==='es'?'1 tasa anual':'1 annual rate');
  expect(rates.description).toContain(lang==='es'?'1 deuda.':'1 debt has an unknown rate');
  d.debts.push({...d.debts[0],id:'second',minimum:'0'});d.profile.dependents='2';
  const two=createReport(d,lang,date);expect(two.allRecommendations.find(r=>r.id==='lateDebt')?.measure).toContain(lang==='es'?'2 deudas atrasadas':'2 overdue debts');
  expect(two.actions[3].description).toContain(lang==='es'?'2 dependientes':'2 dependents');
  expect(countText(0,'day',lang)).toBe(lang==='es'?'0 días':'0 days');
 });
 it('preserves all six requested financial outputs and full expense percentages',()=>{
  const d=fixture(),r=calculatePlan(toPlanInput(d));
  expect(r.scenarios[0]).toMatchObject({monthlyDeficit:3500,targetFund:21000,savingsGap:13000});
  expect(r.scenarios[0].runwayMonths).toBeCloseTo(2.2857142857142856,12);
  expect(r.scenarios[1].runwayMonths).toBe(8);expect(r.scenarios[2].runwayMonths).toBeCloseTo(2.051282051282051,12);
  const report=createReport(d,'es',date);expect(report.distribution.find(row=>row.key==='utilities')?.percentage).toBe(6.25);
  expect(report.distribution.reduce((n,row)=>n+row.percentage,0)).toBe(100);
  expect(report.ui.rounding).toContain('redondeo');expect(createPlanPdf(report).output()).toContain('redondeo');
 });
});
