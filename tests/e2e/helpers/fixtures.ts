import { expect, type Locator, type Page, type Response } from '@playwright/test';
import type {
  IntakeSubmissionPayload,
  ProposalStructuredContent,
} from './api-client.ts';

export const ADMIN_PASSWORD = 'e2e-admin-pass-2027';
export const STORAGE_KEY = 'tu_ruta_2027_data';

export const SECTION_9_PROMPT = [
  'Actúa como estratega de contenido y responsable de proyecto para una realtor. Adjunto el cuestionario contestado y los materiales autorizados. Primero crea una ficha que separe hechos confirmados, recomendaciones y pendientes. Detecta solo los vacíos que impidan definir público, oferta, contacto, alcance, presupuesto o permisos. No inventes experiencia, testimonios, propiedades, precios, rendimientos ni aprobaciones.',
  'Después prepara una propuesta para que la clienta la revise: objetivo, público, posicionamiento, dirección visual, esquema de miniweb, plan de reels, un guion completo, un caption de muestra, entregables, revisiones, aportes de la clienta, calendario, costo del trabajo, gastos externos, exclusiones y métricas. Usa español claro y profesional sin exageraciones. Si falta información, marca el campo como pendiente y explica qué decisión depende de él. Verifica con fuentes actuales las afirmaciones externas que se proponga publicar.',
  'Antes de la aprobación, prepara únicamente la propuesta y las muestras necesarias para revisarla. Una vez aprobada una versión concreta, ejecuta lo autorizado y solicita aprobación de los materiales finales para publicar. No crees ni publiques una campaña, gastes dinero o contactes a la clienta en mi nombre sin autorización expresa para esa acción.',
].join('\n\n');

export const SAMPLE_BUYER_STATE = {
  diagnosticAnswers: {
    creditScore: '680-739',
    downPayment: '10-19%',
    incomeStability: 'stable',
    state: 'FL',
    countyCity: 'Miami',
  },
  calculatorInputs: {
    purchasePrice: 380000,
    downPaymentPercent: 10,
    interestRate: 6.5,
    loanTermYears: 30,
  },
  completedChecklistIds: ['check-credit', 'save-downpayment'],
  comparisonRates: { low: 5.75, high: 7.25 },
  ratesUserModified: true,
};

let seqCounter = 0;
function nextUid(): string {
  seqCounter += 1;
  return `${Date.now().toString(36)}-${seqCounter}`;
}

export function makeIntakePayload(
  overrides: Partial<Omit<IntakeSubmissionPayload, 'answers'>> & {
    answers?: Partial<IntakeSubmissionPayload['answers']>;
  } = {},
): IntakeSubmissionPayload {
  const uid = nextUid();
  const digits = String(1000 + (seqCounter % 9000));
  const baseAnswers: IntakeSubmissionPayload['answers'] = {
    marca: `Caribe Homes RD ${uid}`,
    ofertaPrioritaria: `Apartamentos familiares en Piantini y Naco ${uid}`,
    publico: 'Familias jóvenes y compradores dominicanos en el exterior',
    zona: 'Piantini, Naco y Evaristo Morales, Santo Domingo',
    presupuestoComprador: 'USD $180,000 – USD $320,000',
    pruebaConfianza: '6 años de trayectoria y 42 cierres acompañados con asesoría bancaria',
    tono: 'Cercano, claro, profesional y sin promesas exageradas',
    materiales: 'Carpeta Drive con 12 fotos reales y ficha técnica autorizada',
    accionPrincipal: 'Agendar orientación inicial por WhatsApp',
    atencionContactos: 'Laura Méndez responde WhatsApp de lunes a sábado de 9:00 a.m. a 6:00 p.m.',
    presupuestoProyecto: 'USD $450',
    aprobador: 'Laura Méndez (Directora comercial)',
  };

  return {
    clientSubmissionId: overrides.clientSubmissionId ?? `sub-${uid}`,
    name: overrides.name ?? `Laura Méndez ${uid}`,
    email: overrides.email ?? `laura.mendez.${uid}@caribehomes.do`,
    whatsapp: overrides.whatsapp ?? `+1 (809) 555-${digits}`,
    answers: {
      ...baseAnswers,
      ...(overrides.answers ?? {}),
    },
  };
}

export function makeProposalJson(
  overrides: Partial<ProposalStructuredContent> = {},
): ProposalStructuredContent {
  const uid = nextUid();
  const base: ProposalStructuredContent = {
    title: `Propuesta Piloto Web y Reels — Caribe Homes RD (${uid})`,
    summary:
      'Miniweb de una página y cuatro reels verticales en español orientados a conversaciones calificadas por WhatsApp en Santo Domingo.',
    audience:
      'Familias y compradores en el exterior buscando apartamentos verificados en Piantini y Naco con presupuesto entre USD $180,000 y USD $320,000.',
    positioning:
      'Asesoría inmobiliaria transparente en Santo Domingo: datos verificados antes de visitar.',
    headline: 'Compra tu apartamento en Piantini o Naco con cifras claras desde el primer mensaje',
    colors: ['#0F2A43', '#C99A49', '#F7F4EE'],
    sections: {
      facts: [
        'Zona confirmada: Piantini, Naco y Evaristo Morales en Santo Domingo.',
        'Canal único de contacto: WhatsApp atendido por Laura Méndez.',
        'Material disponible: 12 fotos reales y ficha técnica autorizada.',
      ],
      pending: [
        'Confirmar disponibilidad vigente y moneda exacta de dos unidades antes de publicar.',
        'Autorizar testimonio escrito de cliente previo.',
      ],
      pageOutline: [
        { section: 'Portada', purpose: 'Quién eres, a quién ayudas y botón directo a WhatsApp.' },
        { section: 'Presentación', purpose: 'Biografía breve y credenciales verificadas de la realtor.' },
        { section: 'Oferta', purpose: 'Asesoría e inventario autorizado con precio y moneda confirmados.' },
        { section: 'Confianza', purpose: 'Proceso paso a paso de acompañamiento y reseñas autorizadas.' },
        { section: 'Preguntas frecuentes', purpose: 'Objeciones comunes sobre inicial, banco y reserva.' },
        { section: 'Contacto', purpose: 'WhatsApp directo, horario de atención y aviso de privacidad.' },
      ],
      sampleScript:
        'Gancho (0-3s): ¿Buscas apartamento en Piantini sin perder semanas viendo opciones fuera de tu presupuesto? Cuerpo (4-35s): Antes de agendar una visita revisamos tres puntos reales: cuota inicial, gastos legales y disponibilidad confirmada del proyecto. Cierre (36-45s): Escríbeme por WhatsApp y te envío la guía práctica de tu rango.',
      sampleCaption:
        '¿Evaluando apartamentos en Piantini o Naco? Antes de visitar proyectos, solicita por WhatsApp el desglose real de reserva, inicial y tiempos de entrega.',
    },
    reels: [
      {
        title: 'Reel 1: Quién te acompaña en Santo Domingo',
        hook: 'Tres errores que frenan a quien compra apartamento en Piantini por primera vez',
        description: 'Presentación de marca, enfoque transparente y llamado directo a WhatsApp.',
      },
      {
        title: 'Reel 2: Duda frecuente sobre financiamiento',
        hook: 'Cuánto necesitas realmente para separar y cerrar sin sorpresas',
        description: 'Explicación clara de inicial, gastos de cierre y precalificación bancaria.',
      },
      {
        title: 'Reel 3: Oferta y recorrido guiado',
        hook: 'Qué revisamos en una ficha antes de recomendarte una visita en Naco',
        description: 'Criterios verificados de precio, moneda, parqueos y mantenimiento.',
      },
      {
        title: 'Reel 4: Objeción de compradores en el exterior',
        hook: '¿Vives fuera y temes comprar a distancia? Así validamos cada paso',
        description: 'Proceso documental paso a paso con llamado único a WhatsApp.',
      },
    ],
    scope: [
      'Piloto de 30 días desde el lanzamiento',
      'Miniweb de una página optimizada para móvil con llamado a WhatsApp',
      '4 reels verticales en español (40–55 s) con guion y caption',
      'Informe final de resultados reales al cierre del piloto',
    ],
    schedule: {
      startCondition: 'Inicia tras aprobar la versión vigente y recibir materiales mínimos.',
      milestones: [
        { name: 'Entrega de vista previa de miniweb y guiones', timing: 'Día 5' },
        { name: 'Ronda consolidada de revisión', timing: 'Día 8' },
        { name: 'Aprobación para publicar', timing: 'Día 12' },
        { name: 'Lanzamiento del piloto de 30 días', timing: 'Día 14' },
      ],
    },
    fees: {
      pilotPrice: 'USD $650',
      currency: 'USD',
      externalCosts: 'Dominio, alojamiento y pauta publicitaria opcional no incluidos; cotizados aparte.',
      paymentTerms: '50% al aprobar la propuesta vigente y 50% en la aprobación para publicar.',
      note: 'Honorarios profesionales de Perquin separados del presupuesto inicial declarado por la clienta.',
    },
    exclusions: [
      'Pauta publicitaria pagada en Meta Ads y presupuesto de anuncios',
      'Rodaje presencial, alquiler de estudio o contratación de locutores',
      'Gestión diaria de comunidad o atención directa de prospectos',
    ],
    responsibilities: {
      client: [
        'Entregar fotos autorizadas y confirmar precios, moneda y disponibilidad',
        'Aprobar por escrito la propuesta y los materiales finales',
        'Atender los contactos recibidos por WhatsApp en su horario acordado',
      ],
      perquin: [
        'Diseñar y maquetar la miniweb de una página',
        'Redactar guiones, editar los 4 reels y preparar los captions',
        'Entregar el informe de métricas reales al finalizar los 30 días',
      ],
    },
    revisions: 'Incluye una ronda consolidada de cambios en la propuesta y una ronda en los materiales producidos.',
  };

  return {
    ...base,
    ...overrides,
    sections: {
      ...base.sections,
      ...(overrides.sections ?? {}),
    },
    schedule: {
      ...base.schedule,
      ...(overrides.schedule ?? {}),
    },
    fees: {
      ...base.fees,
      ...(overrides.fees ?? {}),
    },
    responsibilities: {
      ...base.responsibilities,
      ...(overrides.responsibilities ?? {}),
    },
  };
}

export function makeProposalV2Json(
  v1: ProposalStructuredContent,
  adjustmentNote = 'Ajuste solicitado v2: nuevo gancho en Reel 3 y ajuste en fecha de hito.',
): ProposalStructuredContent {
  const updatedReels = v1.reels.map((reel, index) =>
    index === 2
      ? {
          ...reel,
          hook: 'Nuevo gancho v2: Checklist de 4 puntos antes de reservar en Naco o Piantini',
          description: `${reel.description} (${adjustmentNote})`,
        }
      : reel,
  );
  return {
    ...v1,
    title: `${v1.title} — v2`,
    summary: `${v1.summary} ${adjustmentNote}`,
    reels: updatedReels,
    schedule: {
      ...v1.schedule,
      milestones: v1.schedule.milestones.map((m, idx) =>
        idx === 0 ? { ...m, timing: 'Día 4 (ajustado en v2)' } : m,
      ),
    },
  };
}

export const INVALID_JSON_SYNTAX = '{ "title": "Propuesta incompleta", "colors": ["#000" ';
export const MISSING_FEES_JSON = (() => {
  const { fees: _omit, ...rest } = makeProposalJson();
  void _omit;
  return JSON.stringify(rest, null, 2);
})();
export const WRONG_COLORS_COUNT_JSON = JSON.stringify(
  {
    ...makeProposalJson(),
    colors: ['#0F2A43', '#C99A49'],
  },
  null,
  2,
);
export const EMPTY_REELS_JSON = JSON.stringify(
  {
    ...makeProposalJson(),
    reels: [],
  },
  null,
  2,
);

export interface RuntimeGuardHandle {
  pageErrors: string[];
  unexpected5xx: Array<{ url: string; status: number }>;
  assertClean: () => void;
}

export function attachRuntimeGuards(
  page: Page,
  options: { allow5xx?: (response: Response) => boolean } = {},
): RuntimeGuardHandle {
  const pageErrors: string[] = [];
  const unexpected5xx: Array<{ url: string; status: number }> = [];

  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  page.on('response', (response) => {
    const url = response.url();
    if (url.includes('docs.google.com')) {
      return;
    }
    if (response.status() >= 500) {
      if (options.allow5xx && options.allow5xx(response)) {
        return;
      }
      unexpected5xx.push({ url, status: response.status() });
    }
  });

  return {
    pageErrors,
    unexpected5xx,
    assertClean: () => {
      expect(pageErrors, `Uncaught pageerrors: ${pageErrors.join(' | ')}`).toEqual([]);
      expect(
        unexpected5xx,
        `Unexpected 5xx responses: ${JSON.stringify(unexpected5xx)}`,
      ).toEqual([]);
    },
  };
}

interface FieldDescriptor {
  key: keyof IntakeSubmissionPayload | keyof IntakeSubmissionPayload['answers'];
  patterns: RegExp[];
  nameSelectors: string[];
}

const INTAKE_FIELDS: FieldDescriptor[] = [
  {
    key: 'name',
    patterns: [/nombre completo|tu nombre|nombre y apellido|^nombre\b/i],
    nameSelectors: ['input[name="name"]', '#intake-name'],
  },
  {
    key: 'email',
    patterns: [/correo electrónico|correo|email/i],
    nameSelectors: ['input[name="email"]', 'input[type="email"]', '#intake-email'],
  },
  {
    key: 'whatsapp',
    patterns: [/whatsapp|teléfono|telefono/i],
    nameSelectors: ['input[name="whatsapp"]', 'input[type="tel"]', '#intake-whatsapp'],
  },
  {
    key: 'marca',
    patterns: [/marca|nombre de tu marca|inmobiliaria/i],
    nameSelectors: ['input[name="marca"]', 'textarea[name="marca"]', '#intake-marca'],
  },
  {
    key: 'ofertaPrioritaria',
    patterns: [/oferta prioritaria|oferta principal|servicio o propiedad/i],
    nameSelectors: ['[name="ofertaPrioritaria"]', '#intake-ofertaPrioritaria'],
  },
  {
    key: 'publico',
    patterns: [/público|audiencia|cliente ideal|clientes que quieres atraer/i],
    nameSelectors: ['[name="publico"]', '#intake-publico'],
  },
  {
    key: 'zona',
    patterns: [/zona|sectores|ubicación|ciudad/i],
    nameSelectors: ['[name="zona"]', '#intake-zona'],
  },
  {
    key: 'presupuestoComprador',
    patterns: [/presupuesto del comprador|rango de precio|ticket/i],
    nameSelectors: ['[name="presupuestoComprador"]', '#intake-presupuestoComprador'],
  },
  {
    key: 'pruebaConfianza',
    patterns: [/prueba de confianza|credenciales|experiencia|testimonios/i],
    nameSelectors: ['[name="pruebaConfianza"]', '#intake-pruebaConfianza'],
  },
  {
    key: 'tono',
    patterns: [/tono|dirección visual|estilo/i],
    nameSelectors: ['[name="tono"]', '#intake-tono'],
  },
  {
    key: 'materiales',
    patterns: [/materiales|fotos|videos|enlaces/i],
    nameSelectors: ['[name="materiales"]', '#intake-materiales'],
  },
  {
    key: 'accionPrincipal',
    patterns: [/acción principal|llamado a la acción|objetivo principal/i],
    nameSelectors: ['[name="accionPrincipal"]', '#intake-accionPrincipal'],
  },
  {
    key: 'atencionContactos',
    patterns: [/atención de contactos|quién atiende|horario de atención/i],
    nameSelectors: ['[name="atencionContactos"]', '#intake-atencionContactos'],
  },
  {
    key: 'presupuestoProyecto',
    patterns: [/presupuesto del proyecto|presupuesto disponible|inversión para el proyecto/i],
    nameSelectors: ['[name="presupuestoProyecto"]', '#intake-presupuestoProyecto'],
  },
  {
    key: 'aprobador',
    patterns: [/aprobador|quién aprueba|persona responsable de aprobar/i],
    nameSelectors: ['[name="aprobador"]', '#intake-aprobador'],
  },
];

async function findVisibleField(page: Page, descriptor: FieldDescriptor): Promise<Locator | null> {
  for (const sel of descriptor.nameSelectors) {
    const loc = page.locator(sel).first();
    if ((await loc.count()) > 0 && (await loc.isVisible())) {
      return loc;
    }
  }
  for (const pattern of descriptor.patterns) {
    const byLabel = page.getByLabel(pattern).first();
    if ((await byLabel.count()) > 0 && (await byLabel.isVisible())) {
      return byLabel;
    }
    const byPlaceholder = page.getByPlaceholder(pattern).first();
    if ((await byPlaceholder.count()) > 0 && (await byPlaceholder.isVisible())) {
      return byPlaceholder;
    }
  }
  return null;
}

export async function fillVisibleIntakeStepFields(
  page: Page,
  payload: IntakeSubmissionPayload,
  filledKeys: Set<string>,
): Promise<void> {
  const flatValues: Record<string, string> = {
    name: payload.name,
    email: payload.email,
    whatsapp: payload.whatsapp,
    ...payload.answers,
  };

  for (const field of INTAKE_FIELDS) {
    if (filledKeys.has(field.key)) {
      continue;
    }
    const locator = await findVisibleField(page, field);
    if (!locator) {
      continue;
    }
    const tagName = await locator.evaluate((el) => el.tagName.toLowerCase());
    const value = flatValues[field.key];
    if (tagName === 'select') {
      await locator.selectOption(value);
    } else {
      await locator.fill(value);
    }
    filledKeys.add(field.key);
  }
}

export interface SubmittedProjectResult {
  project: {
    id: string;
    request_code?: string;
    requestCode?: string;
    status: string;
    current_version?: number;
    currentVersion?: number;
  };
  deduplicated: boolean;
  status: number;
}

export function extractRequestCode(project: {
  request_code?: string;
  requestCode?: string;
  id: string;
}): string {
  return project.request_code ?? project.requestCode ?? project.id;
}

export async function fillAndSubmitFormulario(
  page: Page,
  payload: IntakeSubmissionPayload,
): Promise<SubmittedProjectResult> {
  await page.goto('/formulario');
  await expect(page.locator('form')).toBeVisible();

  const filledKeys = new Set<string>();

  for (let step = 1; step <= 4; step += 1) {
    await fillVisibleIntakeStepFields(page, payload, filledKeys);

    const submitBtn = page
      .getByRole('button', {
        name: /enviar cuestionario|enviar solicitud|enviar respuestas|solicitar propuesta|^enviar$/i,
      })
      .first();

    if ((await submitBtn.count()) > 0 && (await submitBtn.isVisible())) {
      const responsePromise = page.waitForResponse(
        (res) => res.url().includes('/api/projects') && res.request().method() === 'POST',
      );
      await submitBtn.click();
      const response = await responsePromise;
      const body = (await response.json()) as {
        project: SubmittedProjectResult['project'];
        deduplicated: boolean;
      };
      return {
        project: body.project,
        deduplicated: body.deduplicated,
        status: response.status(),
      };
    }

    const nextBtn = page
      .getByRole('button', { name: /siguiente|continuar|paso siguiente/i })
      .first();
    await expect(nextBtn).toBeVisible();
    await nextBtn.click();
  }

  throw new Error('Could not complete 4-step /formulario submission');
}

export async function loginAdminViaUi(page: Page, password = ADMIN_PASSWORD): Promise<void> {
  await page.goto('/panel');
  const passwordInput = page.locator('input[type="password"]').first();
  await expect(passwordInput).toBeVisible();
  await passwordInput.fill(password);

  const loginBtn = page
    .getByRole('button', { name: /entrar|iniciar sesión|ingresar|acceder/i })
    .first();
  const loginPromise = page.waitForResponse(
    (res) => res.url().includes('/api/admin/login') && res.request().method() === 'POST',
  );
  await loginBtn.click();
  const loginRes = await loginPromise;
  expect(loginRes.status()).toBe(200);
}

export async function openProjectInPanel(
  page: Page,
  projectMatcher: string,
): Promise<void> {
  const matcherRe = new RegExp(escapeRegex(projectMatcher), 'i');
  const projectBtn = page
    .locator('aside')
    .getByRole('button', { name: matcherRe })
    .first();
  await expect(projectBtn).toBeVisible();
  await projectBtn.click();

  const detailPanel = page.locator('aside + div');
  await expect(detailPanel.getByText(matcherRe).first()).toBeVisible();
  await expect(page.locator('#proposal-json-editor')).toBeVisible();
}

export async function createProposalInPanelViaUi(
  page: Page,
  options: {
    jsonText: string;
    pdfBuffer?: Buffer;
    pdfFilename?: string;
  },
): Promise<{
  status: number;
  responseBody: Record<string, unknown>;
  token: string;
  proposalUrl: string;
}> {
  const labeledJson = page.getByLabel(/json|propuesta estructurada|pegar/i).first();
  const jsonInput =
    (await labeledJson.count()) > 0
      ? labeledJson
      : page.locator('textarea:not([readonly])').last();
  await expect(jsonInput).toBeVisible();
  await jsonInput.fill(options.jsonText);

  if (options.pdfBuffer) {
    const labeledFile = page.getByLabel(/seleccionar PDF revisado para publicar/i).first();
    const fileInput =
      (await labeledFile.count()) > 0
        ? labeledFile
        : page.locator('input[type="file"]').last();
    await expect(fileInput).toBeAttached();
    await fileInput.setInputFiles({
      name: options.pdfFilename ?? 'propuesta-revisada.pdf',
      mimeType: 'application/pdf',
      buffer: options.pdfBuffer,
    });
  }

  const saveBtn = page
    .getByRole('button', {
      name: /guardar propuesta|crear propuesta|publicar propuesta|emitir propuesta|guardar versión/i,
    })
    .first();
  await expect(saveBtn).toBeVisible();

  const resPromise = page.waitForResponse(
    (res) =>
      /\/api\/admin\/projects\/[^/]+\/proposals$/.test(new URL(res.url()).pathname) &&
      res.request().method() === 'POST',
  );
  await saveBtn.click();
  const response = await resPromise;
  const responseBody = (await response.json()) as Record<string, unknown>;

  const proposalObj = (responseBody.proposal ?? responseBody) as Record<string, unknown>;
  const token = String(proposalObj.token ?? '');
  const proposalUrl = `/propuesta/${token}`;
  return {
    status: response.status(),
    responseBody,
    token,
    proposalUrl,
  };
}

export async function replaceProposalPdfInPanelViaUi(
  page: Page,
  version: number,
  pdfBuffer: Buffer,
  pdfFilename = `propuesta-v${version}-revisada.pdf`,
): Promise<number> {
  const versionInput = page.getByLabel(new RegExp(`para versión ${version}\\b`, 'i')).first();
  const fileInputs = page.locator('input[type="file"]');
  const targetInput =
    (await versionInput.count()) > 0 ? versionInput : fileInputs.first();
  await expect(targetInput).toBeAttached();
  await targetInput.setInputFiles({
    name: pdfFilename,
    mimeType: 'application/pdf',
    buffer: pdfBuffer,
  });

  const uploadBtn = page
    .locator('button')
    .filter({
      hasText: new RegExp(`(?:adjuntar|subir|reemplazar).*v${version}\\b`, 'i'),
    })
    .first();

  const resPromise = page.waitForResponse(
    (res) =>
      new RegExp(`/api/admin/projects/[^/]+/proposals/${version}/pdf$`).test(
        new URL(res.url()).pathname,
      ) && res.request().method() === 'POST',
  );

  if ((await uploadBtn.count()) > 0 && (await uploadBtn.isVisible())) {
    await uploadBtn.click();
  }

  const res = await resPromise;
  return res.status();
}

export async function submitClientFeedbackViaUi(
  page: Page,
  options: {
    decision: 'changes_requested' | 'approved';
    approverName: string;
    comments: string;
  },
): Promise<{ status: number; body: Record<string, unknown> }> {
  const nameInput = page
    .getByLabel(/nombre|aprobador|quién aprueba/i)
    .first()
    .or(page.locator('input[type="text"]').first());
  await expect(nameInput).toBeVisible();
  await nameInput.fill(options.approverName);

  const commentsInput = page
    .getByLabel(/comentarios|cambios|observaciones/i)
    .first()
    .or(page.locator('textarea').first());
  await expect(commentsInput).toBeVisible();
  await commentsInput.fill(options.comments);

  const decisionRadioOrButton =
    options.decision === 'approved'
      ? page
          .getByRole('button', { name: /aprobar propuesta|aprobar versión|aprobar proyecto/i })
          .or(page.getByRole('radio', { name: /aprobar/i }))
          .first()
      : page
          .getByRole('button', { name: /solicitar cambios|pedir cambios/i })
          .or(page.getByRole('radio', { name: /solicitar cambios|cambios/i }))
          .first();

  await expect(decisionRadioOrButton).toBeVisible();

  const feedbackPromise = page.waitForResponse(
    (res) =>
      /\/api\/proposals\/[^/]+\/feedback$/.test(new URL(res.url()).pathname) &&
      res.request().method() === 'POST',
  );

  const tagName = await decisionRadioOrButton.evaluate((el) => el.tagName.toLowerCase());
  if (tagName === 'input') {
    await decisionRadioOrButton.check();
    const submitBtn = page
      .getByRole('button', { name: /enviar|confirmar/i })
      .first();
    await submitBtn.click();
  } else {
    await decisionRadioOrButton.click();
  }

  const res = await feedbackPromise;
  const body = (await res.json()) as Record<string, unknown>;
  return { status: res.status(), body };
}

export async function captureProposalRequestShape(
  page: Page,
  options: {
    jsonText: string;
    pdfBuffer?: Buffer;
    pdfFilename?: string;
  },
): Promise<{
  postData: unknown;
  status: number;
  responseBody: Record<string, unknown>;
  token: string;
}> {
  const labeledJson = page.getByLabel(/json|propuesta estructurada|pegar/i).first();
  const jsonInput =
    (await labeledJson.count()) > 0
      ? labeledJson
      : page.locator('textarea:not([readonly])').last();
  await expect(jsonInput).toBeVisible();
  await jsonInput.fill(options.jsonText);

  if (options.pdfBuffer) {
    const labeledFile = page.getByLabel(/seleccionar PDF revisado para publicar/i).first();
    const fileInput =
      (await labeledFile.count()) > 0
        ? labeledFile
        : page.locator('input[type="file"]').last();
    await expect(fileInput).toBeAttached();
    await fileInput.setInputFiles({
      name: options.pdfFilename ?? 'propuesta-revisada.pdf',
      mimeType: 'application/pdf',
      buffer: options.pdfBuffer,
    });
  }

  const saveBtn = page
    .getByRole('button', {
      name: /guardar propuesta|crear propuesta|publicar propuesta|emitir propuesta|guardar versión/i,
    })
    .first();
  await expect(saveBtn).toBeVisible();

  const reqPromise = page.waitForRequest(
    (req) =>
      /\/api\/admin\/projects\/[^/]+\/proposals$/.test(new URL(req.url()).pathname) &&
      req.method() === 'POST',
  );
  const resPromise = page.waitForResponse(
    (res) =>
      /\/api\/admin\/projects\/[^/]+\/proposals$/.test(new URL(res.url()).pathname) &&
      res.request().method() === 'POST',
  );

  await saveBtn.click();
  const [req, response] = await Promise.all([reqPromise, resPromise]);
  let postData: unknown = null;
  try {
    postData = req.postDataJSON();
  } catch {
    postData = req.postData();
  }
  const responseBody = (await response.json()) as Record<string, unknown>;
  const proposalObj = (responseBody.proposal ?? responseBody) as Record<string, unknown>;
  const token = String(proposalObj.token ?? '');
  return { postData, status: response.status(), responseBody, token };
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
