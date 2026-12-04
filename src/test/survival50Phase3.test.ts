import {describe,expect,it} from 'vitest';
import {calculatePlan,classifyRunway,EXPENSE_KEYS,FinancialInputError} from '../survival50/engine';
import type {PlanInput} from '../survival50/engine';
import {calculateDraft,createDraft,parseMoney,toPlanInput,validateStep} from '../survival50/questionnaire';
const base=():PlanInput=>({income:{primary:4000,partner:500,other:0},
  expenses:{housing:2000,food:500,utilities:200,communications:100,transport:300,insurance:150,medical:100,debtMinimums:100,other:50},
  resources:{savings:10000,emergency:0,emergencyIncluded:true,severance:0,severanceConfirmed:false,other:0},debts:[],targetMonths:6});
describe('Plan 50+ pure financial engine',()=>{
  it('case 1: $3500 expenses, $500 continuing income, $10000 available',()=>{
    const result=calculatePlan(base()); const loss=result.scenarios[0];
    expect(result.essentialExpenses).toBe(3500);expect(result.remainingIncome).toBe(500);
    expect(loss.monthlyDeficit).toBe(3000);expect(loss.runwayMonths).toBeCloseTo(3.333333);
    expect(loss.targetFund).toBe(18000);expect(loss.savingsGap).toBe(8000);
    expect(loss.conservativeFund).toBe(21000);expect(loss.category).toBe('initial');
  });
  it('case 2: income covers expenses, without Infinity or a resilience rating',()=>{
    const input=base();input.income.partner=4000;
    const result=calculatePlan(input).scenarios[0];
    expect(result).toMatchObject({monthlyDeficit:0,runwayMonths:null,category:null,covered:true,targetFund:0,savingsGap:0});
    expect(JSON.stringify(result)).not.toContain('Infinity');
  });
  it('handles income exactly equal to expenses',()=>{
    const input=base();input.income.partner=3500;
    expect(calculatePlan(input).scenarios[0].covered).toBe(true);
  });
  it('case 3: no savings with a shortfall means zero runway',()=>{
    const input=base();input.resources.savings=0;
    expect(calculatePlan(input).scenarios[0]).toMatchObject({runwayMonths:0,category:'veryHigh',savingsGap:18000});
  });
  it('case 4: included emergency savings are counted once',()=>{
    const input=base();input.resources.emergency=2000;
    expect(calculatePlan(input).liquidResources).toBe(10000);
    input.resources.emergencyIncluded=false;
    expect(calculatePlan(input).liquidResources).toBe(12000);
  });
  it('only counts severance that is confirmed, net and available',()=>{
    const input=base();input.resources.severance=3000;input.resources.other=100;
    expect(calculatePlan(input).liquidResources).toBe(10100);
    input.resources.severanceConfirmed=true;
    expect(calculatePlan(input).liquidResources).toBe(13100);
  });
  it('counts debt minimums once and never subtracts balances from liquid savings',()=>{
    const input=base();input.debts=[{id:'a',type:'creditCard',balance:12000,apr:null,minimum:100,status:'late',minimumIncludedInEssentials:true}];
    expect(calculatePlan(input)).toMatchObject({essentialExpenses:3500,liquidResources:10000,addedDebtMinimums:0});
    input.debts[0].minimumIncludedInEssentials=false;
    expect(calculatePlan(input)).toMatchObject({essentialExpenses:3600,liquidResources:10000,addedDebtMinimums:100});
    input.debts[0].status='paused';
    expect(calculatePlan(input).essentialExpenses).toBe(3600);
  });
  it('rejects included minimums exceeding the declared step 3 amount',()=>{
    const input=base();input.debts=[{id:'a',type:'personal',balance:1000,apr:0,minimum:101,status:'current',minimumIncludedInEssentials:true}];
    expect(()=>calculatePlan(input)).toThrow('debtCoverage');
  });
  it('counts a mortgage already included in housing once',()=>{
    const input=base();input.debts=[{id:'home',type:'mortgage',balance:200000,apr:6,minimum:1500,
      status:'current',minimumIncludedInEssentials:true,includedExpense:'housing'}];
    expect(calculatePlan(input)).toMatchObject({essentialExpenses:3500,addedDebtMinimums:0,liquidResources:10000});
  });
  it('checks the combined minimums against each selected expense',()=>{
    const input=base();input.debts=[{id:'a',type:'auto',balance:5000,apr:null,minimum:200,
      status:'current',minimumIncludedInEssentials:true,includedExpense:'transport'}];
    input.debts.push({...input.debts[0],id:'b'});
    expect(()=>calculatePlan(input)).toThrow('debtCoverage');
  });
  it('rejects duplicate debt identities instead of silently counting them twice',()=>{
    const input=base();const row={id:'a',type:'personal',balance:1000,apr:null,minimum:20,status:'current' as const,minimumIncludedInEssentials:false};
    input.debts=[row,{...row}];expect(()=>calculatePlan(input)).toThrow('duplicate');
  });
  it('case 5: verifies all three scenarios independently',()=>{
    const result=calculatePlan(base()).scenarios;
    expect(result.map(s=>s.id)).toEqual(['jobLoss','halfIncome','higherExpenses']);
    expect(result[1]).toMatchObject({availableIncome:2500,essentialExpenses:3500,monthlyDeficit:1000,runwayMonths:10,targetFund:6000,savingsGap:0});
    expect(result[2]).toMatchObject({availableIncome:500,essentialExpenses:3850,monthlyDeficit:3350,targetFund:20100,savingsGap:10100});
    expect(result[2].runwayMonths).toBeCloseTo(10000/3350);
  });
  it.each([-1,NaN,Infinity,-Infinity,1_000_000_001,0.001,undefined])('case 6: rejects invalid money %s',value=>{
    const input=base();input.income.primary=value as number;
    expect(()=>calculatePlan(input)).toThrow(FinancialInputError);
  });
  it.each([0,-1,1.5,61,NaN])('rejects invalid target months %s',value=>{
    const input=base();input.targetMonths=value;expect(()=>calculatePlan(input)).toThrow(FinancialInputError);
  });
  it.each([[0,'veryHigh'],[0.9999,'veryHigh'],[1,'high'],[2.9999,'high'],[3,'initial'],[5.9999,'initial'],[6,'solid'],[11.9999,'solid'],[12,'resilient'],[100,'resilient']] as const)
    ('classifies boundary %s as %s',(months,category)=>expect(classifyRunway(months)).toBe(category));
  it.each([-1,NaN,Infinity])('rejects invalid classification input %s',value=>expect(()=>classifyRunway(value)).toThrow());
  it('uses cents to avoid floating point money errors',()=>{
    const input=base();input.income.partner=0.1;input.income.other=0.2;
    for(const k of EXPENSE_KEYS)input.expenses[k]=0;
    input.expenses.housing=0.3;
    expect(calculatePlan(input).scenarios[0].monthlyDeficit).toBe(0);
  });
  it('does not mutate its input',()=>{
    const input=base();const before=JSON.stringify(input);
    calculatePlan(input);expect(JSON.stringify(input)).toBe(before);
  });
});
describe('Plan 50+ questionnaire validation',()=>{
  const completed=()=>{
    const d=createDraft();d.profile={name:'',age:'55',employment:'employed',dependents:'0',region:''};
    d.income={primary:'4000',partner:'500',other:'0',dependence:'single'};
    for(const key of EXPENSE_KEYS)d.expenses[key]=String(base().expenses[key]);
    d.resources.savings='10000';d.resources.other='0';
    for(const key of Object.keys(d.readiness) as (keyof typeof d.readiness)[])d.readiness[key]='no';
    return d;
  };
  it('empty fields are not silently coerced to zero',()=>{
    expect(parseMoney('')).toBe(null);expect(parseMoney('  ')).toBe(null);
    expect(validateStep(createDraft(),0)['profile.age']).toBe('required');
    const empty=createDraft();empty.income.primary='';
    expect(validateStep(empty,1)['income.primary']).toBe('required');
    expect(()=>toPlanInput(createDraft())).toThrow();
  });
  it.each(['-1','NaN','Infinity','1.001','1000000001','1e3','1,000'])('rejects malformed money %s',raw=>expect(parseMoney(raw)).toBe(null));
  it('accepts explicit zero and two decimal places',()=>{
    expect(parseMoney('0')).toBe(0);expect(parseMoney('3500.25')).toBe(3500.25);
  });
  it('calculates a completed draft with optional fields empty',()=>{
    expect(calculateDraft(completed()).scenarios[0].monthlyDeficit).toBe(3000);
  });
  it('ignores excluded resource values when toggled, without clearing the answers',()=>{
    const d=completed();d.resources.emergency='2000';d.resources.severance='3000';
    expect(calculateDraft(d).liquidResources).toBe(10000);
    d.resources.emergencyIncluded=false;d.resources.severanceConfirmed=true;
    expect(calculateDraft(d).liquidResources).toBe(15000);
    d.resources.emergencyIncluded=true;expect(d.resources.emergency).toBe('2000');
    expect(calculateDraft(d).liquidResources).toBe(13000);
  });
  it('validates an additional emergency fund and severance before use',()=>{
    const d=completed();d.resources.emergencyIncluded=false;d.resources.severanceConfirmed=true;d.resources.emergency='';d.resources.severance='';
    expect(validateStep(d,3)).toMatchObject({'resources.emergency':'required','resources.severance':'required'});
  });
  it('validates optional rates and the six readiness responses',()=>{
    const d=completed();d.debts=[{id:'a',type:'personal',balance:'50',minimum:'10',apr:'-2',status:'current',minimumIncludedInEssentials:false}];
    expect(validateStep(d,4)['debt.a.apr']).toBe('range');
    d.readiness.resume='';expect(validateStep(d,5)['readiness.resume']).toBe('required');
  });
  it('supports fresh independent resets without shared mutable state',()=>{
    const a=createDraft();a.profile.age='60';a.expenses.food='100';a.debts.push({id:'x',type:'auto',balance:'100',minimum:'10',apr:'',status:'current',minimumIncludedInEssentials:false});
    const b=createDraft();expect(b.profile.age).toBe('');expect(b.expenses.food).toBe('0');expect(b.debts).toEqual([]);
  });
});
