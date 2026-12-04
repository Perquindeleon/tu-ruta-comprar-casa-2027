import type {Language} from '../types';
import type {Draft} from './questionnaire';
import {parseMoney} from './questionnaire';
import {EXPENSE_KEYS,READINESS_KEYS} from './engine';
import {getQuestionnaireCopy} from './questionnaireCopy';
import {getSurvival50Copy} from './i18n';
import {formatUsd} from './money';
export function answerSummary(d:Draft,lang:Language){
  const t=getQuestionnaireCopy(lang),titles=getSurvival50Copy(lang).questionnairePreview.steps;
  const yes=(v:boolean)=>v?t.yes:t.no;
  const m=(v:string)=>formatUsd(parseMoney(v)??0);
  const expenseLabels={housing:t.housing,food:t.food,utilities:t.utilities,communications:t.communications,transport:t.transport,insurance:t.insurance,medical:t.medical,debtMinimums:t.debtMinimums,other:t.otherExpense};
  const rows:[string,string][][]=[
    [[t.name,d.profile.name||'-'],[t.age,d.profile.age],[t.employment,t[d.profile.employment as keyof typeof t]||'-'],[t.dependents,d.profile.dependents],[t.region,d.profile.region||'-']],
    [[t.primary,m(d.income.primary)],[t.partner,m(d.income.partner)],[t.otherIncome,m(d.income.other)],[t.dependence,d.income.dependence==='single'?t.single:t.multiple]],
    EXPENSE_KEYS.map(key=>[expenseLabels[key],m(d.expenses[key])]),
    [[t.savings,m(d.resources.savings)],[t.emergencyIncluded,yes(d.resources.emergencyIncluded)],[t.emergency,m(d.resources.emergency)],
      [t.severanceConfirmed,yes(d.resources.severanceConfirmed)],[t.severance,m(d.resources.severance)],[t.otherResources,m(d.resources.other)],[t.targetMonths,d.targetMonths]],
    d.debts.map((row,i)=>[`${t.debt} ${i+1}: ${t[row.type as keyof typeof t]||t.other}`,
      `${t.balance}: ${m(row.balance)}; ${t.minimum}: ${m(row.minimum)}; APR: ${row.apr||'-'}%; ${t.paymentStatus}: ${t[row.status as keyof typeof t]||'-'}; ${t.included}: ${yes(row.minimumIncludedInEssentials)}${row.minimumIncludedInEssentials?` (${expenseLabels[row.includedExpense??'debtMinimums']})`:''}`]),
    READINESS_KEYS.map(key=>[t[key],t[d.readiness[key] as keyof typeof t]||(lang==='es'?'Sin responder':'Not answered')]),
  ];
  return titles.map((step,i)=>({step:i,title:step.title,rows:rows[i]}));
}
