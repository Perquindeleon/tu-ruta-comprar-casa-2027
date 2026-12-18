export interface BuilderIncentive {
  id: string;
  name: string;
  promoName: string;
  rate: string;
  rateNumeric: number;
  rateType: 'fixed' | 'buydown' | 'arm';
  structureTag: string;
  structureDesc: string;
  isBalloon: boolean;
  balloonText: string;
  closingCredits: string;
  closingNumeric: number;
  closingDetails: string;
  firstTimePerk: string;
  counties: string[];
  keyAreas: string;
  lender: string;
  contractDeadline: string;
  closingDeadline: string;
  expirationDate: string; // ISO format "YYYY-MM-DD"
  link: string;
  badge: string;
}

export const FLORIDA_BUILDERS_DATA: BuilderIncentive[] = [
  {
    "id": "lennar",
    "name": "Lennar",
    "promoName": "Black Friday Sales Event Statewide",
    "rate": "4.750% (5/1 ARM) / 4.990% – 5.250% Fija",
    "rateNumeric": 4.75,
    "rateType": "arm",
    "structureTag": "Fija 30 Años / ARM 5/1",
    "structureDesc": "Tasa 4.750% fija primeros 5 años (ARM 5/1) o 4.990% fija a 30 años sin pago balloon",
    "isBalloon": false,
    "balloonText": "Sin Pago Balloon: Amortizado a 30 años (la cuota no vence de golpe).",
    "closingCredits": "Hasta $25,000",
    "closingNumeric": 25000,
    "closingDetails": "Hasta $25,000",
    "firstTimePerk": "Paquete Everything's Included® (electrodomésticos y persianas completos)",
    "counties": [
      "Miami-Dade",
      "Broward",
      "Palm Beach",
      "Orange",
      "Osceola",
      "Hillsborough",
      "Pasco",
      "Pinellas",
      "Lee",
      "Collier",
      "Duval",
      "St. Johns",
      "Sarasota",
      "Lake",
      "Polk",
      "Marion"
    ],
    "keyAreas": "Miami, Fort Lauderdale, Palm Beach, Orlando, Tampa, Fort Myers, Naples, Jacksonville, Sarasota, Ocala",
    "lender": "Lennar Mortgage",
    "contractDeadline": "2026-11-30",
    "closingDeadline": "2026-12-31",
    "expirationDate": "2026-11-30",
    "link": "https://www.lennar.com/new-homes/florida",
    "badge": "Fija 30 Años / ARM 5/1"
  },
  {
    "id": "dr-horton",
    "name": "D.R. Horton",
    "promoName": "Red Tag Sales Event / Main Street Stars Florida",
    "rate": "4.990% – 5.250%",
    "rateNumeric": 4.99,
    "rateType": "fixed",
    "structureTag": "Fija 30 Años",
    "structureDesc": "Tasa fija convencional o FHA garantizada por los 30 años del préstamo",
    "isBalloon": false,
    "balloonText": "Sin Pago Balloon: Amortizado a 30 años (la cuota no vence de golpe).",
    "closingCredits": "Hasta $20,000 (Flex Cash)",
    "closingNumeric": 20000,
    "closingDetails": "Hasta $20,000 (Flex Cash)",
    "firstTimePerk": "Acceso a programas FHA/VA con depósitos mínimos y gastos de originación cubiertos",
    "counties": [
      "Statewide (Orange",
      "Osceola",
      "Polk",
      "Hillsborough",
      "Pasco",
      "Manatee",
      "Lee",
      "Collier",
      "Duval",
      "St. Johns",
      "Miami-Dade",
      "Broward",
      "Volusia",
      "Escambia",
      "Santa Rosa)"
    ],
    "keyAreas": "Orlando, Tampa Bay, Jacksonville, Fort Myers, Cape Coral, South Florida, Panhandle (Pensacola)",
    "lender": "DHI Mortgage",
    "contractDeadline": "2026-11-30",
    "closingDeadline": "2026-12-31",
    "expirationDate": "2026-11-30",
    "link": "https://www.drhorton.com/florida",
    "badge": "Fija 30 Años"
  },
  {
    "id": "pulte",
    "name": "Pulte Homes",
    "promoName": "Move-In Ready Year-End Event Florida",
    "rate": "5.250% – 5.500%",
    "rateNumeric": 5.25,
    "rateType": "fixed",
    "structureTag": "Fija 30 Años",
    "structureDesc": "Tasa fija a 30 años mediante buydown permanente financiado por el constructor",
    "isBalloon": false,
    "balloonText": "Sin Pago Balloon: Amortizado a 30 años (la cuota no vence de golpe).",
    "closingCredits": "Hasta $25,000",
    "closingNumeric": 25000,
    "closingDetails": "Hasta $25,000",
    "firstTimePerk": "Paquetes de cocina premium y créditos adicionales en el Design Center",
    "counties": [
      "Statewide (Orange",
      "Osceola",
      "Seminole",
      "Lake",
      "Hillsborough",
      "Pasco",
      "Pinellas",
      "Manatee",
      "Sarasota",
      "Lee",
      "Collier",
      "Palm Beach",
      "Broward",
      "Miami-Dade",
      "Duval",
      "St. Johns)"
    ],
    "keyAreas": "Orlando, Tampa/St. Pete, South Florida (Fort Lauderdale/Boca Raton), Naples/Fort Myers, Jacksonville",
    "lender": "Pulte Mortgage",
    "contractDeadline": "2026-11-30",
    "closingDeadline": "2026-12-31",
    "expirationDate": "2026-11-30",
    "link": "https://www.pulte.com/florida",
    "badge": "Fija 30 Años"
  },
  {
    "id": "taylor-morrison",
    "name": "Taylor Morrison",
    "promoName": "Make Moves November Sales Event",
    "rate": "4.990% (Orlando) / 5.490% (Tampa/SW FL) Fija",
    "rateNumeric": 4.99,
    "rateType": "fixed",
    "structureTag": "Fija 30 Años",
    "structureDesc": "Tasa fija a 30 años inmutable por la vida del préstamo (contratos 1/11 a 30/11)",
    "isBalloon": false,
    "balloonText": "Sin Pago Balloon: Amortizado a 30 años (la cuota no vence de golpe).",
    "closingCredits": "Hasta $25,000",
    "closingNumeric": 25000,
    "closingDetails": "Hasta $25,000",
    "firstTimePerk": "Flexibilidad para combinar créditos de cierre con upgrades de acabados",
    "counties": [
      "Orange",
      "Seminole",
      "Osceola",
      "Lake",
      "Hillsborough",
      "Pasco",
      "Pinellas",
      "Manatee",
      "Sarasota",
      "Lee",
      "Collier",
      "Duval",
      "St. Johns"
    ],
    "keyAreas": "Orlando, Tampa Bay, Sarasota, Bradenton, Naples, Fort Myers, Jacksonville",
    "lender": "Taylor Morrison Home Funding",
    "contractDeadline": "2026-11-30",
    "closingDeadline": "2026-12-31",
    "expirationDate": "2026-11-30",
    "link": "https://www.taylormorrison.com/make-moves/florida",
    "badge": "Fija 30 Años"
  },
  {
    "id": "mi-homes",
    "name": "M/I Homes",
    "promoName": "2/1 Buydown & Fall Savings Florida",
    "rate": "3.250% (Año 1) / 5.250% Fija",
    "rateNumeric": 3.25,
    "rateType": "buydown",
    "structureTag": "Buydown 2/1",
    "structureDesc": "Año 1 al 3.250%, Año 2 al 4.250%, Años 3–30 fija al 5.250%. Sin pago balloon",
    "isBalloon": false,
    "balloonText": "Sin Pago Balloon: Amortizado a 30 años (la cuota no vence de golpe).",
    "closingCredits": "Hasta $18,000",
    "closingNumeric": 18000,
    "closingDetails": "Hasta $18,000",
    "firstTimePerk": "Garantía estructural transferible de 10 años y certificación Whole Home",
    "counties": [
      "Orange",
      "Seminole",
      "Lake",
      "Osceola",
      "Hillsborough",
      "Pasco",
      "Pinellas",
      "Manatee",
      "Sarasota"
    ],
    "keyAreas": "Orlando, Tampa Bay, Lakewood Ranch, Sarasota, St. Cloud, Sanford, Wesley Chapel",
    "lender": "M/I Financial",
    "contractDeadline": "2026-11-30",
    "closingDeadline": "2026-12-31",
    "expirationDate": "2026-11-30",
    "link": "https://www.mihomes.com/new-homes/florida",
    "badge": "Buydown 2/1"
  },
  {
    "id": "meritage",
    "name": "Meritage Homes",
    "promoName": "Flash Rate Lock & Quick Move-In November",
    "rate": "5.250% – 5.500%",
    "rateNumeric": 5.25,
    "rateType": "fixed",
    "structureTag": "Fija 30 Años",
    "structureDesc": "Tasa fija a 30 años en inventario seleccionado con cierre rápido en noviembre",
    "isBalloon": false,
    "balloonText": "Sin Pago Balloon: Amortizado a 30 años (la cuota no vence de golpe).",
    "closingCredits": "Hasta $22,000",
    "closingNumeric": 22000,
    "closingDetails": "Hasta $22,000",
    "firstTimePerk": "Paquete completo de mudanza (refrigerador, lavadora, secadora, persianas) y eficiencia energética",
    "counties": [
      "Orange",
      "Osceola",
      "Polk",
      "Lake",
      "Hillsborough",
      "Pasco",
      "Lee",
      "Charlotte",
      "Duval",
      "St. Johns",
      "Clay"
    ],
    "keyAreas": "Orlando, Tampa Bay, Fort Myers, Cape Coral, Jacksonville, Davenport",
    "lender": "MTH Mortgage",
    "contractDeadline": "2026-11-30",
    "closingDeadline": "2026-12-31",
    "expirationDate": "2026-11-30",
    "link": "https://www.meritagehomes.com/florida",
    "badge": "Fija 30 Años"
  },
  {
    "id": "richmond-american",
    "name": "Richmond American Homes",
    "promoName": "Standout Savings / Special Financing Florida",
    "rate": "5.250% – 5.500%",
    "rateNumeric": 5.25,
    "rateType": "fixed",
    "structureTag": "Fija 30 Años",
    "structureDesc": "Tasa fija a 30 años garantizada a través de fondos Flex de financiamiento",
    "isBalloon": false,
    "balloonText": "Sin Pago Balloon: Amortizado a 30 años (la cuota no vence de golpe).",
    "closingCredits": "Hasta $20,000",
    "closingNumeric": 20000,
    "closingDetails": "Hasta $20,000",
    "firstTimePerk": "Asesoría personalizada en Home Gallery para selección de interiores sin costo extra",
    "counties": [
      "Lake",
      "Polk",
      "Osceola",
      "Orange",
      "Duval",
      "St. Johns",
      "Clay",
      "Nassau"
    ],
    "keyAreas": "Jacksonville, St. Augustine, Orlando Metro, Groveland, Davenport, Clay County",
    "lender": "HomeAmerican Mortgage Corporation",
    "contractDeadline": "2026-11-30",
    "closingDeadline": "2026-12-31",
    "expirationDate": "2026-11-30",
    "link": "https://www.richmondamerican.com/florida",
    "badge": "Fija 30 Años"
  },
  {
    "id": "mattamy",
    "name": "Mattamy Homes",
    "promoName": "Fall Into Savings / Year-End Rate Relief",
    "rate": "5.250% – 5.500%",
    "rateNumeric": 5.25,
    "rateType": "fixed",
    "structureTag": "Fija 30 Años",
    "structureDesc": "Tasa fija a 30 años subsidiada en comunidades seleccionadas de Florida",
    "isBalloon": false,
    "balloonText": "Sin Pago Balloon: Amortizado a 30 años (la cuota no vence de golpe).",
    "closingCredits": "Hasta $20,000",
    "closingNumeric": 20000,
    "closingDetails": "Hasta $20,000",
    "firstTimePerk": "Planificación comunitaria integral y opciones de townhomes accesibles para primer comprador",
    "counties": [
      "Orange",
      "Osceola",
      "Lake",
      "Hillsborough",
      "Pasco",
      "Pinellas",
      "Sarasota",
      "St. Lucie",
      "Palm Beach",
      "Duval",
      "St. Johns"
    ],
    "keyAreas": "Orlando, Tampa Bay, Jacksonville, Port St. Lucie, Palm Beach",
    "lender": "Mattamy Home Funding",
    "contractDeadline": "2026-11-30",
    "closingDeadline": "2026-12-31",
    "expirationDate": "2026-11-30",
    "link": "https://mattamyhomes.com/florida",
    "badge": "Fija 30 Años"
  },
  {
    "id": "kb-home",
    "name": "KB Home",
    "promoName": "Built for You / Rate Lock Advantage Florida",
    "rate": "5.375% – 5.500%",
    "rateNumeric": 5.375,
    "rateType": "fixed",
    "structureTag": "Fija 30 Años",
    "structureDesc": "Tasa fija a 30 años asegurada al momento de iniciar la compra",
    "isBalloon": false,
    "balloonText": "Sin Pago Balloon: Amortizado a 30 años (la cuota no vence de golpe).",
    "closingCredits": "Hasta $18,000",
    "closingNumeric": 18000,
    "closingDetails": "Hasta $18,000",
    "firstTimePerk": "Programa Rent With Equity y personalización total de acabados desde cero",
    "counties": [
      "Orange",
      "Osceola",
      "Lake",
      "Polk",
      "Hillsborough",
      "Pasco",
      "Duval",
      "St. Johns",
      "Clay"
    ],
    "keyAreas": "Orlando, Tampa Bay, Jacksonville, St. Augustine, Lakeland",
    "lender": "KBHS Home Loans",
    "contractDeadline": "2026-11-30",
    "closingDeadline": "2026-12-31",
    "expirationDate": "2026-11-30",
    "link": "https://www.kbhome.com/new-homes-florida",
    "badge": "Fija 30 Años"
  },
  {
    "id": "dream-finders",
    "name": "Dream Finders Homes",
    "promoName": "Black Friday New Home Deals / November Sales Event",
    "rate": "4.990% Fija o 3.490% Buydown 2/1",
    "rateNumeric": 4.99,
    "rateType": "buydown",
    "structureTag": "Fija 30 Años / Buydown 2/1",
    "structureDesc": "Tasa fija al 4.990% vía forward commitment o buydown 2/1 desde 3.490% sin globo",
    "isBalloon": false,
    "balloonText": "Sin Pago Balloon: Amortizado a 30 años (la cuota no vence de golpe).",
    "closingCredits": "Hasta $15,000",
    "closingNumeric": 15000,
    "closingDetails": "Hasta $15,000",
    "firstTimePerk": "Facilidades de enganche mínimo y gastos de liquidación parcialmente bonificados",
    "counties": [
      "Duval",
      "St. Johns",
      "Clay",
      "Nassau",
      "Orange",
      "Lake",
      "Osceola",
      "Seminole",
      "Hillsborough",
      "Pasco"
    ],
    "keyAreas": "Jacksonville (Sede Central), St. Augustine, Orlando Metro, Tampa Bay",
    "lender": "JET HomeLoans",
    "contractDeadline": "2026-11-30",
    "closingDeadline": "2026-12-31",
    "expirationDate": "2026-11-30",
    "link": "https://dreamfindershomes.com/florida/",
    "badge": "Fija 30 Años / Buydown 2/1"
  },
  {
    "id": "highland-homes",
    "name": "Highland Homes",
    "promoName": "Hometown Savings / Closing Costs Paid",
    "rate": "3.990% o 5.500%",
    "rateNumeric": 3.99,
    "rateType": "fixed",
    "structureTag": "Tasa Promocional / Fija 30 Años",
    "structureDesc": "Estructura promocional desde 3.990% o fija a 30 años totalmente amortizada",
    "isBalloon": false,
    "balloonText": "Sin Pago Balloon: Amortizado a 30 años (la cuota no vence de golpe).",
    "closingCredits": "100% Cubiertos (Hasta $15,000)",
    "closingNumeric": 15000,
    "closingDetails": "100% Cubiertos (Hasta $15,000)",
    "firstTimePerk": "Especialistas en financiamiento USDA ($0 de enganche) y cobertura total de gastos de cierre en Florida Central y Tampa Bay",
    "counties": [
      "Polk",
      "Pasco",
      "Hillsborough",
      "Osceola",
      "Lake",
      "Marion"
    ],
    "keyAreas": "Lakeland, Winter Haven, Tampa Metro este, Ocala, Davenport, Zephyrhills",
    "lender": "Highland Preferred Lenders",
    "contractDeadline": "2026-11-30",
    "closingDeadline": "2026-12-31",
    "expirationDate": "2026-11-30",
    "link": "https://www.highlandhomes.org/promotions",
    "badge": "Tasa Promocional / Fija 30 Años"
  }
];

export type OfferStatus = 'active' | 'expired' | 'pending' | 'unverified_date';

function parseIsoEndOfDay(rawDate: string | undefined): number | null {
  if (!rawDate) return null;
  const match = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(rawDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null;
  return new Date(year, month - 1, day, 23, 59, 59, 999).getTime();
}

const PENDING_TEXT_REGEX = /confirmar|extensi[oó]n|venci[oó]|pendiente|pending|unconfirmed/i;

/**
 * Classifies an incentive offer into the 4 editorial/validity states:
 * - active (VIGENTE)
 * - expired (VENCIDA)
 * - pending (PENDIENTE DE CONFIRMACIÓN)
 * - unverified_date (SIN FECHA VERIFICADA)
 */
export function classifyOfferStatus(
  offer: BuilderIncentive,
  referenceDate: Date = new Date()
): OfferStatus {
  const refMs = referenceDate.getTime();
  const expiryMs = parseIsoEndOfDay(offer.expirationDate);
  if (expiryMs === null) {
    return 'unverified_date';
  }
  if (expiryMs < refMs) {
    return 'expired';
  }

  const contractMs = parseIsoEndOfDay(offer.contractDeadline);
  if (contractMs !== null && contractMs < refMs) {
    return 'pending';
  }

  const combinedText = `${offer.contractDeadline} ${offer.structureTag} ${offer.structureDesc} ${offer.promoName} ${offer.badge}`;
  if (PENDING_TEXT_REGEX.test(combinedText)) {
    return 'pending';
  }

  return 'active';
}

/**
 * Checks whether an offer is strictly active (excludes expired and pending confirmation).
 */
export function isOfferActive(offer: BuilderIncentive, referenceDate: Date = new Date()): boolean {
  return classifyOfferStatus(offer, referenceDate) === 'active';
}

/**
 * Calculates remaining days until expiration for strictly active offers only.
 * Pending confirmation and expired offers always return 0 (no active countdown).
 */
export function getDaysRemaining(offer: BuilderIncentive, referenceDate: Date = new Date()): number {
  if (classifyOfferStatus(offer, referenceDate) !== 'active') return 0;
  const expiryMs = parseIsoEndOfDay(offer.expirationDate);
  if (expiryMs === null) return 0;
  const diffTime = expiryMs - referenceDate.getTime();
  if (diffTime <= 0) return 0;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Derives the effective reference month/year from live Google Sheets offers
 * when available, falling back to the current date.
 */
export function getLiveIncentivesReferenceDate(
  offers: BuilderIncentive[],
  fallbackDate: Date = new Date()
): Date {
  let latestMs = 0;
  for (const offer of offers) {
    const ms = parseIsoEndOfDay(offer.expirationDate);
    if (ms !== null && ms > latestMs) {
      latestMs = ms;
    }
  }
  return latestMs > 0 ? new Date(latestMs) : fallbackDate;
}

/**
 * Shared dynamic month/year short label used by Navbar (never hardcoded).
 */
export function getCurrentIncentivesMonthBadge(
  lang: 'es' | 'en',
  referenceDate: Date = new Date()
): string {
  const raw = referenceDate.toLocaleDateString(lang === 'en' ? 'en-US' : 'es-ES', {
    month: 'short',
    year: 'numeric',
  });
  return raw.replace('.', '').replace(/^./, (ch) => ch.toUpperCase());
}

/**
 * Shared dynamic month/year long label used by FloridaIncentivesPage (never hardcoded).
 */
export function getCurrentIncentivesLongMonth(
  lang: 'es' | 'en',
  referenceDate: Date = new Date()
): string {
  const raw = referenceDate.toLocaleDateString(lang === 'en' ? 'en-US' : 'es-ES', {
    month: 'long',
    year: 'numeric',
  });
  return raw.replace(/^./, (ch) => ch.toUpperCase());
}

/**
 * Returns true if the current calendar month is after the latest verified
 * Google Sheets data month (signals that a monthly review is pending).
 */
export function isIncentivesDataPendingReview(
  verifiedDate: Date,
  calendarNow: Date = new Date()
): boolean {
  const verifiedYm = verifiedDate.getFullYear() * 12 + verifiedDate.getMonth();
  const currentYm = calendarNow.getFullYear() * 12 + calendarNow.getMonth();
  return currentYm > verifiedYm;
}
