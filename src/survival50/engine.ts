export const EXPENSE_KEYS = ['housing', 'food', 'utilities', 'communications', 'transport', 'insurance', 'medical', 'debtMinimums', 'other'] as const;
export type ExpenseKey = typeof EXPENSE_KEYS[number];
export type Readiness = 'yes' | 'inProgress' | 'no';
export const READINESS_KEYS = ['resume', 'skills', 'technology', 'extraIncome', 'healthCoverage', 'jobSearch'] as const;
export type ReadinessKey = typeof READINESS_KEYS[number];
export type RiskCategory = 'veryHigh' | 'high' | 'initial' | 'solid' | 'resilient';
export type Debt = {
  id: string; type: string; balance: number; apr: number | null; minimum: number;
  status: 'current' | 'late' | 'paused'; minimumIncludedInEssentials: boolean;
  includedExpense?: ExpenseKey;
};
export type PlanInput = {
  income: { primary: number; partner: number; other: number };
  expenses: Record<ExpenseKey, number>;
  resources: { savings: number; emergency: number; emergencyIncluded: boolean;
    severance: number; severanceConfirmed: boolean; other: number };
  debts: Debt[];
  targetMonths: number;
};
export const MAX_MONEY = 1_000_000_000;
export class FinancialInputError extends Error {
  constructor(public field: string, public code: 'money' | 'required' | 'range' | 'duplicate' | 'debtCoverage') {
    super(`${code}: ${field}`);
    this.name = 'FinancialInputError';
  }
}
// All financial operations use integer cents. No state, storage, clock, or network access.
function cents(value: number, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > MAX_MONEY ||
      Math.abs(value * 100 - Math.round(value * 100)) > 0.0001) {
    throw new FinancialInputError(field, 'money');
  }
  return Math.round(value * 100);
}
export function classifyRunway(months: number): RiskCategory {
  if (!Number.isFinite(months) || months < 0) throw new FinancialInputError('months', 'range');
  if (months < 1) return 'veryHigh';
  if (months < 3) return 'high';
  if (months < 6) return 'initial';
  if (months < 12) return 'solid';
  return 'resilient';
}
export type ScenarioId = 'jobLoss' | 'halfIncome' | 'higherExpenses';
export type ScenarioResult = {
  id: ScenarioId; availableIncome: number; essentialExpenses: number; monthlyDeficit: number;
  runwayMonths: number | null; category: RiskCategory | null; covered: boolean;
  targetFund: number; savingsGap: number; conservativeFund: number;
};
export function calculatePlan(input: PlanInput) {
  if (!Number.isInteger(input.targetMonths) || input.targetMonths < 1 || input.targetMonths > 60) {
    throw new FinancialInputError('targetMonths', 'range');
  }
  const primary = cents(input.income.primary, 'income.primary');
  const continuing = cents(input.income.partner, 'income.partner') + cents(input.income.other, 'income.other');
  let expenses = EXPENSE_KEYS.reduce((sum, key) => sum + cents(input.expenses[key], `expenses.${key}`), 0);
  if (input.debts.length > 100) throw new FinancialInputError('debts', 'range');
  const ids = new Set<string>();
  const includedMinimums = Object.fromEntries(EXPENSE_KEYS.map(key=>[key,0])) as Record<ExpenseKey,number>;
  let addedMinimums = 0;
  for (const debt of input.debts) {
    if (!debt.id || ids.has(debt.id)) throw new FinancialInputError('debts', 'duplicate');
    ids.add(debt.id);
    if (!['creditCard', 'personal', 'auto', 'student', 'mortgage', 'other'].includes(debt.type) ||
        !['current', 'late', 'paused'].includes(debt.status) || typeof debt.minimumIncludedInEssentials !== 'boolean') {
      throw new FinancialInputError(`debt.${debt.id}`, 'required');
    }
    cents(debt.balance, `debt.${debt.id}.balance`);
    const minimum = cents(debt.minimum, `debt.${debt.id}.minimum`);
    if (debt.apr !== null && (!Number.isFinite(debt.apr) || debt.apr < 0 || debt.apr > 1000)) {
      throw new FinancialInputError(`debt.${debt.id}.apr`, 'range');
    }
    if (debt.minimumIncludedInEssentials) {
      const category=debt.includedExpense ?? 'debtMinimums';
      if (!EXPENSE_KEYS.includes(category)) throw new FinancialInputError(`debt.${debt.id}.includedExpense`, 'required');
      includedMinimums[category] += minimum;
    }
    else addedMinimums += minimum;
  }
  if (EXPENSE_KEYS.some(key=>includedMinimums[key] > cents(input.expenses[key], `expenses.${key}`))) {
    throw new FinancialInputError('debtCoverage', 'debtCoverage');
  }
  // Debt balances are not subtracted from liquid assets. Only unpaid-for minimums are added to expenses.
  expenses += addedMinimums;
  const r = input.resources;
  if (typeof r.emergencyIncluded !== 'boolean' || typeof r.severanceConfirmed !== 'boolean') {
    throw new FinancialInputError('resources', 'required');
  }
  const savings = cents(r.savings, 'resources.savings');
  const emergency = cents(r.emergency, 'resources.emergency');
  const severance = cents(r.severance, 'resources.severance');
  const liquid = savings + (r.emergencyIncluded ? 0 : emergency) +
    (r.severanceConfirmed ? severance : 0) + cents(r.other, 'resources.other');
  const variants: [ScenarioId, number, number][] = [
    ['jobLoss', continuing, expenses],
    ['halfIncome', continuing + Math.round(primary / 2), expenses],
    ['higherExpenses', continuing, Math.round(expenses * 1.1)],
  ];
  const scenarios: ScenarioResult[] = variants.map(([id, income, cost]) => {
    const deficit = Math.max(0, cost - income);
    const runway = deficit === 0 ? null : liquid / deficit;
    const target = deficit * input.targetMonths;
    return {id, availableIncome: income / 100, essentialExpenses: cost / 100,
      monthlyDeficit: deficit / 100, runwayMonths: runway,
      category: runway === null ? null : classifyRunway(runway), covered: deficit === 0,
      targetFund: target / 100, savingsGap: Math.max(0, target - liquid) / 100,
      conservativeFund: cost * input.targetMonths / 100};
  });
  return {remainingIncome: continuing / 100, essentialExpenses: expenses / 100,
    liquidResources: liquid / 100, addedDebtMinimums: addedMinimums / 100,
    targetMonths: input.targetMonths, scenarios};
}
export type PlanResult = ReturnType<typeof calculatePlan>;
