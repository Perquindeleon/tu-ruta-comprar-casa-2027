import type {Language} from '../types';

const rules={es:new Intl.PluralRules('es'),en:new Intl.PluralRules('en')};
export const pluralForm=(n:number,lang:Language,one:string,other:string)=>
  rules[lang].select(n)==='one'?one:other;
const words={
  day:{es:['día','días'],en:['day','days']},
  month:{es:['mes','meses'],en:['month','months']},
  debt:{es:['deuda','deudas'],en:['debt','debts']},
  overdueDebt:{es:['deuda atrasada','deudas atrasadas'],en:['overdue debt','overdue debts']},
  annualRate:{es:['tasa anual','tasas anuales'],en:['annual rate','annual rates']},
  dependent:{es:['dependiente','dependientes'],en:['dependent','dependents']},
} as const;
export function countText(n:number,unit:keyof typeof words,lang:Language){
  const [one,other]=words[unit][lang];
  return `${n} ${pluralForm(n,lang,one,other)}`;
}
