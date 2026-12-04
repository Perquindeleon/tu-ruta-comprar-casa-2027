import type {Language} from '../types';
import type {Draft} from './questionnaire';

const territories=[
  {slug:'puerto-rico',aliases:['pr','puerto rico']},
  {slug:'virgin-islands',aliases:['vi','usvi','us virgin islands','u s virgin islands','virgin islands','islas virgenes','islas virgenes estadounidenses']},
  {slug:'guam',aliases:['gu','guam']},
  {slug:'northern-mariana-islands',aliases:['mp','cnmi','northern mariana islands','northern marianas','islas marianas del norte','marianas del norte']},
  {slug:null,aliases:['as','american samoa','samoa americana']},
];
export function coverageTerritory(region:string){
  const normalized=` ${region.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()} `;
  return territories.find(t=>t.aliases.some(alias=>normalized.includes(` ${alias} `)))??
    (/\b(territorio|territory)\b/.test(normalized)?{slug:null,aliases:[]}:null);
}
export const needsImmediateCoverage=(draft:Draft)=>
  draft.profile.employment==='unemployed'&&draft.readiness.healthCoverage!=='yes';

export function coverageGuidance(draft:Draft,lang:Language){
  const es=lang==='es',territory=coverageTerritory(draft.profile.region);
  const start=needsImmediateCoverage(draft)
    ?(es?'Actúa en los primeros 7 días; si hay un plazo próximo, actúa hoy. Confirma la fecha de finalización de tu cobertura laboral. '
      :'Act within the first 7 days; if a deadline is near, act today. Confirm the date your job-based coverage ends. ')
    :(es?'Prepara la continuidad antes de una posible pérdida de cobertura laboral y confirma su fecha de finalización. '
      :'Prepare continuity before a possible loss of job-based coverage and confirm its end date. ');
  const options=territory
    ?(es?'En Puerto Rico y otros territorios, consulta a la autoridad sanitaria local sobre Medicaid/CHIP, planes locales, cobertura de tu pareja y continuación COBRA donde aplique, según elegibilidad. No se presupone acceso al Marketplace federal ni se aplica automáticamente su plazo de 60 días; verifica opciones y plazos locales. '
      :'In Puerto Rico and other territories, ask local health authorities about Medicaid/CHIP, local plans, partner coverage, and COBRA continuation where applicable, subject to eligibility. Federal Marketplace access and its 60-day window are not assumed; check local options and deadlines. ')
    :(es?'La pérdida de cobertura laboral puede permitir un período especial de inscripción. Para el Marketplace federal, normalmente debes solicitar cobertura dentro de los 60 días posteriores a esa pérdida. Compara Marketplace, COBRA, Medicaid y cobertura de tu pareja, sujetos a elegibilidad. Si resides en un territorio, consulta opciones y plazos locales; no se presupone acceso al Marketplace federal. '
      :'Loss of job-based coverage may allow a Special Enrollment Period. For the federal Marketplace, normally apply within 60 days after that loss. Compare Marketplace, COBRA, Medicaid, and partner coverage, subject to eligibility. If you live in a territory, check local options and deadlines; federal Marketplace access is not assumed. ');
  return start+options+(es?'No se garantiza elegibilidad, subsidios ni cobertura.':'Eligibility, subsidies, and coverage are not guaranteed.');
}
