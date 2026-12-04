import {EXPENSE_KEYS, MAX_MONEY, READINESS_KEYS, calculatePlan, FinancialInputError} from './engine';
import type {Debt, ExpenseKey, PlanInput, ReadinessKey, Readiness} from './engine';
export type DebtDraft = Omit<Debt, 'balance' | 'minimum' | 'apr' | 'status'> & {
  balance: string; minimum: string; apr: string; status: Debt['status'] | '';
};
export type Draft = {
  profile: {name: string; age: string; employment: string; dependents: string; region: string};
  income: {primary: string; partner: string; other: string; dependence: string};
  expenses: Record<ExpenseKey, string>;
  resources: {savings: string; emergency: string; emergencyIncluded: boolean;
    severance: string; severanceConfirmed: boolean; other: string};
  debts: DebtDraft[]; readiness: Record<ReadinessKey, Readiness | ''>; targetMonths: string;
};
export function createDraft(): Draft {
  return {profile:{name:'',age:'',employment:'',dependents:'',region:''},
    income:{primary:'0',partner:'0',other:'0',dependence:''},
    expenses:Object.fromEntries(EXPENSE_KEYS.map(k => [k,'0'])) as Draft['expenses'],
    resources:{savings:'0',emergency:'0',emergencyIncluded:true,severance:'0',severanceConfirmed:false,other:'0'},
    debts:[],readiness:Object.fromEntries(READINESS_KEYS.map(k => [k,''])) as Draft['readiness'],targetMonths:'6'};
}
export type ValidationCode = 'required' | 'money' | 'range' | 'debtCoverage';
export type Errors = Record<string, ValidationCode>;
export function parseMoney(raw: string): number | null {
  if (!/^\d+(\.\d{1,2})?$/.test(raw.trim())) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n <= MAX_MONEY ? n : null;
}
const requiredMoney = (errors: Errors, key: string, raw: string) => {
  if (!raw.trim()) errors[key]='required';
  else if (parseMoney(raw) === null) errors[key]='money';
};
export function validateStep(d: Draft, step: number): Errors {
  const e: Errors = {};
  const integer = (raw: string, key: string, min: number, max: number) => {
    if (!raw.trim()) e[key]='required';
    else if (!/^\d+$/.test(raw) || Number(raw)<min || Number(raw)>max) e[key]='range';
  };
  if (step===0) {
    integer(d.profile.age,'profile.age',18,120);
    integer(d.profile.dependents,'profile.dependents',0,50);
    if (!['employed','selfEmployed','unemployed','retired','other'].includes(d.profile.employment)) e['profile.employment']='required';
    if (d.profile.name.length>80) e['profile.name']='range';
    if (d.profile.region.length>80) e['profile.region']='range';
  }
  if (step===1) {
    for (const k of ['primary','partner','other'] as const) requiredMoney(e,`income.${k}`,d.income[k]);
    if (!['single','multiple'].includes(d.income.dependence)) e['income.dependence']='required';
  }
  if (step===2) for (const k of EXPENSE_KEYS) requiredMoney(e,`expenses.${k}`,d.expenses[k]);
  if (step===3) {
    for (const k of ['savings','other'] as const) requiredMoney(e,`resources.${k}`,d.resources[k]);
    if (!d.resources.emergencyIncluded) requiredMoney(e,'resources.emergency',d.resources.emergency);
    if (d.resources.severanceConfirmed) requiredMoney(e,'resources.severance',d.resources.severance);
    integer(d.targetMonths,'targetMonths',1,60);
  }
  if (step===4) {
    const included=Object.fromEntries(EXPENSE_KEYS.map(key=>[key,0])) as Record<ExpenseKey,number>;
    for (const debt of d.debts) {
      if (!['creditCard','personal','auto','student','mortgage','other'].includes(debt.type)) e[`debt.${debt.id}.type`]='required';
      if (!['current','late','paused'].includes(debt.status)) e[`debt.${debt.id}.status`]='required';
      for (const k of ['balance','minimum'] as const) requiredMoney(e,`debt.${debt.id}.${k}`,debt[k]);
      if (debt.apr.trim() && (parseMoney(debt.apr)===null || Number(debt.apr)>1000)) e[`debt.${debt.id}.apr`]='range';
      if (debt.minimumIncludedInEssentials) {
        const category=debt.includedExpense ?? 'debtMinimums';
        if (!EXPENSE_KEYS.includes(category)) e[`debt.${debt.id}.includedExpense`]='required';
        else included[category] += Math.round((parseMoney(debt.minimum) ?? 0)*100);
      }
    }
    if (EXPENSE_KEYS.some(key=>included[key]>Math.round((parseMoney(d.expenses[key]) ?? 0)*100))) e.debtCoverage='debtCoverage';
  }
  if (step===5) for (const k of READINESS_KEYS) if (!['yes','inProgress','no'].includes(d.readiness[k])) e[`readiness.${k}`]='required';
  return e;
}
export function toPlanInput(d: Draft): PlanInput {
  for (let step=0;step<6;step++) {
    const errors=validateStep(d,step);
    const first=Object.keys(errors)[0];
    if (first) throw new FinancialInputError(first,errors[first]);
  }
  const n=(raw: string) => parseMoney(raw)!;
  return {income:{primary:n(d.income.primary),partner:n(d.income.partner),other:n(d.income.other)},
    expenses:Object.fromEntries(EXPENSE_KEYS.map(k=>[k,n(d.expenses[k])])) as PlanInput['expenses'],
    resources:{savings:n(d.resources.savings),other:n(d.resources.other),
      emergency:d.resources.emergencyIncluded ? 0 : n(d.resources.emergency),emergencyIncluded:d.resources.emergencyIncluded,
      severance:d.resources.severanceConfirmed ? n(d.resources.severance) : 0,severanceConfirmed:d.resources.severanceConfirmed},
    debts:d.debts.map(row=>({...row,balance:n(row.balance),minimum:n(row.minimum),
      apr:row.apr.trim() ? Number(row.apr) : null,status:row.status as Debt['status']})),targetMonths:Number(d.targetMonths)};
}
export function calculateDraft(d: Draft) { return calculatePlan(toPlanInput(d)); }
