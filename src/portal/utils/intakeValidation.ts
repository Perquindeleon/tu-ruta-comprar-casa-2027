import type { IntakeAnswers, IntakeFormPayload } from '../types.ts';

export type IntakeWizardStep = 1 | 2 | 3 | 4;

export interface IntakeFormState {
  name: string;
  email: string;
  whatsapp: string;
  answers: IntakeAnswers;
}

export const POR_DEFINIR_VALUE = 'por definir';
export const MAX_INTAKE_ANSWER_LENGTH = 10_000;

export const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export const INTAKE_ANSWER_KEYS: readonly (keyof IntakeAnswers)[] = [
  'marca',
  'ofertaPrioritaria',
  'publico',
  'zona',
  'presupuestoComprador',
  'pruebaConfianza',
  'tono',
  'materiales',
  'accionPrincipal',
  'atencionContactos',
  'presupuestoProyecto',
  'aprobador',
];

const STEP_1_ANSWER_KEYS: readonly (keyof IntakeAnswers)[] = ['marca'];
const STEP_2_ANSWER_KEYS: readonly (keyof IntakeAnswers)[] = [
  'ofertaPrioritaria',
  'publico',
  'zona',
  'presupuestoComprador',
];
const STEP_3_ANSWER_KEYS: readonly (keyof IntakeAnswers)[] = [
  'pruebaConfianza',
  'tono',
  'materiales',
];
const STEP_4_ANSWER_KEYS: readonly (keyof IntakeAnswers)[] = [
  'accionPrincipal',
  'atencionContactos',
  'presupuestoProyecto',
  'aprobador',
];

export function createEmptyIntakeState(): IntakeFormState {
  return {
    name: '',
    email: '',
    whatsapp: '',
    answers: {
      marca: '',
      ofertaPrioritaria: '',
      publico: '',
      zona: '',
      presupuestoComprador: '',
      pruebaConfianza: '',
      tono: '',
      materiales: '',
      accionPrincipal: '',
      atencionContactos: '',
      presupuestoProyecto: '',
      aprobador: '',
    },
  };
}

export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (trimmed.length === 0 || trimmed.length > 254) return false;
  return EMAIL_REGEX.test(trimmed);
}

function validateAnswerField(rawValue: string): string | null {
  const trimmed = rawValue.trim();
  if (trimmed.length < 1) {
    return 'Este campo es obligatorio (puedes escribir "por definir").';
  }
  if (trimmed.length > MAX_INTAKE_ANSWER_LENGTH) {
    return `Este campo no puede superar los ${MAX_INTAKE_ANSWER_LENGTH} caracteres.`;
  }
  return null;
}

export function validateIntakeStep(
  step: IntakeWizardStep,
  state: IntakeFormState
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};

  if (step === 1) {
    const trimmedName = state.name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 120) {
      fieldErrors.name = 'Ingresa tu nombre completo (entre 2 y 120 caracteres).';
    }

    if (!isValidEmail(state.email)) {
      fieldErrors.email = 'Ingresa una dirección de correo electrónico válida.';
    }

    const trimmedWhatsapp = state.whatsapp.trim();
    const whatsappDigits = trimmedWhatsapp.replace(/\D/g, '');
    if (
      trimmedWhatsapp.length < 7 ||
      trimmedWhatsapp.length > 40 ||
      whatsappDigits.length < 7 ||
      whatsappDigits.length > 15
    ) {
      fieldErrors.whatsapp = 'Ingresa un número de WhatsApp válido (7 a 15 dígitos).';
    }

    for (const key of STEP_1_ANSWER_KEYS) {
      const err = validateAnswerField(state.answers[key]);
      if (err) fieldErrors[`answers.${key}`] = err;
    }
    return fieldErrors;
  }

  const keysForStep =
    step === 2
      ? STEP_2_ANSWER_KEYS
      : step === 3
        ? STEP_3_ANSWER_KEYS
        : STEP_4_ANSWER_KEYS;

  for (const key of keysForStep) {
    const err = validateAnswerField(state.answers[key]);
    if (err) fieldErrors[`answers.${key}`] = err;
  }

  return fieldErrors;
}

export function validateIntakeForm(
  state: IntakeFormState
):
  | { valid: true; fieldErrors: Record<string, string> }
  | { valid: false; error: string; fieldErrors: Record<string, string> } {
  const fieldErrors: Record<string, string> = {
    ...validateIntakeStep(1, state),
    ...validateIntakeStep(2, state),
    ...validateIntakeStep(3, state),
    ...validateIntakeStep(4, state),
  };

  if (Object.keys(fieldErrors).length > 0) {
    return {
      valid: false,
      error: 'Por favor completa todos los campos obligatorios con formato válido.',
      fieldErrors,
    };
  }

  return { valid: true, fieldErrors: {} };
}

export function buildIntakePayload(
  state: IntakeFormState,
  clientSubmissionId?: string
): IntakeFormPayload {
  const trimmedSubmissionId = clientSubmissionId?.trim();
  const answers = {} as IntakeAnswers;
  for (const key of INTAKE_ANSWER_KEYS) {
    answers[key] = state.answers[key].trim();
  }

  return {
    ...(trimmedSubmissionId ? { clientSubmissionId: trimmedSubmissionId } : {}),
    name: state.name.trim(),
    email: state.email.trim().toLowerCase(),
    whatsapp: state.whatsapp.trim(),
    answers,
  };
}

export function getFirstErrorStep(fieldErrors: Record<string, string>): IntakeWizardStep {
  const keys = Object.keys(fieldErrors);
  if (keys.length === 0) return 1;

  const step1Keys = new Set([
    'name',
    'email',
    'whatsapp',
    'clientSubmissionId',
    'body',
    'answers',
    'answers.marca',
  ]);
  const step2Keys = new Set(STEP_2_ANSWER_KEYS.map((k) => `answers.${k}`));
  const step3Keys = new Set(STEP_3_ANSWER_KEYS.map((k) => `answers.${k}`));
  const step4Keys = new Set(STEP_4_ANSWER_KEYS.map((k) => `answers.${k}`));

  if (keys.some((k) => step1Keys.has(k))) return 1;
  if (keys.some((k) => step2Keys.has(k))) return 2;
  if (keys.some((k) => step3Keys.has(k))) return 3;
  if (keys.some((k) => step4Keys.has(k))) return 4;
  return 1;
}

export function generateClientSubmissionId(): string {
  const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return `sub-${cryptoObj.randomUUID()}`;
  }
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    cryptoObj.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `sub-${hex}`;
  }
  const timePart = Date.now().toString(36);
  const randPart = Math.random().toString(36).slice(2, 12);
  return `sub-${timePart}-${randPart}`;
}
