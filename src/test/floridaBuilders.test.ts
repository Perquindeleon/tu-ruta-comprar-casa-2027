import { describe, it, expect } from 'vitest';
import { 
  FLORIDA_BUILDERS_DATA, 
  classifyOfferStatus,
  getCurrentIncentivesMonthBadge,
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

    expect(classifyOfferStatus(missingDateOffer, dec18)).toBe('pending');
    expect(isOfferActive(missingDateOffer, dec18)).toBe(false);
  });

  it('formats dynamic incentives menu badge without hardcoded month', () => {
    const dec18 = new Date(2026, 11, 18, 12, 0, 0);
    expect(getCurrentIncentivesMonthBadge('es', dec18)).toBe('Dic 2026');
    expect(getCurrentIncentivesMonthBadge('en', dec18)).toBe('Dec 2026');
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
});
