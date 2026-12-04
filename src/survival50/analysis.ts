import {calculatePlan,EXPENSE_KEYS,READINESS_KEYS,MAX_MONEY,classifyRunway} from './engine';
import type {PlanInput} from './engine';
import {toPlanInput} from './questionnaire';
import type {Draft} from './questionnaire';
import {needsImmediateCoverage} from './healthCoverage';
export const HIGH_APR=20; // Internal educational threshold, not an official standard.
export type SimulationInput={expenseReduction:number;additionalIncome:number;monthlySavings:number};
export const EMPTY_SIMULATION:SimulationInput={expenseReduction:0,additionalIncome:0,monthlySavings:0};
const cent=(n:number)=>{
  if(!Number.isFinite(n)||n<0||n>MAX_MONEY||Math.abs(n*100-Math.round(n*100))>0.0001)throw new RangeError('Invalid money');
  return Math.round(n*100);
};
export function simulate(input:PlanInput,adjustments:SimulationInput){
  const base=calculatePlan(input);
  const reduction=Math.min(cent(adjustments.expenseReduction),Math.round(base.essentialExpenses*100));
  const extraCap=Math.max(input.income.primary,base.essentialExpenses);
  const extra=Math.min(cent(adjustments.additionalIncome),Math.round(extraCap*100));
  const presentIncome=Math.round((input.income.primary+base.remainingIncome)*100);
  const savingsCap=presentIncome+extra;
  const savings=Math.min(cent(adjustments.monthlySavings),savingsCap);
  const expenses=Math.round(base.essentialExpenses*100)-reduction;
  const income=Math.round(base.remainingIncome*100)+extra;
  const deficit=Math.max(0,expenses-income);
  const resources=Math.round(base.liquidResources*100);
  const target=deficit*input.targetMonths;
  const gap=Math.max(0,target-resources);
  const declaredSurplus=Math.max(0,presentIncome-Math.round(base.essentialExpenses*100));
  return {expenseReduction:reduction/100,additionalIncome:extra/100,monthlySavings:savings/100,
    maxReduction:base.essentialExpenses,maxAdditionalIncome:extraCap,maxMonthlySavings:savingsCap/100,
    essentialExpenses:expenses/100,availableIncome:income/100,monthlyDeficit:deficit/100,
    runwayMonths:deficit===0?null:resources/deficit,targetFund:target/100,savingsGap:gap/100,
    conservativeFund:expenses*input.targetMonths/100,
    monthsToGoal:gap===0?0:savings===0?null:Math.ceil(gap/savings),
    declaredSurplus:declaredSurplus/100,savingsExceedSurplus:savings>declaredSurplus,
    category:deficit===0?null:classifyRunway(resources/deficit)};
}
export function expenseDistribution(input:PlanInput){
  const result=calculatePlan(input);
  return EXPENSE_KEYS.map(key=>({key,amount:Math.round((input.expenses[key]+(key==='debtMinimums'?result.addedDebtMinimums:0))*100)/100,
    percentage:result.essentialExpenses===0?0:(input.expenses[key]+(key==='debtMinimums'?result.addedDebtMinimums:0))/result.essentialExpenses*100}));
}
export function analyzeDebts(input:PlanInput){
  calculatePlan(input);
  const active=input.debts.filter(d=>d.balance>0);
  return {totalBalance:input.debts.reduce((n,d)=>n+Math.round(d.balance*100),0)/100,
    totalMinimum:input.debts.reduce((n,d)=>n+Math.round(d.minimum*100),0)/100,
    late:active.filter(d=>d.status==='late'),high:active.filter(d=>d.apr!==null&&d.apr>=HIGH_APR),
    unknown:active.filter(d=>d.apr===null),
    avalanche:active.filter(d=>d.apr!==null).sort((a,b)=>b.apr!-a.apr!||a.id.localeCompare(b.id)),
    snowball:[...active].sort((a,b)=>a.balance-b.balance||a.id.localeCompare(b.id))};
}
export type RecommendationId='verifyExpenses'|'lateDebt'|'healthCoverage'|'reserve'|'income'|'rates'|'highRate'|'resume'|'skills'|'technology'|'extraIncome'|'jobSearch'|'maintain'|'stressTest'|'annual';
export type Recommendation={id:RecommendationId;score:number;priority:'high'|'medium'|'maintenance';rule:string};
export function recommend(draft:Draft):Recommendation[]{
  const input=toPlanInput(draft),result=calculatePlan(input),loss=result.scenarios[0],debt=analyzeDebts(input);
  const out:Recommendation[]=[];
  const add=(id:RecommendationId,score:number,rule:string)=>out.push({id,score,priority:score>=80?'high':score>=50?'medium':'maintenance',rule});
  if(result.essentialExpenses===0)add('verifyExpenses',110,'expensesZero');
  if(debt.late.length)add('lateDebt',105,'lateDebt');
  if(loss.savingsGap>0)add('reserve',loss.runwayMonths!==null&&loss.runwayMonths<3?100:80,'fundGap');
  // Urgent coverage leads the three priorities and therefore the 7-day action.
  if(needsImmediateCoverage(draft))add('healthCoverage',120,'healthUrgent');
  else if(draft.readiness.healthCoverage!=='yes')add('healthCoverage',draft.readiness.healthCoverage==='no'?96:65,'healthMissing');
  if(loss.monthlyDeficit>0)add('income',result.remainingIncome===0?94:60,'noContinuingIncome');
  if(debt.high.length)add('highRate',85,'aprThreshold');
  if(debt.unknown.length)add('rates',82,'unknownRates');
  for(const key of READINESS_KEYS){
    if(key==='healthCoverage'||draft.readiness[key]==='yes')continue;
    if(draft.profile.employment==='retired'&&loss.covered)continue;
    add(key,draft.readiness[key]==='no'?74:54,'readinessIncomplete');
  }
  if(loss.covered)add('maintain',48,'incomeCoversExpenses');
  if(loss.savingsGap===0)add('stressTest',42,'targetMet');
  add('annual',30,'annualReview');
  return out.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
}
