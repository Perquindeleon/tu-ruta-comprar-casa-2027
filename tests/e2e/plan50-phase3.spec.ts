import {expect,test} from '@playwright/test';
import type {Page} from '@playwright/test';
const input=(page:Page,id:string)=>page.locator(`[id="${id}"]`);
const next=(page:Page)=>page.getByRole('button',{name:/^(Continuar|Continue)$/}).click();
const start=(page:Page)=>page.getByRole('button',{name:/^(Crear mi plan gratuito|Create my free plan)$/}).click();
const costs={housing:'2000',food:'500',utilities:'200',communications:'100',transport:'300',insurance:'150',medical:'100',debtMinimums:'100',other:'50'};
async function profile(page:Page){
  await input(page,'profile.age').fill('55');await input(page,'profile.dependents').fill('0');
  await input(page,'profile.employment').selectOption('employed');await next(page);
}
async function income(page:Page,partner='500'){
  await input(page,'income.primary').fill('4000');await input(page,'income.partner').fill(partner);
  await input(page,'income.other').fill('0');await input(page,'income.dependence').selectOption('single');await next(page);
}
async function expenses(page:Page){for(const [k,v] of Object.entries(costs))await input(page,`expenses.${k}`).fill(v);await next(page);}
async function resources(page:Page){await input(page,'resources.savings').fill('10000');await input(page,'resources.other').fill('0');await next(page);}
async function finish(page:Page){
  for(const k of ['resume','skills','technology','extraIncome','healthCoverage','jobSearch'])await input(page,`readiness.${k}`).selectOption('inProgress');
  await page.getByRole('button',{name:/^(Ver mi plan financiero|View my financial plan)$/}).click();
}
test('mobile ES: six steps, preserved answers, debts, calculations, reset and privacy',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const writes:string[]=[];
  page.on('request',r=>{if(!['GET','HEAD'].includes(r.method()))writes.push(`${r.method()} ${r.url()}`);});
  await page.addInitScript(()=>{
    const state={storageWrites:[] as string[],beacons:0};
    Object.assign(window,{__plan50Privacy:state});
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){state.storageWrites.push(key);return original.call(this,key,value);};
    navigator.sendBeacon=()=>{state.beacons++;return true;};
  });
  await page.goto('/plan-financiero-50');await start(page);await next(page);
  await expect(input(page,'profile.age')).toHaveAttribute('aria-invalid','true');
  await input(page,'profile.age').fill('55');await page.getByRole('button',{name:'EN',exact:true}).click();
  await expect(input(page,'profile.age')).toHaveValue('55');
  await expect(page.getByRole('heading',{level:1})).toHaveText('General information');
  await page.getByRole('button',{name:'ES',exact:true}).click();
  await profile(page);await income(page);
  await page.getByRole('button',{name:'Anterior',exact:true}).click();
  await expect(input(page,'income.primary')).toHaveValue('$4,000.00');await next(page);
  await expenses(page);
  await input(page,'resources.savings').fill('10000');await input(page,'resources.other').fill('0');
  await page.screenshot({path:'test-results/plan50-phase3-resources-mobile.png',fullPage:true});await next(page);
  await page.getByRole('button',{name:'Agregar deuda',exact:true}).click();
  await input(page,'debt.1.type').selectOption('creditCard');await input(page,'debt.1.balance').fill('1000');
  await input(page,'debt.1.minimum').fill('100');await input(page,'debt.1.status').selectOption('current');
  await input(page,'debt.1.included').check();
  await page.getByRole('button',{name:'Agregar deuda',exact:true}).click();
  await page.getByRole('button',{name:'Eliminar deuda 2',exact:true}).click();
  await expect(page.locator('fieldset')).toHaveCount(1);await next(page);await finish(page);
  const loss=page.getByRole('region',{name:'Pérdida total del empleo principal',exact:true});
  await expect(loss).toContainText('3 meses y 10 días');await expect(loss).toContainText('18,000.00');await expect(loss).toContainText('8,000.00');
  await expect(page.getByRole('heading',{name:'Tu plan financiero 50+'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect(writes).toEqual([]);
  expect(await page.evaluate(()=>(window as unknown as {__plan50Privacy:unknown}).__plan50Privacy)).toEqual({storageWrites:[],beacons:0});
  await page.screenshot({path:'test-results/plan50-phase3-results-mobile.png',fullPage:true});
  await page.getByRole('button',{name:'Reiniciar',exact:true}).click();
  await page.getByRole('button',{name:'Borrar y empezar',exact:true}).click();
  await expect(input(page,'profile.age')).toHaveValue('');
});
test('EN: covered expenses, reload clears data, 320px layout',async({page})=>{
  await page.goto('/plan-financiero-50');await page.getByRole('button',{name:'EN',exact:true}).click();await start(page);
  await profile(page);await income(page,'4000');await expenses(page);await resources(page);await next(page);await finish(page);
  await expect(page.getByRole('heading',{name:'Your financial plan after 50'})).toBeVisible();
  const loss=page.getByRole('region',{name:'Total loss of primary job',exact:true});
  await expect(loss).toContainText('Your remaining income covers your declared expenses');
  await expect(page.locator('body')).not.toContainText('Infinity');
  await page.screenshot({path:'test-results/plan50-phase3-results-en.png',fullPage:true});
  await page.reload();await start(page);await expect(input(page,'profile.age')).toHaveValue('');
  await page.setViewportSize({width:320,height:812});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/plan50-phase3-profile-320.png',fullPage:true});
});

test('USD editing, paste, cursor stability, and nonblocking high amounts',async({page})=>{
 await page.goto('/plan-financiero-50');await start(page);await profile(page);
 const money=input(page,'income.primary');await expect(money).toHaveValue('$0.00');
 await money.click();await expect(money).toHaveValue('0');
 await money.pressSequentially('1234');await expect(money).toHaveValue('1234');
 await money.press('ArrowLeft');await money.press('ArrowLeft');await money.pressSequentially('9');
 await expect(money).toHaveValue('12934');expect(await money.evaluate(e=>(e as HTMLInputElement).selectionStart)).toBe(3);
 await money.fill('$1,234.50');await money.press('Tab');await expect(money).toHaveValue('$1,234.50');
 await money.fill('-1');await money.press('Tab');await expect(money).toHaveAttribute('aria-invalid','true');
 await money.fill('50001');await money.press('Tab');await expect(money).toHaveValue('$50,001.00');
 await expect(page.getByRole('status')).toContainText('inusualmente elevado');
 await input(page,'income.dependence').selectOption('single');await next(page);
 await expect(page.getByRole('heading',{level:1})).toHaveText('Gastos esenciales');
});
test('dashboard, simulation, editable summary and actual private PDF download',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const sent:string[]=[];page.on('request',r=>{if(!['GET','HEAD'].includes(r.method())||!r.url().startsWith('http://127.0.0.1:5173'))sent.push(r.url());});
 await page.addInitScript(()=>{
  const a={storage:0,beacons:0};Object.assign(window,{__plan50PdfPrivacy:a});
  const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){a.storage++;return original.call(this,k,v);};
  navigator.sendBeacon=()=>{a.beacons++;return true;};
 });
 await page.goto('/plan-financiero-50');await start(page);await input(page,'profile.name').fill('EJEMPLO - Ana');
 await profile(page);await income(page);await expenses(page);await resources(page);await next(page);await finish(page);
 await expect(page.getByRole('meter')).toHaveAttribute('aria-valuenow',String(10000/3000));
 await expect(page.getByRole('heading',{name:'Tus tres próximas prioridades'})).toBeVisible();
 await input(page,'simulation.expenseReduction').fill('500');await input(page,'simulation.additionalIncome').fill('500');await input(page,'simulation.monthlySavings').fill('1500');await input(page,'simulation.monthlySavings').press('Tab');
 const simulator=page.getByRole('region',{name:'Explora ajustes posibles'});
 await expect(simulator).toContainText('$2,000.00');await expect(simulator).toContainText('5 meses');await expect(simulator).toContainText('supera tu excedente');
 const event=page.waitForEvent('download');await page.getByRole('button',{name:'DESCARGAR MI PLAN FINANCIERO GRATIS',exact:true}).first().click();
 const download=await event;expect(download.suggestedFilename()).toBe('Mi_Plan_Financiero_50.pdf');
 await download.saveAs('test-results/Mi_Plan_Financiero_50_Browser.pdf');
 const fs=await import('node:fs');const bytes=fs.readFileSync('test-results/Mi_Plan_Financiero_50_Browser.pdf');
 expect(bytes.subarray(0,5).toString()).toBe('%PDF-');expect(bytes.toString('latin1')).toContain('$18,000.00');expect(bytes.toString('latin1')).toContain('$2,000.00');
 expect(sent).toEqual([]);expect(await page.evaluate(()=>(window as unknown as {__plan50PdfPrivacy:unknown}).__plan50PdfPrivacy)).toEqual({storage:0,beacons:0});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:'test-results/plan50-dashboard-mobile.png',fullPage:true});
 await page.locator('.p50-executive').screenshot({path:'test-results/plan50-summary-mobile.png'});
 await simulator.screenshot({path:'test-results/plan50-simulator-mobile.png'});
 await page.setViewportSize({width:1280,height:900});
 await page.locator('.p50-executive').screenshot({path:'test-results/plan50-summary-desktop.png'});
 await page.getByText('Resumen editable de tus respuestas',{exact:true}).click();
 await page.getByRole('button',{name:'Editar: Ingresos',exact:true}).click();
 await expect(input(page,'income.primary')).toHaveValue('$4,000.00');
});
test('under-one-day runway and zero resources remain explicit',async({page})=>{
 await page.goto('/plan-financiero-50');await start(page);await profile(page);await income(page);await expenses(page);
 await input(page,'resources.savings').fill('0.01');await next(page);await next(page);await finish(page);
 await expect(page.getByRole('heading',{name:'Menos de un día',exact:true})).toBeVisible();
 await expect(page.getByText('Vulnerabilidad muy alta',{exact:true}).first()).toBeVisible();
 await expect(page.locator('body')).not.toContainText('0.01 meses');
});
test('existing homebuyer and Realtor entry points remain usable',async({page})=>{
 await page.goto('/');await expect(page.getByRole('heading',{name:'Elige la herramienta o servicio que necesitas hoy'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Ir a Comprar Casa 2027',exact:true})).toBeVisible();
 await page.goto('/formulario');await expect(page.getByRole('heading',{name:/Contacto y marca/})).toBeVisible();
 await expect(page.locator('input').first()).toBeVisible();
});
