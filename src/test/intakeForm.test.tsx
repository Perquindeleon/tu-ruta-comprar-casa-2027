import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  MAX_INTAKE_ANSWER_LENGTH as SERVER_MAX_INTAKE_ANSWER_LENGTH,
  validateIntakePayload,
} from '../../functions/lib/validation.ts';
import { IntakeFormPage } from '../portal/pages/IntakeFormPage.tsx';
import { PrivacyPage } from '../portal/pages/PrivacyPage.tsx';
import {
  MAX_INTAKE_ANSWER_LENGTH,
  POR_DEFINIR_VALUE,
  buildIntakePayload,
  createEmptyIntakeState,
  generateClientSubmissionId,
  getFirstErrorStep,
  isValidEmail,
  validateIntakeForm,
  validateIntakeStep,
  type IntakeFormState,
} from '../portal/utils/intakeValidation.ts';
import { normalizePathname, resolveAppRoute } from '../portal/utils/routing.ts';

function makeValidFormState(overrides?: Partial<IntakeFormState>): IntakeFormState {
  return {
    name: 'Camila Duarte',
    email: 'Camila.Duarte@RealtySD.do',
    whatsapp: '+1 (809) 555-0199',
    answers: {
      marca: 'Duarte Living SD',
      ofertaPrioritaria: 'Apartamentos en Piantini y Naco desde USD 185,000',
      publico: 'Familias jóvenes y compradores dominicanos en el exterior',
      zona: 'Piantini, Naco y Evaristo Morales, Santo Domingo',
      presupuestoComprador: 'USD 185,000 - USD 320,000',
      pruebaConfianza: '42 cierres exitosos en Polígono Central desde 2021',
      tono: 'Cercano, claro, elegante y sin promesas exageradas',
      materiales: 'Fotos de 3 proyectos listos, logo SVG y 5 testimonios en video',
      accionPrincipal: 'Agendar llamada de calificación por WhatsApp',
      atencionContactos: 'Camila responde directo de 9am a 7pm',
      presupuestoProyecto: 'USD 400 - USD 600',
      aprobador: 'Camila Duarte (Directora Comercial)',
    },
    ...overrides,
  };
}

describe('Portal routing isolation', () => {
  it('normalizes pathnames consistently while preserving root', () => {
    expect(normalizePathname('/')).toBe('/');
    expect(normalizePathname('')).toBe('/');
    expect(normalizePathname('///')).toBe('/');
    expect(normalizePathname('/formulario')).toBe('/formulario');
    expect(normalizePathname('/formulario/')).toBe('/formulario');
    expect(normalizePathname('/Formulario///')).toBe('/formulario');
    expect(normalizePathname('/PRIVACIDAD/')).toBe('/privacidad');
    expect(normalizePathname('incentivos-florida/')).toBe('/incentivos-florida');
  });

  it('resolves /formulario and /privacidad separately from buyer routes', () => {
    expect(resolveAppRoute('/formulario')).toBe('formulario');
    expect(resolveAppRoute('/formulario/')).toBe('formulario');
    expect(resolveAppRoute('/PRIVACIDAD')).toBe('privacidad');
    expect(resolveAppRoute('/privacidad/')).toBe('privacidad');
    expect(resolveAppRoute('/')).toBe('buyer');
    expect(resolveAppRoute('/incentivos-florida')).toBe('buyer');
    expect(resolveAppRoute('/incentivos-florida/')).toBe('buyer');
    expect(resolveAppRoute('/desconocida')).toBe('not_found');
  });
});

describe('Client intake validation and server parity', () => {
  it('generates distinct clientSubmissionId values', () => {
    const id1 = generateClientSubmissionId();
    const id2 = generateClientSubmissionId();
    expect(id1.startsWith('sub-')).toBe(true);
    expect(id2.startsWith('sub-')).toBe(true);
    expect(id1).not.toBe(id2);
    expect(id1.length).toBeGreaterThanOrEqual(10);
    expect(id1.length).toBeLessThanOrEqual(128);
  });

  it('validates step 1 contact and brand boundaries', () => {
    const empty = createEmptyIntakeState();
    const emptyErrors = validateIntakeStep(1, empty);
    expect(Object.keys(emptyErrors)).toEqual([
      'name',
      'email',
      'whatsapp',
      'answers.marca',
    ]);

    const shortState = makeValidFormState({
      name: 'A',
      email: 'correo-invalido',
      whatsapp: '123456',
      answers: {
        ...makeValidFormState().answers,
        marca: '   ',
      },
    });
    const shortErrors = validateIntakeStep(1, shortState);
    expect(shortErrors.name).toBeTruthy();
    expect(shortErrors.email).toBeTruthy();
    expect(shortErrors.whatsapp).toBeTruthy();
    expect(shortErrors['answers.marca']).toBeTruthy();

    const tooLongState = makeValidFormState({
      name: 'N'.repeat(121),
      email: `${'a'.repeat(246)}@test.com`, // 255 chars (> 254 limit)
      whatsapp: '1234567890123456',
    });
    const longErrors = validateIntakeStep(1, tooLongState);
    expect(longErrors.name).toBeTruthy();
    expect(longErrors.email).toBeTruthy();
    expect(longErrors.whatsapp).toBeTruthy();

    const exactMinState = makeValidFormState({
      name: 'Ana',
      email: 'ana@realtysd.do',
      whatsapp: '8095551',
      answers: {
        ...makeValidFormState().answers,
        marca: 'A',
      },
    });
    expect(validateIntakeStep(1, exactMinState)).toEqual({});
    expect(isValidEmail('ana@realtysd.do')).toBe(true);
    expect(isValidEmail('a'.repeat(250) + '@b.co')).toBe(false);
  });

  it('validates steps 2, 3, and 4 and accepts "por definir" on all 12 guide fields', () => {
    const porDefinirState = makeValidFormState({
      answers: {
        marca: POR_DEFINIR_VALUE,
        ofertaPrioritaria: POR_DEFINIR_VALUE,
        publico: POR_DEFINIR_VALUE,
        zona: POR_DEFINIR_VALUE,
        presupuestoComprador: POR_DEFINIR_VALUE,
        pruebaConfianza: POR_DEFINIR_VALUE,
        tono: POR_DEFINIR_VALUE,
        materiales: POR_DEFINIR_VALUE,
        accionPrincipal: POR_DEFINIR_VALUE,
        atencionContactos: POR_DEFINIR_VALUE,
        presupuestoProyecto: POR_DEFINIR_VALUE,
        aprobador: POR_DEFINIR_VALUE,
      },
    });

    expect(validateIntakeStep(1, porDefinirState)).toEqual({});
    expect(validateIntakeStep(2, porDefinirState)).toEqual({});
    expect(validateIntakeStep(3, porDefinirState)).toEqual({});
    expect(validateIntakeStep(4, porDefinirState)).toEqual({});
    expect(validateIntakeForm(porDefinirState).valid).toBe(true);

    const payload = buildIntakePayload(porDefinirState, '  sub-123  ');
    const serverCheck = validateIntakePayload(payload);
    expect(serverCheck.valid).toBe(true);
  });

  it('rejects answers exceeding MAX_INTAKE_ANSWER_LENGTH (10000 chars) and whitespace-only strings', () => {
    expect(MAX_INTAKE_ANSWER_LENGTH).toBe(10_000);
    expect(SERVER_MAX_INTAKE_ANSWER_LENGTH).toBe(MAX_INTAKE_ANSWER_LENGTH);

    const base = makeValidFormState();
    const invalidStep2 = makeValidFormState({
      answers: {
        ...base.answers,
        ofertaPrioritaria: '   ',
        zona: 'Z'.repeat(MAX_INTAKE_ANSWER_LENGTH + 1),
      },
    });
    const step2Errors = validateIntakeStep(2, invalidStep2);
    expect(step2Errors['answers.ofertaPrioritaria']).toBeTruthy();
    expect(step2Errors['answers.zona']).toMatch(/10000 caracteres/i);
    expect(step2Errors['answers.zona']).not.toMatch(/obligatorio/i);
    expect(step2Errors['answers.publico']).toBeUndefined();

    const step3Errors = validateIntakeStep(3, makeValidFormState({
      answers: { ...base.answers, materiales: '' },
    }));
    expect(step3Errors['answers.materiales']).toBeTruthy();

    const step4Errors = validateIntakeStep(4, makeValidFormState({
      answers: { ...base.answers, aprobador: '  \t  ' },
    }));
    expect(step4Errors['answers.aprobador']).toBeTruthy();
  });

  it('accepts long guide answers (2500+ and exact 10000 chars) and enforces 1:1 error parity above 10000 chars', () => {
    const longMateriales = `${'Material autorizado en Drive para proyecto inmobiliario. '.repeat(45)}TAIL_2500_PLUS`;
    expect(longMateriales.length).toBeGreaterThan(2500);
    const exactMaxOferta = 'O'.repeat(MAX_INTAKE_ANSWER_LENGTH);

    const longValidState = makeValidFormState({
      answers: {
        ...makeValidFormState().answers,
        materiales: longMateriales,
        ofertaPrioritaria: exactMaxOferta,
      },
    });
    expect(validateIntakeStep(2, longValidState)).toEqual({});
    expect(validateIntakeStep(3, longValidState)).toEqual({});
    expect(validateIntakeForm(longValidState).valid).toBe(true);

    const serverValid = validateIntakePayload(
      buildIntakePayload(longValidState, 'sub-long-valid')
    );
    expect(serverValid.valid).toBe(true);
    if (serverValid.valid) {
      expect(serverValid.value.answers.materiales).toBe(longMateriales);
      expect(serverValid.value.answers.ofertaPrioritaria).toHaveLength(
        MAX_INTAKE_ANSWER_LENGTH
      );
    }

    const overLimitState = makeValidFormState({
      answers: {
        ...makeValidFormState().answers,
        materiales: 'M'.repeat(MAX_INTAKE_ANSWER_LENGTH + 1),
      },
    });
    const clientOver = validateIntakeForm(overLimitState);
    const serverOver = validateIntakePayload(buildIntakePayload(overLimitState));
    expect(clientOver.valid).toBe(false);
    expect(serverOver.valid).toBe(false);
    if (!clientOver.valid && !serverOver.valid) {
      expect(Object.keys(clientOver.fieldErrors)).toEqual(['answers.materiales']);
      expect(Object.keys(serverOver.fieldErrors)).toEqual(['answers.materiales']);
      expect(clientOver.fieldErrors['answers.materiales']).toBe(
        'Este campo no puede superar los 10000 caracteres.'
      );
      expect(serverOver.fieldErrors['answers.materiales']).toBe(
        'Este campo no puede superar los 10000 caracteres.'
      );
      expect(serverOver.fieldErrors['answers.materiales']).not.toMatch(
        /obligatorio/i
      );
    }
  });

  it('maps fieldErrors back to the earliest invalid wizard step', () => {
    expect(getFirstErrorStep({})).toBe(1);
    expect(getFirstErrorStep({ 'answers.aprobador': 'err' })).toBe(4);
    expect(getFirstErrorStep({ 'answers.materiales': 'err', 'answers.aprobador': 'err' })).toBe(3);
    expect(getFirstErrorStep({ 'answers.zona': 'err', 'answers.materiales': 'err' })).toBe(2);
    expect(getFirstErrorStep({ email: 'err', 'answers.zona': 'err' })).toBe(1);
    expect(getFirstErrorStep({ 'answers.marca': 'err', 'answers.publico': 'err' })).toBe(1);
  });

  it('maintains 1:1 parity with functions/lib/validation.ts validateIntakePayload', () => {
    const validState = makeValidFormState();
    const submissionId = generateClientSubmissionId();
    const clientValidation = validateIntakeForm(validState);
    expect(clientValidation.valid).toBe(true);

    const payload = buildIntakePayload(validState, submissionId);
    const serverValidation = validateIntakePayload(payload);
    expect(serverValidation.valid).toBe(true);
    if (serverValidation.valid) {
      expect(serverValidation.value.email).toBe('camila.duarte@realtysd.do');
      expect(serverValidation.value.clientSubmissionId).toBe(submissionId);
      expect(serverValidation.value.answers.marca).toBe('Duarte Living SD');
    }

    const brokenState = makeValidFormState({
      email: 'not-an-email',
      whatsapp: '12345',
    });
    const brokenClient = validateIntakeForm(brokenState);
    const brokenServer = validateIntakePayload(buildIntakePayload(brokenState));
    expect(brokenClient.valid).toBe(false);
    expect(brokenServer.valid).toBe(false);
    if (!brokenClient.valid && !brokenServer.valid) {
      expect(Object.keys(brokenClient.fieldErrors).sort()).toEqual(
        Object.keys(brokenServer.fieldErrors).sort()
      );
    }
  });
});

describe('Portal SSR markup and buyer storage isolation', () => {
  it('renders IntakeFormPage with Spanish 4-step copy, §2/§7 notices, and portal nav links', () => {
    const html = renderToStaticMarkup(<IntakeFormPage />);

    expect(html).toContain('Perquin — Web y Contenido');
    expect(html).toContain('Paso 1 de 4');
    expect(html).toContain('Paso 1 — Contacto y marca');
    expect(html).toContain('15–20 minutos');
    expect(html).toContain('por definir');
    expect(html).toContain('No pedimos contraseñas, códigos de verificación, documentos de identidad ni datos bancarios');
    expect(html).toContain('href="/formulario"');
    expect(html).toContain('href="/privacidad"');
    expect(html).toContain('href="/comprar-casa"');
    expect(html).toContain('Ir a la guía de compradores');
    expect(html).not.toContain('tu_ruta_2027_data');
  });

  it('renders PrivacyPage with explicit /formulario vs local buyer guide distinction', () => {
    const html = renderToStaticMarkup(<PrivacyPage />);

    expect(html).toContain('Perquin de León');
    expect(html).toContain('perquindeleon.com');
    expect(html).toContain('/formulario');
    expect(html).toContain('Cloudflare Pages / D1');
    expect(html).toContain('/propuesta/[token]');
    expect(html).toContain('/api/ruta55/intake');
    expect(html).toContain('localStorage');
    expect(html).toContain('Seguro Social (SSN)');
    expect(html).toContain('info@perquindeleon.com');
    expect(html).not.toContain('tu_ruta_2027_data');
  });

  it('never reads or writes localStorage or tu_ruta_2027_data during portal validation or rendering', () => {
    const getItemSpy = vi.fn(() => {
      throw new Error('Portal must never call localStorage.getItem');
    });
    const setItemSpy = vi.fn(() => {
      throw new Error('Portal must never call localStorage.setItem');
    });
    const removeItemSpy = vi.fn(() => {
      throw new Error('Portal must never call localStorage.removeItem');
    });

    const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: getItemSpy,
        setItem: setItemSpy,
        removeItem: removeItemSpy,
        clear: vi.fn(),
        key: vi.fn(),
        length: 0,
      },
    });

    try {
      expect(resolveAppRoute('/formulario')).toBe('formulario');
      expect(resolveAppRoute('/privacidad')).toBe('privacidad');
      const state = makeValidFormState();
      expect(validateIntakeForm(state).valid).toBe(true);
      expect(buildIntakePayload(state, generateClientSubmissionId()).name).toBe('Camila Duarte');
      expect(renderToStaticMarkup(<IntakeFormPage />)).toContain('Paso 1 de 4');
      expect(renderToStaticMarkup(<PrivacyPage />)).toContain('Cloudflare Pages / D1');

      expect(getItemSpy).not.toHaveBeenCalled();
      expect(setItemSpy).not.toHaveBeenCalled();
      expect(removeItemSpy).not.toHaveBeenCalled();
    } finally {
      if (originalStorage) {
        Object.defineProperty(globalThis, 'localStorage', originalStorage);
      } else {
        Reflect.deleteProperty(globalThis, 'localStorage');
      }
    }

    const portalFiles = [
      'src/portal/utils/routing.ts',
      'src/portal/utils/intakeValidation.ts',
      'src/portal/components/PortalLayout.tsx',
      'src/portal/pages/IntakeFormPage.tsx',
      'src/portal/pages/PrivacyPage.tsx',
    ];

    for (const relPath of portalFiles) {
      const content = readFileSync(resolve(process.cwd(), relPath), 'utf8');
      expect(content).not.toContain('tu_ruta_2027_data');
      expect(content).not.toContain('LanguageContext');
      expect(content).not.toContain('AssistantChatbot');
    }
  });

  it('guards IntakeFormPage against Step 3->4 submit reuse, sync double-click, and sub-44px touch targets', () => {
    const html = renderToStaticMarkup(<IntakeFormPage />);
    expect(html).toContain('min-h-[44px]');
    expect(html).not.toContain('min-h-[36px]');
    expect(html).not.toContain('min-h-[40px]');

    const intakeSource = readFileSync(
      resolve(process.cwd(), 'src/portal/pages/IntakeFormPage.tsx'),
      'utf8'
    );
    expect(intakeSource).toContain('key="wizard-next-button"');
    expect(intakeSource).toContain('key="wizard-submit-button"');
    expect(intakeSource).toContain('isSubmittingRef');
    expect(intakeSource).toContain('MAX_INTAKE_ANSWER_LENGTH');
    expect(intakeSource).not.toContain('maxLength={2000}');
    expect(intakeSource).not.toContain('min-h-[36px]');
    expect(intakeSource).not.toContain('min-h-[40px]');
  });

  it('persists SPA language across all 4 Realtor wizard steps without mixing ES/EN', async () => {
    const { getIntakeCopy } = await import('../portal/utils/intakeI18n.ts');

    const enHtml = renderToStaticMarkup(<IntakeFormPage initialLang="en" />);
    expect(enHtml).toContain('Step 1 of 4');
    expect(enHtml).toContain('Step 1 — Contact &amp; Brand');
    expect(enHtml).toContain('Full name');
    expect(enHtml).toContain('Brand or professional name');
    expect(enHtml).toContain('Security notice:');
    expect(enHtml).not.toContain('Paso 1 de 4');
    expect(enHtml).not.toContain('Marca o nombre profesional');

    const esHtml = renderToStaticMarkup(<IntakeFormPage initialLang="es" />);
    expect(esHtml).toContain('Paso 1 de 4');
    expect(esHtml).toContain('Nombre completo');
    expect(esHtml).toContain('Marca o nombre profesional');
    expect(esHtml).not.toContain('Step 1 of 4');
    expect(esHtml).not.toContain('Brand or professional name');

    const copyEs = getIntakeCopy(false);
    const copyEn = getIntakeCopy(true);
    expect(copyEs.tbdValue).toBe('por definir');
    expect(copyEn.tbdValue).toBe('TBD');
    expect(copyEn.ofertaLabel).not.toBe(copyEs.ofertaLabel);
    expect(copyEn.pruebaConfianzaLabel).not.toBe(copyEs.pruebaConfianzaLabel);
    expect(copyEn.aprobadorLabel).not.toBe(copyEs.aprobadorLabel);
  });
});
