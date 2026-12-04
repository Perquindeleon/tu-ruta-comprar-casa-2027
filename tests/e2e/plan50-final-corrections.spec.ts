import {test,expect} from '@playwright/test';
import {mkdirSync,readFileSync} from 'node:fs';

for(const lang of ['es','en'] as const)for(const region of ['FL','PR']){
 test(`${lang} ${region}: immediate coverage, shared grammar, rounding note and actual PDF download`,async({page})=>{
  const es=lang==='es',field=(id:string)=>page.locator(`[id="${id}"]`);
  const next=()=>page.getByRole('button',{name:es?'Continuar':'Continue',exact:true}).click();
  const sent:string[]=[];page.on('request',r=>{if(r.method()!=='GET'||!r.url().startsWith('http://127.0.0.1:5173/'))sent.push(r.url());});
  await page.setViewportSize({width:360,height:800});await page.goto('/plan-financiero-50');
  if(!es)await page.getByRole('button',{name:'EN',exact:true}).click();
  await page.getByRole('button',{name:es?'Crear mi plan gratuito':'Create my free plan',exact:true}).click();
  await field('profile.name').fill('EJEMPLO - DATOS FICTICIOS');await field('profile.age').fill('55');await field('profile.dependents').fill('1');
  await field('profile.employment').selectOption('unemployed');await field('profile.region').fill(region);await next();
  await field('income.primary').fill('5000');await field('income.other').fill('500');await field('income.dependence').selectOption('multiple');await next();
  for(const [key,value]of Object.entries({housing:2000,food:600,utilities:250,communications:100,transport:300,insurance:300,medical:200,debtMinimums:200,other:50}))await field(`expenses.${key}`).fill(String(value));
  await next();await field('resources.savings').fill('8000');await next();
  await page.getByRole('button',{name:es?'Agregar deuda':'Add debt',exact:true}).click();
  await field('debt.1.type').selectOption('creditCard');await field('debt.1.balance').fill('2000');await field('debt.1.minimum').fill('200');await field('debt.1.apr').fill('24');await field('debt.1.status').selectOption('late');
  await field('debt.1.included').check();await next();
  for(const key of ['resume','skills','technology','extraIncome','healthCoverage','jobSearch'])await field(`readiness.${key}`).selectOption('no');
  await page.getByRole('button',{name:es?'Ver mi plan financiero':'View my financial plan',exact:true}).click();
  const first=page.locator('.p50-action-grid article').first();await expect(first).toContainText(es?'7 días':'7 days');await expect(first).toContainText(es?'Confirma la fecha':'Confirm the date');
  await expect(first).toContainText(es?'Prioridad: Alta':'Priority: High');
  await expect(first).toContainText(region==='PR'?(es?'autoridad sanitaria local':'local health authorities'):(es?'60 días posteriores':'60 days after'));
  await expect(page.locator('.p50-recommendations > li').first()).toContainText(es?'cobertura médica':'health coverage');
  await expect(page.locator('.p50-dashboard')).toContainText(es?'Los porcentajes pueden no sumar exactamente 100% debido al redondeo.':'Percentages may not add up to exactly 100% due to rounding.');
  await expect(page.locator('.p50-dashboard')).not.toContainText(es?'1 días':'1 days');
  await expect(page.locator('.p50-dashboard')).toContainText(es?'1 deuda atrasada':'1 overdue debt');
  expect(Number(await page.getByRole('meter').getAttribute('aria-valuenow'))).toBeCloseTo(8000/3500,10);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  mkdirSync('output/pdf',{recursive:true});await first.screenshot({path:`output/pdf/Cobertura_${region}_${lang}.png`});
  const event=page.waitForEvent('download');await page.getByRole('button',{name:es?'DESCARGAR MI PLAN FINANCIERO GRATIS':'DOWNLOAD MY FREE FINANCIAL PLAN',exact:true}).first().click();
  const download=await event,pdfPath=`output/pdf/Plan50_Corregido_${region}_${lang}.pdf`;await download.saveAs(pdfPath);
  const pdf=readFileSync(pdfPath).toString('latin1');expect(pdf.startsWith('%PDF-')).toBe(true);
  for(const amount of ['$3,500.00','$8,000.00','$21,000.00','$13,000.00'])expect(pdf).toContain(amount);
  expect(sent).toEqual([]);
 });
}
