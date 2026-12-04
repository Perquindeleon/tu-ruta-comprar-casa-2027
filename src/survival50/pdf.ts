import {jsPDF} from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {FinancialReport} from './report';
import {formatRunway,formatUsd} from './money';
import {countText} from './grammar';
const clean=(value:unknown)=>String(value).replace(/[–—‑]/g,'-').replace(/…/g,'...').replace(/≈/g,'~').replace(/≥/g,'>=').replace(/\u00a0/g,' ');
export function createPlanPdf(report:FinancialReport):jsPDF{
 const {ui,t,result,simulation,debt}=report;const loss=result.scenarios[0];
 const doc=new jsPDF({unit:'pt',format:'letter',compress:false});
 const W=612,H=792,M=42,C=W-2*M;let y=70;
 const navy:[number,number,number]=[16,44,70],green:[number,number,number]=[36,103,71];
 doc.setProperties({title:clean(ui.title),author:'Perquin de León',subject:clean(ui.disclaimer)});
 function header(){doc.setFillColor(...navy);doc.rect(0,0,W,48,'F');doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(11);doc.text(report.lang==='es'?'PLAN FINANCIERO 50+  |  PERQUIN DE LEON':'FINANCIAL PLAN 50+  |  PERQUIN DE LEON',M,29);}
 function page(){doc.addPage();y=70;header();}
 function ensure(height:number){if(y+height>H-56)page();}
 function heading(text:string){ensure(145);doc.setTextColor(...navy);doc.setFont('helvetica','bold');doc.setFontSize(16);
  const lines=doc.splitTextToSize(clean(text),C);doc.text(lines,M,y);y+=lines.length*19+4;doc.setDrawColor(...green);doc.setLineWidth(1.5);doc.line(M,y-3,M+70,y-3);y+=8;}
 function paragraph(text:string,bold=false,size=10.5){doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(45,60,75);
  const lines=doc.splitTextToSize(clean(text),C) as string[];
  for(const line of lines){ensure(size*1.5);doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(45,60,75);doc.text(line,M,y);y+=size*1.45;}
  y+=7;
 }
 function table(head:string[],body:(string|number)[][],widths?:Record<number,{cellWidth:number}>){ensure(72);
  autoTable(doc,{startY:y,head:[head.map(clean)],body:body.map(row=>row.map(clean)),
   margin:{left:M,right:M,top:70,bottom:58},tableWidth:C,rowPageBreak:'avoid',showHead:'everyPage',
   styles:{font:'helvetica',fontSize:10,cellPadding:6,overflow:'linebreak',textColor:[30,41,59],lineColor:[220,226,230],lineWidth:0.25},
   headStyles:{fillColor:navy,textColor:[255,255,255],fontStyle:'bold'},alternateRowStyles:{fillColor:[244,248,246]},
   columnStyles:widths,didDrawPage:()=>{if(doc.getCurrentPageInfo().pageNumber>1)header();}});
  y=(doc as jsPDF&{lastAutoTable:{finalY:number}}).lastAutoTable.finalY+20;
 }
 function metrics(rows:[string,string][]){table([report.lang==='es'?'Concepto':'Item','USD'],rows,{0:{cellWidth:350},1:{cellWidth:178}});}
 const priority=(p:'high'|'medium'|'maintenance')=>p==='high'?ui.highPriority:p==='medium'?ui.mediumPriority:ui.maintenance;
 // Cover doubles as the executive summary, avoiding a mostly empty title page.
 header();y=90;
 if(report.example){doc.setFillColor(255,244,219);doc.rect(M,y-18,C,30,'F');doc.setTextColor(130,70,0);doc.setFontSize(12);doc.text(clean(ui.example),M+10,y+2);y+=47;}
 doc.setFont('helvetica','bold');doc.setFontSize(29);doc.setTextColor(...navy);
 const title=doc.splitTextToSize(clean(ui.title),C);doc.text(title,M,y);y+=title.length*34+17;
 if(report.name)paragraph(report.name,true,16);
 paragraph(`${ui.generated}: ${report.date}`);paragraph(ui.snapshot,true,12);
 doc.setTextColor(...green);doc.setFont('helvetica','bold');doc.setFontSize(22);
 const runway=doc.splitTextToSize(clean(loss.covered?ui.covered:formatRunway(loss.runwayMonths,report.lang)),C);
 doc.text(runway,M,y+5);y+=runway.length*26+20;
 if(loss.category)paragraph(t[loss.category],true,13);
 paragraph(report.explanation);
 const cards=[[t.liquid,formatUsd(result.liquidResources)],[t.essentials,formatUsd(result.essentialExpenses)],
  [t.remaining,formatUsd(result.remainingIncome)],[t.deficit,formatUsd(loss.monthlyDeficit)]];
 ensure(172);
 cards.forEach(([label,value],i)=>{const x=M+(i%2)*(C/2+5),cy=y+Math.floor(i/2)*82;
  doc.setFillColor(241,247,244);doc.roundedRect(x,cy,C/2-5,72,5,5,'F');
  doc.setTextColor(...navy);doc.setFont('helvetica','normal');doc.setFontSize(10);
  const lines=doc.splitTextToSize(clean(label),C/2-25);doc.text(lines,x+10,cy+17);
  doc.setFont('helvetica','bold');doc.setFontSize(value.length>17?15:19);doc.text(value,x+10,cy+55);
 });y+=177;
 paragraph(ui.estimate);paragraph(t.categoryNote);paragraph(ui.disclaimer,false,9.5);
 ensure(70);paragraph(ui.sources,true,10.5);
 report.sources.forEach(source=>{ensure(24);doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(...green);doc.textWithLink(clean(source.title),M,y,{url:source.url});y+=19;});
 page();heading(report.lang==='es'?'Diagnóstico financiero':'Financial diagnosis');
 paragraph(ui.reviewAreas);if(result.essentialExpenses===0)paragraph(ui.zeroExpenses,true);
 table([t.expenses,'USD','%'],report.distribution.map(row=>[report.labels[row.key],formatUsd(row.amount),`${row.percentage.toFixed(1)}%`]));
 paragraph(ui.rounding,false,9.5);
 paragraph(`${ui.topThree}: ${report.topExpenses.map(row=>`${report.labels[row.key]} (${formatUsd(row.amount)})`).join('; ')||'-'}.`,true);
 paragraph(`${t.addedDebt}: ${formatUsd(result.addedDebtMinimums)}. ${ui.debtRule}`);
 heading(ui.scenarios);paragraph(report.lang==='es'?'Comparación bajo los ingresos y gastos declarados, sin garantías de continuidad.':'Comparison based on declared income and expenses, without guarantees of continuity.');
 table([report.lang==='es'?'Escenario':'Scenario',t.available,t.expenses,t.deficit,t.runway],result.scenarios.map(s=>[
   t[s.id],formatUsd(s.availableIncome),formatUsd(s.essentialExpenses),formatUsd(s.monthlyDeficit),s.covered?ui.covered:formatRunway(s.runwayMonths,report.lang),
 ]),{0:{cellWidth:155},1:{cellWidth:82},2:{cellWidth:82},3:{cellWidth:82},4:{cellWidth:127}});
 heading(ui.fund);paragraph(`${countText(result.targetMonths,'month',report.lang)}. ${ui.fundNote}`);
 metrics([[ui.selectedGoal,formatUsd(loss.targetFund)],[t.liquid,formatUsd(result.liquidResources)],[t.gap,formatUsd(loss.savingsGap)],[t.conservative,formatUsd(loss.conservativeFund)]]);
 paragraph(loss.targetFund===0?ui.noFundNeeded:`${ui.progress}: ${Math.min(100,result.liquidResources/loss.targetFund*100).toFixed(1)}%.`,true);
 heading(ui.simulator);paragraph(ui.simIntro);paragraph(ui.simAssumptions);
 metrics([[ui.expenseReduction,formatUsd(simulation.expenseReduction)],[ui.additionalIncome,formatUsd(simulation.additionalIncome)],
  [ui.monthlySavings,formatUsd(simulation.monthlySavings)],[t.deficit,formatUsd(simulation.monthlyDeficit)],
  [t.target,formatUsd(simulation.targetFund)],[t.gap,formatUsd(simulation.savingsGap)]]);
 paragraph(`${t.runway}: ${formatRunway(simulation.runwayMonths,report.lang)}.`,true);
 paragraph(`${ui.timeToGoal}: ${simulation.monthsToGoal===null?ui.noContribution:simulation.monthsToGoal===0?ui.goalMet:countText(simulation.monthsToGoal,'month',report.lang)}.`);
 if(simulation.savingsExceedSurplus)paragraph(`${ui.savingsWarning} (${formatUsd(simulation.declaredSurplus)} / ${ui.month.toLowerCase()})`,true);
 heading(ui.debts);
 metrics([[ui.balance,formatUsd(debt.totalBalance)],[ui.minimums,formatUsd(debt.totalMinimum)]]);
 paragraph(`${ui.late}: ${debt.late.length}. ${ui.high}: ${debt.high.length}. ${ui.unknown}: ${debt.unknown.length}.`);
 if(report.input.debts.length)table([t.debtType,t.balance,t.minimum,'APR',t.paymentStatus],report.input.debts.map(d=>[
  t[d.type as keyof typeof t],formatUsd(d.balance),formatUsd(d.minimum),d.apr===null?'?':`${d.apr}%`,t[d.status],
 ]));
 paragraph(ui.debtRule);
 if(debt.totalBalance>0){paragraph(`${ui.avalanche}. ${ui.avalancheText}`,true);paragraph(`${ui.snowball}. ${ui.snowballText}`,true);}
 else paragraph(ui.noDebts);
 paragraph(ui.debtSafety);
 heading(ui.readiness);table([report.lang==='es'?'Preparación':'Readiness',report.lang==='es'?'Estado':'Status'],report.readiness.map(row=>[row.label,row.status]));
 heading(ui.recommendations);
 report.recommendations.forEach(rec=>{ensure(90);paragraph(`${priority(rec.priority)} - ${rec.title}`,true,12);paragraph(rec.description);
   paragraph(`${ui.reason}: ${rec.reason} ${ui.measurable}: ${rec.measure}`,false,10);});
 paragraph(ui.rules);
 heading(ui.actionPlan);
 report.actions.forEach(action=>{ensure(100);paragraph(`${countText(action.days,'day',report.lang)} - ${action.title}`,true,12);paragraph(action.description);
  paragraph(`${ui.priority}: ${priority(action.priority)}. ${ui.measurable}: ${action.measure}`);});
 ensure(340);heading(ui.tracking);
 paragraph(report.lang==='es'?'Completa esta hoja con importes reales; no sumes el ahorro aportado otra vez si ya está incluido en recursos líquidos.':'Fill this sheet with actual amounts. Do not add contributions again if they are already included in liquid resources.');
 table([ui.month,ui.saved,ui.resources,ui.gap,ui.notes],Array.from({length:12},(_,i)=>[i+1,'','','','']));
 heading(ui.assumptions);paragraph(ui.assumptionsText);paragraph(ui.disclaimer);
 const count=doc.getNumberOfPages();
 for(let i=1;i<=count;i++){doc.setPage(i);header();doc.setDrawColor(210,218,225);doc.line(M,H-42,W-M,H-42);
  doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(75,90,105);
  doc.text(clean(report.example?ui.example:ui.generated+': '+report.date),M,H-26);doc.text(`PLAN 50+  |  ${i} / ${count}`,W-M,H-26,{align:'right'});}
 return doc;
}
