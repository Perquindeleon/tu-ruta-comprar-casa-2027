import {MAX_MONEY} from './engine';
import {countText} from './grammar';
export function parseUsdInput(raw:string,optional=true):number|null {
  if (!raw.trim()) return optional ? 0 : null;
  const clean=raw.trim().replace(/^(?:USD\s*)?\$\s*/i,'').replace(/\s/g,'');
  if (!/^(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{0,2})?|\.\d{1,2})$/.test(clean)) return null;
  const value=Number(clean.replace(/,/g,''));
  return Number.isFinite(value) && value>=0 && value<=MAX_MONEY ? value : null;
}
export const formatUsd=(value:number)=>new Intl.NumberFormat('en-US',{
  style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2,
}).format(value);
export function formatRunway(months:number|null,lang:'es'|'en'):string {
  if (months===null) return lang==='es' ? 'Sin déficit mensual declarado' : 'No declared monthly shortfall';
  if (!Number.isFinite(months)||months<0) throw new RangeError('Invalid runway');
  if (months*30<1) return lang==='es' ? 'Menos de un día' : 'Less than one day';
  if (months<1) return `${lang==='es'?'Aprox.':'Approx.'} ${countText(Math.floor(months*30),'day',lang)}`;
  const whole=Math.floor(months),days=Math.min(29,Math.floor((months-whole)*30+1e-8));
  return countText(whole,'month',lang)+(days?`${lang==='es'?' y ':' and '}${countText(days,'day',lang)}`:'');
}
