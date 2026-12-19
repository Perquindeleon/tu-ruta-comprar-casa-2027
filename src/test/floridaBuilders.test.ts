import { describe, it, expect } from 'vitest';
import { 
  FLORIDA_BUILDERS_DATA, 
  classifyOfferStatus,
  getCurrentIncentivesMonthBadge,
  getLiveIncentivesReferenceDate,
  isIncentivesDataPendingReview,
  isOfferActive, 
  getDaysRemaining, 
  BuilderIncentive 
} from '../data/floridaBuildersData';

describe('Florida Builders Data & Expiration Logic', () => {
  it('contains all 11 Central Florida homebuilders with valid fields', () => {
    expect(FLORIDA_BUILDERS_DATA.length).toBe(11);

    FLORIDA_BUILDERS_DATA.forEach((b) => {
      expect(b.id).toBeTruthy();
      expect(b.name).toBeTruthy();
      expect(b.rateNumeric).toBeGreaterThan(0);
      expect(b.closingNumeric).toBeGreaterThan(0);
      expect(['fixed', 'buydown', 'arm']).toContain(b.rateType);
      expect(b.expirationDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(b.isBalloon).toBe(false);
      expect(b.balloonText).toBeTruthy();
      expect(b.counties.length).toBeGreaterThan(0);
    });
  });

  it('correctly determines whether an offer is active or expired based on date', () => {
    const mockOffer: BuilderIncentive = {
      id: 'test-builder',
      name: 'Test Builder',
      promoName: 'Test Promo',
      rate: '4.99%',
      rateNumeric: 4.99,
      rateType: 'fixed',
      structureTag: 'Tasa Fija 30 Años',
      structureDesc: 'Préstamo fijo 30 años',
      isBalloon: false,
      balloonText: 'Sin Balloon',
      closingCredits: '$20,000',
      closingNumeric: 20000,
      closingDetails: 'Créditos de cierre',
      firstTimePerk: 'Electrodomésticos incluidos',
      counties: ['Orange'],
      keyAreas: 'Orlando',
      lender: 'Test Mortgage',
      contractDeadline: 'Hasta 30 de Noviembre de 2026',
      closingDeadline: 'Cierre antes de fin de año',
      expirationDate: '2026-11-30',
      link: 'https://example.com',
      badge: 'Test'
    };

    // Active test: Nov 5, 2026
    const activeDate = new Date(2026, 10, 5, 12, 0, 0); // month 10 = Nov
    expect(isOfferActive(mockOffer, activeDate)).toBe(true);

    // Active test: Nov 30, 2026 23:00 (1 hour before expiry)
    const exactDayDate = new Date(2026, 10, 30, 23, 0, 0);
    expect(isOfferActive(mockOffer, exactDayDate)).toBe(true);

    // Expired test: Dec 1, 2026 00:00:01
    const expiredDate = new Date(2026, 11, 1, 0, 0, 1); // month 11 = Dec
    expect(isOfferActive(mockOffer, expiredDate)).toBe(false);
  });

  it('calculates remaining days accurately', () => {
    const mockOffer: BuilderIncentive = {
      id: 'test-builder-2',
      name: 'Test Builder',
      promoName: 'Test Promo',
      rate: '5.25%',
      rateNumeric: 5.25,
      rateType: 'fixed',
      structureTag: 'Tasa Fija 30 Años',
      structureDesc: 'Fija 30 años',
      isBalloon: false,
      balloonText: 'Sin Balloon',
      closingCredits: '$15,000',
      closingNumeric: 15000,
      closingDetails: 'Gastos de cierre',
      firstTimePerk: 'Depósito mínimo',
      counties: ['Osceola'],
      keyAreas: 'Kissimmee',
      lender: 'Test Lender',
      contractDeadline: 'Hasta 30 de Noviembre de 2026',
      closingDeadline: 'Cierre en 30 días',
      expirationDate: '2026-11-30',
      link: 'https://example.com',
      badge: 'Test'
    };

    // Nov 5, 2026 to Nov 30, 2026
    const refDate = new Date(2026, 10, 5, 12, 0, 0);
    const days = getDaysRemaining(mockOffer, refDate);
    expect(days).toBeGreaterThanOrEqual(25);
    expect(days).toBeLessThanOrEqual(26);

    // Past date should return 0
    const pastDate = new Date(2026, 11, 5, 12, 0, 0);
    expect(getDaysRemaining(mockOffer, pastDate)).toBe(0);
  });

  it('classifies active, pending, and expired offers without counting pending as active', () => {
    const dec18 = new Date(2026, 11, 18, 12, 0, 0);
    const baseOffer: BuilderIncentive = FLORIDA_BUILDERS_DATA[0];

    const activeOffer: BuilderIncentive = {
      ...baseOffer,
      id: 'active-test',
      name: 'Active Builder',
      contractDeadline: 'Hasta 31 de Diciembre de 2026',
      closingDeadline: 'Cierre antes de enero 2027',
      expirationDate: '2026-12-31',
    };

    const pendingOffer: BuilderIncentive = {
      ...activeOffer,
      id: 'pending-test',
      name: 'Richmond American Homes',
      contractDeadline: 'Contratos hasta 30 Nov 2026 (confirmar extensión)',
      closingDeadline: 'Cierre 31 Dic 2026',
      expirationDate: '2026-12-31'
    };

    const expiredOffer: BuilderIncentive = {
      ...activeOffer,
      id: 'expired-test',
      expirationDate: '2026-11-30'
    };

    const missingDateOffer: BuilderIncentive = {
      ...activeOffer,
      id: 'missing-date-test',
      expirationDate: ''
    };

    expect(classifyOfferStatus(activeOffer, dec18)).toBe('active');
    expect(isOfferActive(activeOffer, dec18)).toBe(true);
    expect(getDaysRemaining(activeOffer, dec18)).toBeGreaterThan(0);

    expect(classifyOfferStatus(pendingOffer, dec18)).toBe('pending');
    expect(isOfferActive(pendingOffer, dec18)).toBe(false);
    expect(getDaysRemaining(pendingOffer, dec18)).toBe(0);

    expect(classifyOfferStatus(expiredOffer, dec18)).toBe('expired');
    expect(isOfferActive(expiredOffer, dec18)).toBe(false);
    expect(getDaysRemaining(expiredOffer, dec18)).toBe(0);

    expect(classifyOfferStatus(missingDateOffer, dec18)).toBe('unverified_date');
    expect(isOfferActive(missingDateOffer, dec18)).toBe(false);
    expect(getDaysRemaining(missingDateOffer, dec18)).toBe(0);
  });

  it('persists lead_capture contacts in D1, supports multiple interests per contact, and blocks duplicates', async () => {
    const { handleRuta55IntakeRequest } = await import('../../functions/api/ruta55/intake');

    const contactsTable = new Map<string, { id: string; name: string; contact_hash: string }>();
    const interestsTable = new Map<string, { id: string; contact_id: string; interest: string; status: string; created_at: string }>();

    const mockDb = {
      prepare: (sql: string) => ({
        bind: (...args: unknown[]) => ({
          run: async () => {
            if (sql.includes('INSERT INTO ruta55_contacts')) {
              const [id, name, contactHash] = args as [string, string, string];
              const existing = contactsTable.get(contactHash);
              if (existing) {
                if (name) existing.name = name;
              } else {
                contactsTable.set(contactHash, { id, name, contact_hash: contactHash });
              }
              return { success: true, meta: { changes: 1 } };
            }
            if (sql.includes('INSERT INTO ruta55_contact_interests')) {
              const [id, contactId, interest] = args as [string, string, string];
              interestsTable.set(`${contactId}:${interest}`, {
                id,
                contact_id: contactId,
                interest,
                status: 'registrada_pendiente_entrega',
                created_at: '2026-12-18 12:00:00',
              });
              return { success: true, meta: { changes: 1 } };
            }
            return { success: true, meta: { changes: 1 } };
          },
          first: async <T = Record<string, unknown>>() => {
            if (sql.includes('FROM ruta55_contacts WHERE contact_hash')) {
              const [contactHash] = args as [string];
              return (contactsTable.get(contactHash) as unknown as T) || null;
            }
            if (sql.includes('FROM ruta55_contact_interests WHERE contact_id')) {
              const [contactId, interest] = args as [string, string];
              return (interestsTable.get(`${contactId}:${interest}`) as unknown as T) || null;
            }
            if (sql.includes('FROM ruta55_contact_interests WHERE id')) {
              const [id] = args as [string];
              for (const row of interestsTable.values()) {
                if (row.id === id) return row as unknown as T;
              }
              return null;
            }
            return null;
          },
          all: async () => ({ results: [] }),
        }),
      }),
    };

    const env = {
      RUTA55_FORMS_ENABLED: 'true',
      RUTA55_EMAIL_ENCRYPTION_KEY: 'test-key-fase-1',
      RUTA55_DB: mockDb,
    };

    // 1. First interest: guia_55_plus
    const res1 = await handleRuta55IntakeRequest(
      new Request('https://preview.example/api/ruta55/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'lead_capture',
          contact: 'ficticio55@example.com',
          interest: 'guia_55_plus',
          sourceForm: 'home_guide_55',
          language: 'es',
          consentGranted: true,
        }),
      }),
      env
    );
    expect(res1.status).toBe(201);
    const data1 = (await res1.json()) as { accepted?: boolean; status?: string };
    expect(data1.accepted).toBe(true);
    expect(data1.status).toBe('registrada_pendiente_entrega');

    // 2. Duplicate same contact + same interest -> silent dedup without exposing DB membership or internal IDs
    const resDup = await handleRuta55IntakeRequest(
      new Request('https://preview.example/api/ruta55/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'lead_capture',
          contact: 'ficticio55@example.com',
          interest: 'guia_55_plus',
          sourceForm: 'home_guide_55',
          language: 'es',
          consentGranted: true,
        }),
      }),
      env
    );
    expect(resDup.status).toBe(200);
    const dataDup = (await resDup.json()) as { ok?: boolean; accepted?: boolean; duplicate?: boolean; id?: string; contactId?: string };
    expect(dataDup.ok).toBe(true);
    expect(dataDup.accepted).toBe(true);
    expect(dataDup.duplicate).toBeUndefined();
    expect(dataDup.id).toBeUndefined();
    expect(dataDup.contactId).toBeUndefined();
    expect(interestsTable.size).toBe(1);

    // 3. Same contact + second independent interest (realtor_alerts) -> stored cleanly without overwriting guia_55_plus
    const res2 = await handleRuta55IntakeRequest(
      new Request('https://preview.example/api/ruta55/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'lead_capture',
          name: 'Agente Ficticio',
          contact: 'ficticio55@example.com',
          interest: 'realtor_alerts',
          sourceForm: 'home_realtor_alerts',
          language: 'es',
          consentGranted: true,
        }),
      }),
      env
    );
    expect(res2.status).toBe(201);
    const data2 = (await res2.json()) as { accepted?: boolean; status?: string };
    expect(data2.accepted).toBe(true);
    expect(data2.status).toBe('registrada_pendiente_entrega');
    expect(interestsTable.size).toBe(2);

    // 4. Invalid contact -> 400 error
    const resBad = await handleRuta55IntakeRequest(
      new Request('https://preview.example/api/ruta55/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'lead_capture',
          contact: 'no-valido',
          interest: 'guia_55_plus',
          consentGranted: true,
        }),
      }),
      env
    );
    expect(resBad.status).toBe(400);
  });

  it('formats dynamic incentives menu badge and updates automatically from Google Sheets dates', () => {
    const dec18 = new Date(2026, 11, 18, 12, 0, 0);
    expect(getCurrentIncentivesMonthBadge('es', dec18)).toBe('Dic 2026');
    expect(getCurrentIncentivesMonthBadge('en', dec18)).toBe('Dec 2026');

    const jan2027Sheet = [
      { ...FLORIDA_BUILDERS_DATA[0], expirationDate: '2027-01-31' },
    ];
    const syncedDate = getLiveIncentivesReferenceDate(jan2027Sheet, dec18);
    expect(getCurrentIncentivesMonthBadge('es', syncedDate)).toBe('Ene 2027');
    expect(getCurrentIncentivesMonthBadge('en', syncedDate)).toBe('Jan 2027');

    // Pending review detection when calendar month advances beyond verified sheet month
    const nov2026 = new Date(2026, 10, 30, 12, 0, 0);
    expect(isIncentivesDataPendingReview(nov2026, dec18)).toBe(true);
    expect(isIncentivesDataPendingReview(dec18, dec18)).toBe(false);
  });

  it('redirects www.perquindeleon.com to apex perquindeleon.com preserving path and query', async () => {
    const { onRequest } = await import('../../functions/_middleware');

    const next = async () => new Response('ok', { status: 200 });

    const res55 = await onRequest({
      request: new Request('https://www.perquindeleon.com/55?utm_source=fb'),
      next,
    } as any);
    expect(res55.status).toBe(301);
    expect(res55.headers.get('location')).toBe('https://perquindeleon.com/55?utm_source=fb');

    const resDeep = await onRequest({
      request: new Request('https://www.perquindeleon.com/tu-ruta-55/programa/RET'),
      next,
    } as any);
    expect(resDeep.status).toBe(301);
    expect(resDeep.headers.get('location')).toBe('https://perquindeleon.com/tu-ruta-55/programa/RET');

    const resApex = await onRequest({
      request: new Request('https://perquindeleon.com/55'),
      next,
    } as any);
    expect(resApex.status).toBe(200);
  });

  it('recovers cleanly after a simulated HTTP 503 failure without creating duplicate contacts', async () => {
    const { handleRuta55IntakeRequest } = await import('../../functions/api/ruta55/intake');

    const contacts = new Map<string, { id: string; contact_hash: string }>();
    const interests = new Map<string, { id: string; contact_id: string; interest: string; status: string }>();

    const resilientDb = {
      prepare: (sql: string) => ({
        bind: (...args: unknown[]) => ({
          run: async () => {
            if (sql.includes('INSERT INTO ruta55_contacts')) {
              const [id, , contactHash] = args as [string, string, string];
              if (!contacts.has(contactHash)) {
                contacts.set(contactHash, { id, contact_hash: contactHash });
              }
              return { success: true, meta: { changes: 1 } };
            }
            if (sql.includes('INSERT INTO ruta55_contact_interests')) {
              const [id, contactId, interest] = args as [string, string, string];
              interests.set(`${contactId}:${interest}`, {
                id,
                contact_id: contactId,
                interest,
                status: 'registrada_pendiente_entrega',
              });
              return { success: true, meta: { changes: 1 } };
            }
            return { success: true, meta: { changes: 1 } };
          },
          first: async <T = Record<string, unknown>>() => {
            if (sql.includes('FROM ruta55_contacts WHERE contact_hash')) {
              const [hash] = args as [string];
              return (contacts.get(hash) as unknown as T) || null;
            }
            if (sql.includes('FROM ruta55_contact_interests WHERE contact_id')) {
              const [contactId, interest] = args as [string, string];
              return (interests.get(`${contactId}:${interest}`) as unknown as T) || null;
            }
            if (sql.includes('FROM ruta55_contact_interests WHERE id')) {
              const [id] = args as [string];
              for (const row of interests.values()) {
                if (row.id === id) return row as unknown as T;
              }
              return null;
            }
            return null;
          },
          all: async () => ({ results: [] }),
        }),
      }),
    };

    const payload = {
      kind: 'lead_capture',
      name: 'Retry User EN',
      contact: 'retry-en@example.com',
      interest: 'guia_55_plus',
      sourceForm: 'home_guide_55',
      language: 'en',
      consentGranted: true,
    };

    // 1. Outage: missing DB returns 503 cleanly (0 rows stored)
    const res503 = await handleRuta55IntakeRequest(
      new Request('https://preview.example/api/ruta55/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
      { RUTA55_FORMS_ENABLED: 'true', RUTA55_EMAIL_ENCRYPTION_KEY: 'key-503-test' }
    );
    expect(res503.status).toBe(503);
    expect(interests.size).toBe(0);

    // 2. Recovery: DB comes online -> retry stores exactly 1 row (201)
    const res201 = await handleRuta55IntakeRequest(
      new Request('https://preview.example/api/ruta55/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
      { RUTA55_FORMS_ENABLED: 'true', RUTA55_EMAIL_ENCRYPTION_KEY: 'key-503-test', RUTA55_DB: resilientDb }
    );
    expect(res201.status).toBe(201);
    expect(interests.size).toBe(1);

    // 3. Re-submit same payload -> no duplicates created
    const resDup = await handleRuta55IntakeRequest(
      new Request('https://preview.example/api/ruta55/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
      { RUTA55_FORMS_ENABLED: 'true', RUTA55_EMAIL_ENCRYPTION_KEY: 'key-503-test', RUTA55_DB: resilientDb }
    );
    expect(resDup.status).toBe(200);
    expect(interests.size).toBe(1);
  });

  it('strips PR/PAN/ADSEF and NC sources from SNAP in production/sim_prod mode while keeping FL clean', async () => {
    const { normalizeRuta55PayloadWithDiagnostics } = await import('../../functions/lib/ruta55/normalizer');

    const payload = {
      Programs: [
        {
          program_id: 'SNAP',
          category_es: 'Alimentación',
          name_official: 'Supplemental Nutrition Assistance Program',
          friendly_title_es: 'Ayuda para comprar alimentos',
          friendly_title_en: 'Help buying groceries',
          summary_es: 'En Florida, SNAP ayuda a comprar alimentos con EBT.',
          summary_en: 'In Florida, SNAP helps buy food with EBT.',
          first_step_es: 'Selecciona tu jurisdicción.',
          first_step_en: 'Choose your jurisdiction.',
          start_url: 'https://www.usa.gov/food-stamps',
          contact: 'Florida DCF 850-300-4323 · Puerto Rico ADSEF 311',
          source_ids: 'snapa flsnap fllaw pan pan2 mig6-pan-digital smi',
          review_status: 'APROBADO_CON_OBSERVACIONES',
          public_observation_es: 'Esta ficha es solo para Florida. Solicita en MyACCESS.',
          public_observation_en: 'This listing is for Florida only. Apply through MyACCESS.',
          checked_on: '2026-12-13',
        },
      ],
      Locations: [
        {
          program_id: 'SNAP',
          jurisdiction: 'FL',
          area_or_agency: 'DCF Florida',
          scope: 'REFERENCIA_LOCAL',
          applications: 'SOLICITUD_CONTINUA',
          guidance_es: 'Solicita ayuda alimentaria en MyACCESS.',
          guidance_en: 'Apply for food assistance through MyACCESS.',
          route_url: 'https://myaccess.myflfamilies.com/ApplyForBenefits/ABOVR',
          contact: 'DCF 850-300-4323',
          checked_on: '2026-12-14',
        },
        {
          program_id: 'SNAP',
          jurisdiction: 'PR',
          area_or_agency: 'ADSEF',
          scope: 'REFERENCIA_LOCAL',
          applications: 'SOLICITUD_CONTINUA',
          guidance_es: 'Solicita PAN en ADSEF Digital.',
          guidance_en: 'Apply for NAP in ADSEF Digital.',
          route_url: 'https://serviciosenlinea.adsef.pr.gov/',
          contact: '311',
          checked_on: '2026-12-14',
        },
      ],
      Eligibility: [
        {
          program_id: 'SNAP',
          age_guide: 'Sin edad mínima general',
          criteria_es: 'Florida cuenta ingresos brutos/netos. Puerto Rico aplica su reglamento PAN.',
          criteria_en: 'Florida applies gross/net standards. Puerto Rico uses its PAN regulation.',
          prepare_es: 'Identidad e ingresos.',
          prepare_en: 'Proof of identity and income.',
        },
      ],
      Funding: [
        {
          program_id: 'SNAP',
          benefit_type: 'Compra de alimentos con tarjeta EBT',
          value_frequency_es: 'Se carga mensualmente. FY2027 máximo $306. Puerto Rico usa PAN y su propia tabla.',
          value_frequency_en: 'Loaded monthly. FY2027 one-person maximum $306. Puerto Rico uses PAN and its own table.',
          responsible: 'USDA; DCF en Florida; ADSEF administra PAN territorial',
          applications: 'SOLICITUD_CONTINUA_FL',
          funds_or_slots: 'NO_APLICA_CUPOS_FL',
        },
      ],
      Organizations: [
        {
          program_id: 'SNAP',
          responsible: 'USDA · FNS',
          contact_point: 'Florida DCF / Puerto Rico ADSEF',
          phone_or_route: 'FL 850-300-4323 / PR 311',
          start_url: 'https://www.usa.gov/food-stamps',
          spanish_phone: 'FL 850-300-4323 · pedir español; PR 311',
        },
      ],
      Sources: [
        { source_id: 'snapa', publisher_domain: 'usa.gov', source_url: 'https://www.usa.gov/food-stamps', title: 'USAGov' },
        { source_id: 'flsnap', publisher_domain: 'myflfamilies.com', source_url: 'https://www.myflfamilies.com/snap', title: 'Florida DCF' },
        { source_id: 'pan', publisher_domain: 'serviciosenlinea.adsef.pr.gov', source_url: 'https://serviciosenlinea.adsef.pr.gov/', title: 'ADSEF' },
        { source_id: 'smi', publisher_domain: 'ncdhhs.gov', source_url: 'https://www.ncdhhs.gov/snap', title: 'NCDHHS' },
      ],
      Program_Guides: [],
      Territorial_Release_Rules: [
        {
          program_id: 'SNAP',
          public_release_enabled: 'true',
          allowed_jurisdictions: 'FL',
          allowed_guide_variants: 'SNAP_FL',
          local_area_only: 'false',
        },
      ],
    };

    const res = normalizeRuta55PayloadWithDiagnostics(payload, 'production');
    const snap = res.programs.find((p) => p.programId === 'SNAP');
    expect(snap).toBeDefined();
    const serialized = JSON.stringify(snap);
    expect(serialized).not.toMatch(/\bPAN\b|\bADSEF\b|Puerto Rico|ncdhhs\.gov|adsef\.pr\.gov|PR 311/);
    expect(snap!.locations.map((l) => l.jurisdiction)).toEqual(['FL']);
    expect(snap!.sources.map((s) => s.sourceId)).toEqual(['snapa', 'flsnap']);
  });
});
