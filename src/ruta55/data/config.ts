import type { PersonalizedProfile, QuickSearchFilters } from '../types';

export const RUTA55_CONFIG = {
  brandNameEs: 'Tu Ruta 55+',
  brandNameEn: 'Your Path 55+',
  authorBrand: 'Perquin de León',
  socialHandle: '@perquindeleon',
  // Centralized public origin for canonical URLs, SEO, PDFs, and social shares.
  publicOrigin: (
    (typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: Record<string, string | undefined> }).env
        ?.VITE_RUTA55_PUBLIC_ORIGIN) ||
    'https://tu-ruta-comprar-casa-2027.pages.dev'
  ).replace(/\/+$/, ''),
  basePath: '/tu-ruta-55',
  routes: {
    home: '/tu-ruta-55',
    search: '/tu-ruta-55/buscar',
    explore: '/tu-ruta-55/explorar',
    diagnostic: '/tu-ruta-55/diagnostico',
    results: '/tu-ruta-55/resultados',
    programDetail: '/tu-ruta-55/programa',
    favorites: '/tu-ruta-55/favoritos',
    howItWorks: '/tu-ruta-55/como-funciona',
    admin: '/tu-ruta-55/admin',
  },
  apiEndpoint: '/api/ruta55/programs',
  favoritesStorageKey: 'tu_ruta_55_favorites_ids',
  miRutaTasksStorageKey: 'tu_ruta_55_miruta_tasks',
  highContrastStorageKey: 'tu_ruta_55_high_contrast',
  textScaleStorageKey: 'tu_ruta_55_text_scale',
  alertsEnabled: false, // Phase 1: architecture prepared, email sending disabled
  formsPublicEnabled:
    (
      (typeof import.meta !== 'undefined' &&
        (import.meta as unknown as { env?: Record<string, string | undefined> }).env
          ?.VITE_RUTA55_FORMS_ENABLED) ||
      'false'
    ).toLowerCase() === 'true',
  statsPublicEnabled:
    (
      (typeof import.meta !== 'undefined' &&
        (import.meta as unknown as { env?: Record<string, string | undefined> }).env
          ?.VITE_RUTA55_STATS_ENABLED) ||
      'false'
    ).toLowerCase() === 'true',
  palette: {
    navy: '#0C2339',
    teal: '#006A64',
    gold: '#F4AB24',
    warmWhite: '#FAFBF8',
    textGray: '#486375',
    lightGreen: '#E8F4F1',
  },
} as const;

export interface CategoryDefinition {
  slug: string;
  labelEs: string;
  labelEn: string;
  iconName: string;
  keywords: string[];
}

/**
 * Extensible directory categories.
 * New categories can be added here without modifying core filtering or UI components.
 */
export const RUTA55_CATEGORIES: CategoryDefinition[] = [
  {
    slug: 'alimentacion',
    labelEs: 'Alimentación y supermercados',
    labelEn: 'Food & Groceries',
    iconName: 'Utensils',
    keywords: ['alimentacion', 'alimentos', 'supermercado', 'comida', 'snap', 'nutricion', 'food', 'pan'],
  },
  {
    slug: 'alquiler-vivienda',
    labelEs: 'Alquiler y vivienda subsidiada',
    labelEn: 'Rent & Subsidized Housing',
    iconName: 'Building2',
    keywords: ['alquiler', 'renta', 'vivienda subsidiada', 'seccion 8', 'section 8', 'rent', 'hud'],
  },
  {
    slug: 'propietarios',
    labelEs: 'Ayudas para propietarios',
    labelEn: 'Homeowner Assistance',
    iconName: 'Home',
    keywords: ['propietario', 'hipoteca', 'homeowner', 'mortgage', 'casa propia'],
  },
  {
    slug: 'impuestos-propiedad',
    labelEs: 'Impuestos sobre la propiedad',
    labelEn: 'Property Tax Relief',
    iconName: 'Landmark',
    keywords: ['impuestos de propiedad', 'impuesto sobre la propiedad', 'property tax', 'homestead', 'exencion', 'crim'],
  },
  {
    slug: 'servicios-basicos',
    labelEs: 'Electricidad, agua y calefacción',
    labelEn: 'Electricity, Water & Heating',
    iconName: 'Zap',
    keywords: ['electricidad', 'luz', 'agua', 'calefaccion', 'energia', 'liheap', 'utility', 'utilities'],
  },
  {
    slug: 'reparaciones-accesibilidad',
    labelEs: 'Reparaciones y accesibilidad',
    labelEn: 'Repairs & Accessibility',
    iconName: 'Wrench',
    keywords: ['reparacion', 'reparaciones', 'accesibilidad', 'rampa', 'weatherization', 'techo'],
  },
  {
    slug: 'medicare-medicaid',
    labelEs: 'Medicare y Medicaid',
    labelEn: 'Medicare & Medicaid',
    iconName: 'HeartPulse',
    keywords: ['medicare', 'medicaid', 'vital', 'msp', 'qmb', 'slmb', 'seguro medico'],
  },
  {
    slug: 'medicamentos-vision-dental',
    labelEs: 'Medicamentos, visión, audición y dental',
    labelEn: 'Prescriptions, Vision, Hearing & Dental',
    iconName: 'Pill',
    keywords: ['medicamento', 'receta', 'farmacia', 'extra help', 'vision', 'audicion', 'dental', 'rx', 'equipos medicos'],
  },
  {
    slug: 'transporte',
    labelEs: 'Transporte',
    labelEn: 'Transportation',
    iconName: 'Bus',
    keywords: ['transporte', 'autobus', 'transit', 'paratransit', 'traslado', 'viaje'],
  },
  {
    slug: 'cuidado-hogar',
    labelEs: 'Cuidado en el hogar',
    labelEn: 'In-Home Care',
    iconName: 'HandHeart',
    keywords: ['cuidado en el hogar', 'asistencia domiciliaria', 'home care', 'ama de llaves', 'hcbs', 'cuidado'],
  },
  {
    slug: 'seguro-social-discapacidad',
    labelEs: 'Seguro Social y discapacidad',
    labelEn: 'Social Security & Disability',
    iconName: 'ShieldCheck',
    keywords: ['seguro social', 'ssi', 'ssdi', 'discapacidad', 'incapacidad', 'retiro'],
  },
  {
    slug: 'creditos-fiscales',
    labelEs: 'Créditos fiscales e impuestos',
    labelEn: 'Tax Credits & Filing Help',
    iconName: 'Receipt',
    keywords: ['credito fiscal', 'impuestos', 'irs', 'vita', 'tce', 'eitc', 'tax'],
  },
  {
    slug: 'internet-telefonia',
    labelEs: 'Internet y telefonía',
    labelEn: 'Internet & Phone Service',
    iconName: 'Wifi',
    keywords: ['internet', 'telefono', 'telefonia', 'lifeline', 'conectividad'],
  },
  {
    slug: 'empleo-capacitacion',
    labelEs: 'Empleo y capacitación',
    labelEn: 'Jobs & Training',
    iconName: 'Briefcase',
    keywords: ['empleo', 'trabajo', 'capacitacion', 'scsep', 'entrenamiento', 'job'],
  },
  {
    slug: 'veteranos',
    labelEs: 'Veteranos',
    labelEn: 'Veterans',
    iconName: 'Award',
    keywords: ['veterano', 'veteranos', 'va ', 'militar', 'fuerzas armadas'],
  },
  {
    slug: 'asistencia-legal',
    labelEs: 'Asistencia legal',
    labelEn: 'Legal Assistance',
    iconName: 'Scale',
    keywords: ['legal', 'abogado', 'ayuda legal', 'legal aid', 'defensa'],
  },
  {
    slug: 'emergencia-economica',
    labelEs: 'Ayudas económicas de emergencia',
    labelEn: 'Emergency Financial Aid',
    iconName: 'LifeBuoy',
    keywords: ['emergencia', 'crisis', 'asistencia economica', 'ayuda economica directa', 'ayuda economica', 'emergency', 'alivio'],
  },
  {
    slug: 'recreacion-descuentos',
    labelEs: 'Recreación y descuentos',
    labelEn: 'Recreation & Discounts',
    iconName: 'Ticket',
    keywords: ['recreacion', 'descuento', 'parque', 'cultura', 'museo', 'senior pass'],
  },
  {
    slug: 'cuidadores-familiares',
    labelEs: 'Cuidadores familiares',
    labelEn: 'Family Caregivers',
    iconName: 'Users',
    keywords: ['cuidador', 'cuidadores', 'caregiver', 'respiro', 'respite'],
  },
  {
    slug: 'servicios-funerarios',
    labelEs: 'Servicios funerarios y sobrevivientes',
    labelEn: 'Funeral & Survivor Benefits',
    iconName: 'Flower2',
    keywords: ['funerario', 'funeral', 'sepelio', 'sobreviviente', 'viudez', 'survivor'],
  },
  {
    slug: 'organizaciones-privadas',
    labelEs: 'Organizaciones privadas y fundaciones',
    labelEn: 'Private Organizations & Foundations',
    iconName: 'HeartHandshake',
    keywords: ['fundacion', 'organizacion privada', 'sin fines de lucro', 'caridad', 'iglesia', 'ong'],
  },
];

export interface JurisdictionOption {
  code: string;
  labelEs: string;
  labelEn: string;
}

export const US_JURISDICTIONS: JurisdictionOption[] = [
  { code: 'PR', labelEs: 'Puerto Rico (PR)', labelEn: 'Puerto Rico (PR)' },
  { code: 'DC', labelEs: 'Washington D.C. (DC)', labelEn: 'Washington, D.C. (DC)' },
  { code: 'AL', labelEs: 'Alabama (AL)', labelEn: 'Alabama (AL)' },
  { code: 'AK', labelEs: 'Alaska (AK)', labelEn: 'Alaska (AK)' },
  { code: 'AZ', labelEs: 'Arizona (AZ)', labelEn: 'Arizona (AZ)' },
  { code: 'AR', labelEs: 'Arkansas (AR)', labelEn: 'Arkansas (AR)' },
  { code: 'CA', labelEs: 'California (CA)', labelEn: 'California (CA)' },
  { code: 'CO', labelEs: 'Colorado (CO)', labelEn: 'Colorado (CO)' },
  { code: 'CT', labelEs: 'Connecticut (CT)', labelEn: 'Connecticut (CT)' },
  { code: 'DE', labelEs: 'Delaware (DE)', labelEn: 'Delaware (DE)' },
  { code: 'FL', labelEs: 'Florida (FL)', labelEn: 'Florida (FL)' },
  { code: 'GA', labelEs: 'Georgia (GA)', labelEn: 'Georgia (GA)' },
  { code: 'HI', labelEs: 'Hawái (HI)', labelEn: 'Hawaii (HI)' },
  { code: 'ID', labelEs: 'Idaho (ID)', labelEn: 'Idaho (ID)' },
  { code: 'IL', labelEs: 'Illinois (IL)', labelEn: 'Illinois (IL)' },
  { code: 'IN', labelEs: 'Indiana (IN)', labelEn: 'Indiana (IN)' },
  { code: 'IA', labelEs: 'Iowa (IA)', labelEn: 'Iowa (IA)' },
  { code: 'KS', labelEs: 'Kansas (KS)', labelEn: 'Kansas (KS)' },
  { code: 'KY', labelEs: 'Kentucky (KY)', labelEn: 'Kentucky (KY)' },
  { code: 'LA', labelEs: 'Luisiana (LA)', labelEn: 'Louisiana (LA)' },
  { code: 'ME', labelEs: 'Maine (ME)', labelEn: 'Maine (ME)' },
  { code: 'MD', labelEs: 'Maryland (MD)', labelEn: 'Maryland (MD)' },
  { code: 'MA', labelEs: 'Massachusetts (MA)', labelEn: 'Massachusetts (MA)' },
  { code: 'MI', labelEs: 'Míchigan (MI)', labelEn: 'Michigan (MI)' },
  { code: 'MN', labelEs: 'Minnesota (MN)', labelEn: 'Minnesota (MN)' },
  { code: 'MS', labelEs: 'Misisipi (MS)', labelEn: 'Mississippi (MS)' },
  { code: 'MO', labelEs: 'Misuri (MO)', labelEn: 'Missouri (MO)' },
  { code: 'MT', labelEs: 'Montana (MT)', labelEn: 'Montana (MT)' },
  { code: 'NE', labelEs: 'Nebraska (NE)', labelEn: 'Nebraska (NE)' },
  { code: 'NV', labelEs: 'Nevada (NV)', labelEn: 'Nevada (NV)' },
  { code: 'NH', labelEs: 'Nuevo Hampshire (NH)', labelEn: 'New Hampshire (NH)' },
  { code: 'NJ', labelEs: 'Nueva Jersey (NJ)', labelEn: 'New Jersey (NJ)' },
  { code: 'NM', labelEs: 'Nuevo México (NM)', labelEn: 'New Mexico (NM)' },
  { code: 'NY', labelEs: 'Nueva York (NY)', labelEn: 'New York (NY)' },
  { code: 'NC', labelEs: 'Carolina del Norte (NC)', labelEn: 'North Carolina (NC)' },
  { code: 'ND', labelEs: 'Dakota del Norte (ND)', labelEn: 'North Dakota (ND)' },
  { code: 'OH', labelEs: 'Ohio (OH)', labelEn: 'Ohio (OH)' },
  { code: 'OK', labelEs: 'Oklahoma (OK)', labelEn: 'Oklahoma (OK)' },
  { code: 'OR', labelEs: 'Oregón (OR)', labelEn: 'Oregon (OR)' },
  { code: 'PA', labelEs: 'Pensilvania (PA)', labelEn: 'Pennsylvania (PA)' },
  { code: 'RI', labelEs: 'Rhode Island (RI)', labelEn: 'Rhode Island (RI)' },
  { code: 'SC', labelEs: 'Carolina del Sur (SC)', labelEn: 'South Carolina (SC)' },
  { code: 'SD', labelEs: 'Dakota del Sur (SD)', labelEn: 'South Dakota (SD)' },
  { code: 'TN', labelEs: 'Tennessee (TN)', labelEn: 'Tennessee (TN)' },
  { code: 'TX', labelEs: 'Texas (TX)', labelEn: 'Texas (TX)' },
  { code: 'UT', labelEs: 'Utah (UT)', labelEn: 'Utah (UT)' },
  { code: 'VT', labelEs: 'Vermont (VT)', labelEn: 'Vermont (VT)' },
  { code: 'VA', labelEs: 'Virginia (VA)', labelEn: 'Virginia (VA)' },
  { code: 'WA', labelEs: 'Washington (WA)', labelEn: 'Washington (WA)' },
  { code: 'WV', labelEs: 'Virginia Occidental (WV)', labelEn: 'West Virginia (WV)' },
  { code: 'WI', labelEs: 'Wisconsin (WI)', labelEn: 'Wisconsin (WI)' },
  { code: 'WY', labelEs: 'Wyoming (WY)', labelEn: 'Wyoming (WY)' },
];

export const DEFAULT_QUICK_FILTERS: QuickSearchFilters = {
  jurisdiction: '',
  age: '',
  category: '',
  selectedCategories: [],
  keyword: '',
  sortBy: 'relevance',
};

export function createEmptyPersonalizedProfile(): PersonalizedProfile {
  return {
    recipient: '',
    jurisdiction: '',
    countyOrMunicipality: '',
    zipCode: '',
    age: '',
    searchingForFamilyMember: false,
    employment: '',
    incomePeriod: 'monthly',
    approximateIncome: '',
    householdSize: '',
    hasPensionIncome: false,
    hasSocialSecurityIncome: false,
    preferNotToAnswerEconomy: false,
    housing: '',
    isRuralHousing: false,
    isSubsidizedHousing: false,
    hasDisability: false,
    isVeteran: false,
    isFamilyCaregiver: false,
    hasMedicare: false,
    hasMedicaid: false,
    immigrationStatus: '',
  };
}
