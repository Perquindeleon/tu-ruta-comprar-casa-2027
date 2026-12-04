import type {Language} from '../types';
import type {Draft} from './questionnaire';
import {toPlanInput} from './questionnaire';
import {calculatePlan,READINESS_KEYS} from './engine';
import {analyzeDebts,EMPTY_SIMULATION,expenseDistribution,recommend,simulate} from './analysis';
import type {Recommendation,SimulationInput} from './analysis';
import {dashboardCopy} from './dashboardCopy';
import {getQuestionnaireCopy} from './questionnaireCopy';
import {formatRunway,formatUsd} from './money';
import {answerSummary} from './summary';
import {countText,pluralForm} from './grammar';
import {coverageGuidance,coverageTerritory} from './healthCoverage';
export const EDUCATIONAL_SOURCES=[
  {title:'CFPB - Debt reduction strategies',url:'https://www.consumerfinance.gov/archive/blog/how-reduce-your-debt/'},
  {title:'HealthCare.gov - Job-based coverage loss',url:'https://www.healthcare.gov/have-job-based-coverage/if-you-lose-job-based-coverage/'},
];
export function createReport(draft:Draft,lang:Language,date:Date,adjustments:SimulationInput=EMPTY_SIMULATION,example=false){
  const input=toPlanInput(draft),result=calculatePlan(input),debt=analyzeDebts(input);
  const t=getQuestionnaireCopy(lang),ui=dashboardCopy(lang),l=(es:string,en:string)=>lang==='es'?es:en;
  const distribution=expenseDistribution(input);
  const labels={housing:t.housing,food:t.food,utilities:t.utilities,communications:t.communications,transport:t.transport,insurance:t.insurance,medical:t.medical,debtMinimums:t.debtMinimums,other:t.otherExpense};
  const ranked=distribution.filter(row=>row.amount>0).sort((a,b)=>b.amount-a.amount);
  const sim=simulate(input,adjustments);
  const loss=result.scenarios[0];
  const territory=coverageTerritory(draft.profile.region);
  const coverageSource={title:'HealthCare.gov - Territory eligibility and local options',url:territory?.slug?`https://www.healthcare.gov/${territory.slug}/`:'https://www.healthcare.gov/quick-guide/eligibility/'};
  function localize(rec:Recommendation){
    const count=debt.late.length;
    const data:Record<Recommendation['id'],[string,string,string]>={
      verifyExpenses:[l('Verifica los gastos esenciales','Verify essential expenses'),
        l('Declaraste gastos de $0.00. Confirma si otra persona los cubre o si falta información antes de interpretar la autonomía.','You declared $0.00 in expenses. Confirm whether someone else covers them or information is missing before interpreting runway.'),
        l('Confirmar las nueve categorías de gastos.','Confirm all nine expense categories.')],
      lateDebt:[l('Aclara primero los pagos atrasados','Address past-due payments first'),
        l(`Hay ${countText(count,'overdueDebt',lang)}. Contacta a los acreedores para confirmar mínimos, fechas y acuerdos, protegiendo gastos esenciales.`,`You have ${countText(count,'overdueDebt',lang)}. Contact creditors to confirm minimums, due dates, and arrangements while protecting essential expenses.`),
        l(`Documentar la situación de ${countText(count,'overdueDebt',lang)}.`,`Document the status of ${countText(count,'overdueDebt',lang)}.`)],
      reserve:[l('Cierra la brecha de tu reserva','Close your reserve gap'),
        l(`La meta de ${countText(input.targetMonths,'month',lang)} sobre tu déficit deja una brecha de ${formatUsd(loss.savingsGap)}. Define un aporte viable sin contar dinero ya incluido.`,`Your ${input.targetMonths}-month shortfall target leaves a ${formatUsd(loss.savingsGap)} gap. Set a feasible contribution without recounting existing resources.`),
        l('Anotar un aporte mensual sostenible y revisar la brecha cada mes.','Record a sustainable monthly contribution and review the gap monthly.')],
      healthCoverage:[l('Prepara la continuidad de tu cobertura médica','Prepare continuity of health coverage'),
        coverageGuidance(draft,lang),
        l('Confirmar la fecha de fin de cobertura y verificar hoy los plazos aplicables; comparar dos alternativas elegibles y sus costos.','Confirm the coverage end date and check applicable deadlines today; compare two eligible alternatives and their costs.')],
      income:[l('Diseña una fuente adicional sostenible','Plan an additional sustainable income source'),
        l(`Declaraste ${formatUsd(result.remainingIncome)} de ingresos que continuarían y un déficit de ${formatUsd(loss.monthlyDeficit)}. Explora una opción que puedas sostener, sin asumir que ya existe.`,`You declared ${formatUsd(result.remainingIncome)} of continuing income and a ${formatUsd(loss.monthlyDeficit)} shortfall. Explore an option you can sustain without assuming it already exists.`),
        l('Validar una fuente y registrar su ingreso neto antes de incorporarla.','Validate one source and record net income before including it.')],
      rates:[l('Completa las tasas desconocidas','Complete the unknown rates'),
        l(`Falta información de tasas en ${countText(debt.unknown.length,'debt',lang)}. Revisa los estados de cuenta antes de decidir un orden por interés.`,`${countText(debt.unknown.length,'debt',lang)} ${pluralForm(debt.unknown.length,lang,'has an unknown rate','have unknown rates')}. Review statements before choosing an interest-based order.`),
        l(`Confirmar ${countText(debt.unknown.length,'annualRate',lang)}.`,`Confirm ${countText(debt.unknown.length,'annualRate',lang)}.`)],
      highRate:[l('Revisa las deudas de tasa elevada','Review high-rate debts'),
        l(`${countText(debt.high.length,'debt',lang)} ${pluralForm(debt.high.length,lang,'alcanza','alcanzan')} el umbral educativo de 20% APR. Compara estrategias después de cubrir gastos y mínimos, sin agotar la reserva.`,`${countText(debt.high.length,'debt',lang)} ${pluralForm(debt.high.length,lang,'meets','meet')} the educational 20% APR threshold. Compare strategies after expenses and minimums, without draining your reserve.`),
        l('Ordenar tasas conocidas y comparar avalancha con bola de nieve.','Rank known rates and compare avalanche with snowball.')],
      resume:[l('Actualiza tu currículum','Update your resume'),l('El currículum aún no está listo. Resume experiencia, resultados verificables y habilidades transferibles.','Your resume is not ready yet. Summarize experience, verifiable results, and transferable skills.'),l('Preparar un currículum actualizado y revisarlo con una persona.','Prepare one updated resume and ask one person to review it.')],
      skills:[l('Convierte una habilidad en una oferta','Turn one skill into an offer'),l('Tu preparación para monetizar habilidades está pendiente. Identifica un servicio concreto que puedas ofrecer y probar.','Monetizable skills are not fully prepared. Identify one concrete service you can offer and test.'),l('Definir una oferta y probarla con dos posibles clientes.','Define one offer and test it with two prospective customers.')],
      technology:[l('Refuerza una herramienta tecnológica','Strengthen one technology skill'),l('Tu preparación tecnológica aún no está completa. Escoge una herramienta relevante para tu trabajo y practica una tarea real.','Technology readiness is incomplete. Choose a tool relevant to your work and practice a real task.'),l('Completar una práctica aplicada y documentar el resultado.','Complete one applied exercise and document its result.')],
      extraIncome:[l('Valida ingresos alternativos','Validate alternative income'),l('Aún no confirmaste capacidad de generar ingresos adicionales. Comienza por una prueba de bajo costo, sin incluir proyecciones como ingresos estables.','You have not confirmed additional earning capacity. Start with a low-cost test; do not count projections as stable income.'),l('Registrar costos, horas e ingreso neto de una prueba.','Record costs, hours, and net income for one trial.')],
      jobSearch:[l('Prepara tu búsqueda de empleo','Prepare your job search'),l('La búsqueda laboral no está completamente preparada. Identifica puestos compatibles y contactos que puedan orientar tu transición.','Job search preparation is incomplete. Identify suitable roles and contacts who can support a transition.'),l('Seleccionar tres puestos y actualizar dos contactos profesionales.','Select three roles and update two professional contacts.')],
      maintain:[l('Protege los ingresos que continuarían','Protect your continuing income'),l(`Los ingresos restantes cubren tus gastos declarados. Comprueba su continuidad y qué ocurriría si una de esas fuentes cambiara.`,`Continuing income covers your declared expenses. Check its continuity and what would happen if one source changed.`),l('Revisar cada fuente y un escenario alternativo de interrupción.','Review every source and one alternative interruption scenario.')],
      stressTest:[l('Revisa la reserva bajo presión','Stress-test your reserve'),l('La meta basada en déficit ya está cubierta. Compara también la referencia de gastos completos y el escenario de gastos +10%.','The shortfall-based target is already covered. Also compare the full-expense reference and the 10% higher expense scenario.'),l('Comparar las dos referencias sin sumarlas entre sí.','Compare the two references without adding them together.')],
      annual:[l('Mantén actualizado tu plan','Keep your plan current'),l(`Revisa el plan cuando cambien empleo, gastos o dependientes (dependientes declarados: ${draft.profile.dependents}). La autonomía no es permanente.`,`Review the plan when work, expenses, or dependents change (declared dependents: ${draft.profile.dependents}). Runway is not permanent.`),l('Registrar una revisión trimestral y una anual.','Schedule quarterly and annual reviews.')],
    };
    const reasons:Record<string,string>={expensesZero:l('Gastos declarados iguales a cero.','Declared expenses equal zero.'),lateDebt:`${countText(count,'overdueDebt',lang)}.`,fundGap:l(`Brecha de ${formatUsd(loss.savingsGap)}.`,`Gap of ${formatUsd(loss.savingsGap)}.`),healthMissing:l('Cobertura médica no confirmada.','Health coverage is not ready.'),healthUrgent:l('Sin empleo y sin cobertura médica alternativa confirmada: acción inmediata.','Unemployed without confirmed alternative health coverage: immediate action.'),noContinuingIncome:result.remainingIncome===0?l('Sin ingresos restantes declarados.','No declared continuing income.'):l('Los ingresos restantes no cubren todos los gastos.','Continuing income does not cover all expenses.'),aprThreshold:l('APR conocida de al menos 20%.','Known APR of at least 20%.'),unknownRates:l('Faltan tasas anuales.','Annual rates are missing.'),readinessIncomplete:l('Respuesta: No o En preparación.','Answer: No or In progress.'),incomeCoversExpenses:l('Ingresos restantes iguales o superiores a gastos.','Continuing income equals or exceeds expenses.'),targetMet:l('Brecha del fondo igual a cero.','Fund gap equals zero.'),annualReview:l('Seguimiento preventivo del plan.','Preventive plan review.')};
    return {...rec,title:data[rec.id][0],description:data[rec.id][1],measure:data[rec.id][2],reason:reasons[rec.rule]};
  }
  const recommendations=recommend(draft).map(localize);
  const top=recommendations.slice(0,3);
  const actions=[7,30,90].map((days,i)=>({days,priority:top[i].priority,title:top[i].title,description:top[i].description,measure:top[i].measure}));
  actions.push({days:365,priority:'maintenance',title:l('Recalcula tu plan y mide el avance','Recalculate your plan and measure progress'),
    description:l(`Revisa la brecha de ${formatUsd(loss.savingsGap)}, la situación de ${countText(Number(draft.profile.dependents),'dependent',lang)} y la continuidad de los ingresos. Actualiza gastos y cobertura cuando cambien.`,`Review the ${formatUsd(loss.savingsGap)} gap, the situation of ${countText(Number(draft.profile.dependents),'dependent',lang)}, and income continuity. Update expenses and coverage when they change.`),
    measure:l('Completar cuatro revisiones trimestrales y una actualización anual.','Complete four quarterly reviews and one annual update.')});
  const explanation=loss.covered?ui.coveredNote:l(`Tus ${formatUsd(result.liquidResources)} líquidos cubrirían un déficit mensual de ${formatUsd(loss.monthlyDeficit)} durante ${formatRunway(loss.runwayMonths,lang).toLowerCase()}.`,`Your ${formatUsd(result.liquidResources)} in liquid resources would cover a ${formatUsd(loss.monthlyDeficit)} monthly shortfall for ${formatRunway(loss.runwayMonths,lang).toLowerCase()}.`);
  return {lang,date:date.toLocaleDateString(lang==='es'?'es-US':'en-US'),example,name:draft.profile.name.trim(),input,result,t,ui,labels,
    distribution,topExpenses:ranked.slice(0,3),debt,simulation:sim,recommendations:top,allRecommendations:recommendations,actions,explanation,
    readiness:READINESS_KEYS.map(key=>({key,label:t[key],value:draft.readiness[key],status:t[draft.readiness[key] as 'yes'|'no'|'inProgress']})),
    answers:answerSummary(draft,lang),sources:[...EDUCATIONAL_SOURCES,coverageSource]};
}
export type FinancialReport=ReturnType<typeof createReport>;
