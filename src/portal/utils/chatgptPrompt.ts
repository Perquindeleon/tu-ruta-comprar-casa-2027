import type { IntakeAnswers, ProjectRecord } from '../types';

export interface IntakeFieldLabelEntry {
  key: keyof IntakeAnswers;
  label: string;
}

export const INTAKE_FIELD_LABELS: readonly IntakeFieldLabelEntry[] = [
  { key: 'marca', label: 'Marca o nombre profesional' },
  { key: 'ofertaPrioritaria', label: 'Oferta prioritaria' },
  { key: 'publico', label: 'Comprador ideal / público prioritario' },
  { key: 'zona', label: 'Zonas prioritarias' },
  { key: 'presupuestoComprador', label: 'Presupuesto estimado del comprador' },
  { key: 'pruebaConfianza', label: 'Pruebas de confianza y respaldo' },
  { key: 'tono', label: 'Tono y dirección visual' },
  { key: 'materiales', label: 'Materiales disponibles (fotos, logo, enlaces)' },
  { key: 'accionPrincipal', label: 'Acción principal que quieres lograr' },
  { key: 'atencionContactos', label: 'Atención de contactos y horarios' },
  {
    key: 'presupuestoProyecto',
    label: 'Presupuesto de referencia para el piloto',
  },
  { key: 'aprobador', label: 'Persona responsable de aprobar' },
];

export const CHATGPT_SECTION_9_INSTRUCTION = [
  'Actúa como estratega de contenido y responsable de proyecto para una realtor. Adjunto el cuestionario contestado y los materiales autorizados. Primero crea una ficha que separe hechos confirmados, recomendaciones y pendientes. Detecta solo los vacíos que impidan definir público, oferta, contacto, alcance, presupuesto o permisos. No inventes experiencia, testimonios, propiedades, precios, rendimientos ni aprobaciones.',
  'Después prepara una propuesta para que la clienta la revise: objetivo, público, posicionamiento, dirección visual, esquema de miniweb, plan de reels, un guion completo, un caption de muestra, entregables, revisiones, aportes de la clienta, calendario, costo del trabajo, gastos externos, exclusiones y métricas. Usa español claro y profesional sin exageraciones. Si falta información, marca el campo como pendiente y explica qué decisión depende de él. Verifica con fuentes actuales las afirmaciones externas que se proponga publicar.',
  'Antes de la aprobación, prepara únicamente la propuesta y las muestras necesarias para revisarla. Una vez aprobada una versión concreta, ejecuta lo autorizado y solicita aprobación de los materiales finales para publicar. No crees ni publiques una campaña, gastes dinero o contactes a la clienta en mi nombre sin autorización expresa para esa acción.',
].join('\n\n');

const PROPOSAL_JSON_SCHEMA_GUIDE = `{
  "title": "string (1..200) — Título general de la propuesta",
  "summary": "string (1..4000) — Resumen ejecutivo y objetivo del piloto",
  "audience": "string (1..2000) — Público prioritario y criterio de calificación",
  "positioning": "string (1..2000) — Posicionamiento y diferenciador",
  "headline": "string (1..500) — Mensaje o titular central propuesto",
  "colors": [
    "string (exactamente 3 colores, p. ej. '#102C46 — Azul marino')",
    "string",
    "string"
  ],
  "sections": {
    "facts": ["string[] (>=1) — Hechos confirmados por la clienta"],
    "pending": ["string[] (puede ser []) — Pendientes por confirmar antes de producir"],
    "pageOutline": [
      {
        "section": "string (1..300) — Ej.: 1. Portada",
        "purpose": "string (1..1000) — Qué resuelve esta sección",
        "notes": "string opcional (1..1000)"
      }
    ],
    "sampleScript": "string (1..6000) — Un guion completo de muestra (40–55 s)",
    "sampleCaption": "string (1..3000) — Un caption de muestra listo para evaluar tono"
  },
  "reels": [
    {
      "title": "string (1..300) — Pieza y tema",
      "hook": "string (1..1000) — Gancho inicial",
      "description": "string (1..2000) — Desarrollo, acción deseada y material necesario"
    }
  ],
  "scope": ["string[] (>=1) — Entregables concretos incluidos en el piloto"],
  "schedule": {
    "startCondition": "string (1..1000) — Condición de inicio (aprobación + materiales)",
    "milestones": [
      { "name": "string (1..300)", "timing": "string (1..300)" }
    ]
  },
  "fees": {
    "pilotPrice": "string (1..200) — Honorarios formales propuestos por Perquin (independiente del presupuesto del cuestionario)",
    "currency": "string (1..50) — Moneda (p. ej. USD o DOP)",
    "externalCosts": "string (1..1000) — Gastos externos separados (dominio, alojamiento, pauta, herramientas)",
    "paymentTerms": "string (1..1000) — Condiciones de pago o piloto",
    "note": "string (1..1500) — Aclaración de vigencia y alcance de tarifa"
  },
  "exclusions": ["string[] (>=1) — Qué queda fuera del alcance"],
  "responsibilities": {
    "client": ["string[] (>=1) — Aportes y responsabilidades de la clienta"],
    "perquin": ["string[] (>=1) — Responsabilidades de Perquin"]
  },
  "revisions": "string (1..2000) — Rondas de revisión, consolidación y plazos"
}`;

export function buildChatGptProposalPrompt(project: ProjectRecord): string {
  const answersBlock = INTAKE_FIELD_LABELS.map(
    ({ key, label }, index) => `${index + 1}. ${label}: ${project.answers[key]}`
  ).join('\n');

  return [
    '=== INSTRUCCIÓN OPERATIVA (SECCIÓN 9) ===',
    CHATGPT_SECTION_9_INSTRUCTION,
    '',
    '=== DATOS DE LA SOLICITUD ===',
    `Código de solicitud: ${project.requestCode}`,
    `Nombre de contacto: ${project.name}`,
    `Correo electrónico: ${project.email}`,
    `WhatsApp: ${project.whatsapp}`,
    `Fecha de registro: ${project.createdAt}`,
    '',
    '=== CUESTIONARIO CONTESTADO (12 CAMPOS) ===',
    answersBlock,
    '',
    '=== FORMATO JSON REQUERIDO PARA /panel ===',
    'Devuelve exclusivamente un objeto JSON válido (sin texto adicional fuera del JSON) que respete exactamente esta estructura:',
    'Nota importante: el campo "fees" representa los honorarios y costos formales propuestos por Perquin, separados del "Presupuesto de referencia para el piloto" (presupuestoProyecto) expresado en el cuestionario.',
    PROPOSAL_JSON_SCHEMA_GUIDE,
  ].join('\n');
}
