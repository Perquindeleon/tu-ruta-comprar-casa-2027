import { AvailabilityStatus, EligibilityAssessment, Ruta55Language } from '../types';

export interface Ruta55Translations {
  brand: {
    name: string;
    subtitle: string;
    backToHub: string;
    officialLogoPlaceholder: string;
  };
  nav: {
    home: string;
    search: string;
    favorites: string;
    howItWorks: string;
    textSizeLabel: string;
    textSizeDecrease: string;
    textSizeIncrease: string;
    languageToggle: string;
    skipToContent: string;
    previewBadge: string;
  };
  hero: {
    eyebrow: string;
    titleLine1: string;
    titleLine2: string;
    subtitle: string;
    coverageNote: string;
    primaryCta: string;
    secondaryCta: string;
    trustItems: string[];
    imageAlt: string;
    imagePlaceholderCaption: string;
  };
  search: {
    sectionTitle: string;
    quickTab: string;
    personalizedTab: string;
    jurisdictionLabel: string;
    jurisdictionPlaceholder: string;
    ageLabel: string;
    agePlaceholder: string;
    categoryLabel: string;
    categoryAll: string;
    keywordLabel: string;
    keywordPlaceholder: string;
    searchButton: string;
    clearButton: string;
    sortLabel: string;
    sortRelevance: string;
    sortCategory: string;
    sortName: string;
    sortUpdated: string;
    resultsCount: (count: number) => string;
    emptyTitle: string;
    emptyBody: string;
    connectionFallbackTitle: string;
    connectionFallbackBody: string;
    connectionUnconfiguredTitle: string;
    connectionUnconfiguredBody: string;
  };
  personalized: {
    title: string;
    privacyBanner: string;
    clearAllNow: string;
    stepLabel: (step: number, total: number) => string;
    nextStep: string;
    prevStep: string;
    applyGuidance: string;
    optionalTag: string;
    preferNotToSay: string;
    steps: {
      locationTitle: string;
      countyLabel: string;
      zipLabel: string;
      ageTitle: string;
      exactAgeLabel: string;
      familyMemberLabel: string;
      employmentTitle: string;
      economyTitle: string;
      incomePeriodMonthly: string;
      incomePeriodAnnual: string;
      incomeAmountLabel: string;
      householdSizeLabel: string;
      pensionIncomeLabel: string;
      ssIncomeLabel: string;
      housingTitle: string;
      disabilityLabel: string;
      veteranLabel: string;
      caregiverLabel: string;
      medicareLabel: string;
      medicaidLabel: string;
      immigrationTitle: string;
      immigrationNote: string;
    };
    employmentOptions: Record<string, string>;
    housingOptions: Record<string, string>;
    immigrationOptions: Record<string, string>;
  };
  categories: {
    title: string;
    subtitle: string;
    programCountSingular: string;
    programCountPlural: string;
    viewCategory: string;
  };
  cards: {
    draftBadge: string;
    agePrefix: string;
    locationPrefix: string;
    benefitPrefix: string;
    frequencyPrefix: string;
    lastCheckedPrefix: string;
    missingRequirements: string;
    viewDetails: string;
    save: string;
    saved: string;
    share: string;
    linkCopied: string;
    unconfirmedFrequency: string;
  };
  availability: Record<AvailabilityStatus, string>;
  eligibilityAssessment: Record<EligibilityAssessment, string>;
  detail: {
    backToResults: string;
    questions: {
      whatIsIt: string;
      whoOffersIt: string;
      whatFor: string;
      whoCanApply: string;
      ageNeeded: string;
      incomeRequirements: string;
      howMuchReceive: string;
      frequency: string;
      canWork: string;
      selfEmployed1099: string;
      documentsNeeded: string;
      howToStart: string;
      whereToCall: string;
      spanishHelp: string;
      fundsOrWaitlist: string;
      lastVerified: string;
    };
    yes: string;
    no: string;
    needsConfirmation: string;
    actions: {
      officialSite: string;
      callAgency: string;
      saveProgram: string;
      removeSaved: string;
      shareWhatsApp: string;
      shareFacebook: string;
      copyLink: string;
      printSheet: string;
    };
    sourcesTitle: string;
    disclaimer: string;
    notFoundTitle: string;
    notFoundBody: string;
  };
  favorites: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
    browseButton: string;
    clearAll: string;
    privacyNote: string;
    alertsTitle: string;
    alertsSubtitle: string;
    alertsComingSoonBadge: string;
    alertsNameLabel: string;
    alertsEmailLabel: string;
    alertsJurisdictionLabel: string;
    alertsCategoriesLabel: string;
    alertsLanguageLabel: string;
    alertsConsentLabel: string;
    alertsDisabledNotice: string;
    alertsButtonDisabled: string;
  };
  howItWorks: {
    title: string;
    subtitle: string;
    pillars: Array<{ title: string; body: string }>;
    disclaimerTitle: string;
    disclaimerBody: string;
  };
  footer: {
    credit: string;
    disclaimer: string;
    privacyNote: string;
  };
}

const ES: Ruta55Translations = {
  brand: {
    name: 'Tu Ruta 55+',
    subtitle: 'Por Perquin de León',
    backToHub: 'Volver al Hub Principal',
    officialLogoPlaceholder: 'Logo oficial Tu Ruta 55+',
  },
  nav: {
    home: 'Inicio',
    search: 'Buscar',
    favorites: 'Mi Ruta',
    howItWorks: 'Cómo funciona',
    textSizeLabel: 'Tamaño de letra',
    textSizeDecrease: 'Reducir tamaño de texto',
    textSizeIncrease: 'Aumentar tamaño de texto',
    languageToggle: 'English',
    skipToContent: 'Saltar al contenido principal',
    previewBadge: 'VISTA PREVIA INTERNA — PROGRAMAS EN REVISIÓN',
  },
  hero: {
    eyebrow: 'TU RUTA 55+ · PERQUIN DE LEÓN',
    titleLine1: '¿Tienes 55 años o más?',
    titleLine2: 'Podrías estar dejando pasar ayudas que desconoces.',
    subtitle:
      'Descubre programas para reducir tus gastos, proteger tu vivienda y mejorar tu calidad de vida.',
    coverageNote:
      'Directorio en expansión para los 50 estados, Washington D.C. y Puerto Rico.',
    primaryCta: 'Encontrar ayudas para mí →',
    secondaryCta: 'Explorar programas',
    trustItems: [
      'Gratis',
      'Sin registro obligatorio',
      'Fuentes verificables',
    ],
    imageAlt:
      'Pareja hispana de alrededor de 60 años sentada junta en la mesa de su hogar revisando opciones de ayuda en una tableta digital con tranquilidad y optimismo',
    imagePlaceholderCaption: '',
  },
  search: {
    sectionTitle: 'Buscador de programas y ayudas',
    quickTab: 'Búsqueda rápida',
    personalizedTab: 'Búsqueda personalizada (7 pasos)',
    jurisdictionLabel: 'Estado o territorio',
    jurisdictionPlaceholder: 'Todos los estados y Puerto Rico',
    ageLabel: 'Tu edad (opcional)',
    agePlaceholder: 'Ej. 62',
    categoryLabel: 'Categoría de ayuda',
    categoryAll: 'Todas las categorías',
    keywordLabel: 'Palabra clave',
    keywordPlaceholder: 'Ej. alimentos, luz, Medicare, alquiler...',
    searchButton: 'Buscar ayudas',
    clearButton: 'Limpiar filtros',
    sortLabel: 'Ordenar por',
    sortRelevance: 'Relevancia',
    sortCategory: 'Categoría',
    sortName: 'Nombre (A-Z)',
    sortUpdated: 'Fecha de actualización',
    resultsCount: (count) =>
      count === 1 ? '1 programa encontrado' : `${count} programas encontrados`,
    emptyTitle: 'No encontramos programas con esa combinación exacta',
    emptyBody:
      'Intenta ampliar tu búsqueda quitando la palabra clave o seleccionando "Todas las categorías".',
    connectionFallbackTitle: 'Mostrando último respaldo válido',
    connectionFallbackBody:
      'La conexión en vivo con la base de datos tardó más de lo esperado. Mostramos el último conjunto verificado.',
    connectionUnconfiguredTitle: 'Directorio en espera de conexión privada con Google Sheets',
    connectionUnconfiguredBody:
      'El adaptador de Tu Ruta 55+ está listo. Configura la URL privada de Google Apps Script o el acceso de servidor en Cloudflare Pages para sincronizar los programas verificados.',
  },
  personalized: {
    title: 'Cuestionario guiado de orientación',
    privacyBanner:
      'Tus respuestas se procesan solo en tu navegador mientras navegas. No pedimos SSN, ITIN, cuentas bancarias ni guardamos datos personales, financieros, médicos o migratorios.',
    clearAllNow: 'Borrar todas mis respuestas ahora',
    stepLabel: (step, total) => `Paso ${step} de ${total}`,
    nextStep: 'Siguiente paso',
    prevStep: 'Paso anterior',
    applyGuidance: 'Aplicar orientación a los resultados',
    optionalTag: 'Opcional',
    preferNotToSay: 'Prefiero no responder',
    steps: {
      locationTitle: 'Paso 1. Ubicación',
      countyLabel: 'Condado o municipio (opcional)',
      zipLabel: 'Código postal (opcional)',
      ageTitle: 'Paso 2. Edad',
      exactAgeLabel: 'Edad exacta',
      familyMemberLabel: 'Estoy buscando ayuda para un familiar',
      employmentTitle: 'Paso 3. Situación laboral',
      economyTitle: 'Paso 4. Situación económica',
      incomePeriodMonthly: 'Ingreso mensual aproximado',
      incomePeriodAnnual: 'Ingreso anual aproximado',
      incomeAmountLabel: 'Monto aproximado (USD)',
      householdSizeLabel: 'Número de personas en el hogar',
      pensionIncomeLabel: 'Recibe ingresos por pensión',
      ssIncomeLabel: 'Recibe ingresos del Seguro Social',
      housingTitle: 'Paso 5. Vivienda y circunstancias personales',
      disabilityLabel: 'Persona con discapacidad',
      veteranLabel: 'Veterano / Veterana',
      caregiverLabel: 'Cuidador familiar',
      medicareLabel: 'Tiene Medicare',
      medicaidLabel: 'Tiene Medicaid',
      immigrationTitle: 'Paso 6. Situación migratoria (opcional)',
      immigrationNote:
        'Esta pregunta es totalmente opcional. No solicitamos documentos ni números migratorios y nunca guardamos esta selección.',
    },
    employmentOptions: {
      '': 'Seleccionar (opcional)',
      w2: 'Empleado W-2',
      self_employed_1099: 'Independiente / 1099',
      business_owner: 'Dueño de negocio',
      unemployed: 'Desempleado',
      retired: 'Jubilado',
      ss_and_working: 'Recibiendo Seguro Social y trabajando',
      other: 'Otra situación',
    },
    housingOptions: {
      '': 'Seleccionar (opcional)',
      homeowner: 'Propietario',
      renter: 'Inquilino',
    },
    immigrationOptions: {
      '': 'Prefiero no responder',
      us_citizen: 'Ciudadanía estadounidense',
      lpr_under_5: 'Residencia permanente menor de cinco años',
      lpr_5_plus: 'Residencia permanente de cinco años o más',
      tps: 'TPS',
      daca: 'DACA',
      refugee: 'Refugio',
      asylum_granted: 'Asilo concedido',
      asylum_pending: 'Asilo pendiente',
      humanitarian_parole: 'Permiso humanitario',
      nonimmigrant_visa: 'Visa de no inmigrante',
      no_regular_status: 'Sin estatus migratorio regular',
      mixed_status_household: 'Hogar con estatus migratorios mixtos',
    },
  },
  categories: {
    title: 'Explora por categoría de ayuda',
    subtitle: 'Conteos reales según los programas verificados disponibles actualmente en el directorio.',
    programCountSingular: 'programa',
    programCountPlural: 'programas',
    viewCategory: 'Ver programas',
  },
  cards: {
    draftBadge: 'BORRADOR · EN REVISIÓN',
    agePrefix: 'Edad orientativa:',
    locationPrefix: 'Ubicación / alcance:',
    benefitPrefix: 'Tipo de beneficio:',
    frequencyPrefix: 'Frecuencia:',
    lastCheckedPrefix: 'Última revisión:',
    missingRequirements: 'Necesitamos confirmar algunos requisitos con la entidad responsable.',
    viewDetails: 'Ver detalles',
    save: 'Guardar',
    saved: 'Guardado',
    share: 'Compartir',
    linkCopied: 'Enlace copiado',
    unconfirmedFrequency: 'Por confirmar con la entidad',
  },
  availability: {
    available_confirmed: 'Disponible y confirmado',
    open_applications: 'Solicitudes abiertas',
    waitlist: 'Lista de espera',
    limited_funds: 'Fondos limitados',
    temporarily_closed: 'Temporalmente cerrado',
    pending_verification: 'Pendiente de verificación',
  },
  eligibilityAssessment: {
    possible: 'Posible',
    conditional: 'Condicional',
    insufficient_status_alone: 'No basta este estatus por sí solo',
    requires_verification: 'Requiere verificación',
    expressly_excluded: 'Exclusión expresamente respaldada',
  },
  detail: {
    backToResults: 'Volver al buscador',
    questions: {
      whatIsIt: '¿Qué es esta ayuda?',
      whoOffersIt: '¿Quién la ofrece?',
      whatFor: '¿Para qué sirve?',
      whoCanApply: '¿Quién podría solicitarla?',
      ageNeeded: '¿Qué edad necesito?',
      incomeRequirements: '¿Cuáles son los requisitos de ingresos?',
      howMuchReceive: '¿Cuánto podría recibir?',
      frequency: '¿Es mensual, anual o de una sola vez?',
      canWork: '¿Puedo solicitarla si trabajo?',
      selfEmployed1099: '¿Aplica si soy independiente?',
      documentsNeeded: '¿Qué documentos necesito?',
      howToStart: '¿Cómo comienzo la solicitud?',
      whereToCall: '¿Dónde puedo llamar?',
      spanishHelp: '¿Hay atención en español?',
      fundsOrWaitlist: '¿Hay fondos o lista de espera?',
      lastVerified: '¿Cuándo se verificó la información?',
    },
    yes: 'Sí, según información documentada',
    no: 'No especificado',
    needsConfirmation: 'Necesitamos confirmar algunos requisitos con la entidad responsable.',
    actions: {
      officialSite: 'Ir al sitio oficial',
      callAgency: 'Llamar a la entidad',
      saveProgram: 'Guardar programa',
      removeSaved: 'Quitar de guardados',
      shareWhatsApp: 'Compartir por WhatsApp',
      shareFacebook: 'Compartir en Facebook',
      copyLink: 'Copiar enlace',
      printSheet: 'Imprimir ficha',
    },
    sourcesTitle: 'Fuentes oficiales y referencias verificadas',
    disclaimer:
      'Tu Ruta 55+ es una herramienta educativa independiente de Perquin de León. La entidad responsable determina la elegibilidad final y la disponibilidad de los beneficios.',
    notFoundTitle: 'Programa no encontrado',
    notFoundBody:
      'Este programa no está disponible en la vista actual o se encuentra en revisión interna.',
  },
  favorites: {
    title: 'Tus programas guardados',
    subtitle: 'Guarda ayudas de interés en este dispositivo sin necesidad de crear cuenta ni compartir datos personales.',
    emptyTitle: 'Aún no has guardado programas',
    emptyBody: 'Explora el directorio y presiona "Guardar" en cualquier ayuda para tenerla a mano.',
    browseButton: 'Explorar programas',
    clearAll: 'Vaciar guardados',
    privacyNote: 'Solo guardamos los identificadores de los programas en este dispositivo.',
    alertsTitle: 'Entérate cuando aparezcan nuevas ayudas en tu área.',
    alertsSubtitle:
      'Estamos preparando un servicio gratuito de alertas por correo para avisarte cuando se verifiquen nuevos programas en tu estado o en Puerto Rico.',
    alertsComingSoonBadge: 'Próximamente · En preparación',
    alertsNameLabel: 'Nombre (opcional)',
    alertsEmailLabel: 'Correo electrónico',
    alertsJurisdictionLabel: 'Estado o territorio',
    alertsCategoriesLabel: 'Categorías de interés',
    alertsLanguageLabel: 'Idioma preferido',
    alertsConsentLabel:
      'Acepto recibir avisos educativos gratuitos de Tu Ruta 55+ cuando se publiquen nuevas ayudas verificadas.',
    alertsDisabledNotice:
      'El registro de alertas por correo aún no está activado en esta primera fase. No estamos enviando correos ni recopilando suscripciones todavía.',
    alertsButtonDisabled: 'Alertas en preparación (Fase siguiente)',
  },
  howItWorks: {
    title: 'Cómo funciona Tu Ruta 55+',
    subtitle: 'Transparencia, fuentes oficiales y respeto absoluto por tu privacidad.',
    pillars: [
      {
        title: '1. Verificación con fuentes oficiales',
        body: 'Cada ficha se revisa contra portales gubernamentales (.gov), agencias estatales, municipios y organizaciones reconocidas antes de pasar a producción.',
      },
      {
        title: '2. Privacidad sin registro',
        body: 'No necesitas crear cuenta para consultar programas. Nunca solicitamos Seguro Social, ITIN, cuentas bancarias ni guardamos respuestas sensibles.',
      },
      {
        title: '3. Orientación clara, no promesas automáticas',
        body: 'Diferenciamos entre que un programa exista y que tenga fondos abiertos. La entidad responsable siempre toma la decisión final de elegibilidad.',
      },
    ],
    disclaimerTitle: 'Aviso educativo importante',
    disclaimerBody:
      'Tu Ruta 55+ es una herramienta educativa independiente de Perquin de León. La entidad responsable determina la elegibilidad final y la disponibilidad de los beneficios.',
  },
  footer: {
    credit: 'Tu Ruta 55+ • Un recurso gratuito de Perquin de León (@perquindeleon)',
    disclaimer:
      'Tu Ruta 55+ es una herramienta educativa independiente de Perquin de León. La entidad responsable determina la elegibilidad final y la disponibilidad de los beneficios.',
    privacyNote: 'Sin registro · Sin rastreo de datos personales sensibles · ES / EN',
  },
};

const EN: Ruta55Translations = {
  brand: {
    name: 'Your Path 55+',
    subtitle: 'By Perquin de León',
    backToHub: 'Back to Main Hub',
    officialLogoPlaceholder: 'Your Path 55+ Official Logo',
  },
  nav: {
    home: 'Home',
    search: 'Search',
    favorites: 'My Path',
    howItWorks: 'How it works',
    textSizeLabel: 'Text size',
    textSizeDecrease: 'Decrease text size',
    textSizeIncrease: 'Increase text size',
    languageToggle: 'Español',
    skipToContent: 'Skip to main content',
    previewBadge: 'INTERNAL PREVIEW — PROGRAMS UNDER REVIEW',
  },
  hero: {
    eyebrow: 'YOUR PATH 55+ · PERQUIN DE LEÓN',
    titleLine1: 'Are you 55 or older?',
    titleLine2: "You may be missing out on benefits you didn't know existed.",
    subtitle:
      'Discover programs to lower your expenses, protect your home, and improve your quality of life.',
    coverageNote:
      'Expanding directory for all 50 states, Washington, D.C., and Puerto Rico.',
    primaryCta: 'Find benefits for me →',
    secondaryCta: 'Explore programs',
    trustItems: [
      'Free',
      'No registration required',
      'Verifiable sources',
    ],
    imageAlt:
      'Hispanic couple in their early 60s seated together at their dining table, calmly reviewing assistance options on a digital tablet with hope and peace of mind',
    imagePlaceholderCaption: '',
  },
  search: {
    sectionTitle: 'Benefits & Programs Search',
    quickTab: 'Quick search',
    personalizedTab: 'Personalized search (7 steps)',
    jurisdictionLabel: 'State or territory',
    jurisdictionPlaceholder: 'All states and Puerto Rico',
    ageLabel: 'Your age (optional)',
    agePlaceholder: 'e.g. 62',
    categoryLabel: 'Benefit category',
    categoryAll: 'All categories',
    keywordLabel: 'Keyword',
    keywordPlaceholder: 'e.g. food, electric, Medicare, rent...',
    searchButton: 'Find benefits',
    clearButton: 'Clear filters',
    sortLabel: 'Sort by',
    sortRelevance: 'Relevance',
    sortCategory: 'Category',
    sortName: 'Name (A-Z)',
    sortUpdated: 'Last updated',
    resultsCount: (count) =>
      count === 1 ? '1 program found' : `${count} programs found`,
    emptyTitle: 'No programs matched that exact combination',
    emptyBody:
      'Try broadening your search by clearing the keyword or selecting "All categories".',
    connectionFallbackTitle: 'Showing last verified backup',
    connectionFallbackBody:
      'Live database sync took longer than expected. Showing the most recent verified dataset.',
    connectionUnconfiguredTitle: 'Directory awaiting private Google Sheets connection',
    connectionUnconfiguredBody:
      'The Your Path 55+ adapter is ready. Configure the private Google Apps Script URL or server access in Cloudflare Pages to sync verified programs.',
  },
  personalized: {
    title: 'Guided orientation questionnaire',
    privacyBanner:
      'Your answers are processed only in your browser while you browse. We never ask for SSN, ITIN, bank accounts, or store personal, financial, medical, or immigration data.',
    clearAllNow: 'Clear all my answers now',
    stepLabel: (step, total) => `Step ${step} of ${total}`,
    nextStep: 'Next step',
    prevStep: 'Previous step',
    applyGuidance: 'Apply guidance to results',
    optionalTag: 'Optional',
    preferNotToSay: 'Prefer not to answer',
    steps: {
      locationTitle: 'Step 1. Location',
      countyLabel: 'County or municipality (optional)',
      zipLabel: 'ZIP code (optional)',
      ageTitle: 'Step 2. Age',
      exactAgeLabel: 'Exact age',
      familyMemberLabel: 'I am searching for a family member',
      employmentTitle: 'Step 3. Employment situation',
      economyTitle: 'Step 4. Financial situation',
      incomePeriodMonthly: 'Approximate monthly income',
      incomePeriodAnnual: 'Approximate annual income',
      incomeAmountLabel: 'Approximate amount (USD)',
      householdSizeLabel: 'Number of people in household',
      pensionIncomeLabel: 'Receives pension income',
      ssIncomeLabel: 'Receives Social Security income',
      housingTitle: 'Step 5. Housing & personal circumstances',
      disabilityLabel: 'Person with a disability',
      veteranLabel: 'Veteran',
      caregiverLabel: 'Family caregiver',
      medicareLabel: 'Has Medicare',
      medicaidLabel: 'Has Medicaid',
      immigrationTitle: 'Step 6. Immigration status (optional)',
      immigrationNote:
        'This question is completely optional. We never request immigration documents or numbers and never store this selection.',
    },
    employmentOptions: {
      '': 'Select (optional)',
      w2: 'W-2 Employee',
      self_employed_1099: 'Self-employed / 1099',
      business_owner: 'Business owner',
      unemployed: 'Unemployed',
      retired: 'Retired',
      ss_and_working: 'Receiving Social Security & working',
      other: 'Other situation',
    },
    housingOptions: {
      '': 'Select (optional)',
      homeowner: 'Homeowner',
      renter: 'Renter',
    },
    immigrationOptions: {
      '': 'Prefer not to answer',
      us_citizen: 'U.S. Citizenship',
      lpr_under_5: 'Lawful Permanent Resident (< 5 years)',
      lpr_5_plus: 'Lawful Permanent Resident (5+ years)',
      tps: 'TPS',
      daca: 'DACA',
      refugee: 'Refugee',
      asylum_granted: 'Asylum granted',
      asylum_pending: 'Asylum pending',
      humanitarian_parole: 'Humanitarian parole',
      nonimmigrant_visa: 'Nonimmigrant visa',
      no_regular_status: 'Without regular immigration status',
      mixed_status_household: 'Mixed-status household',
    },
  },
  categories: {
    title: 'Explore by benefit category',
    subtitle: 'Real program counts based on currently verified listings in the directory.',
    programCountSingular: 'program',
    programCountPlural: 'programs',
    viewCategory: 'View programs',
  },
  cards: {
    draftBadge: 'DRAFT · UNDER REVIEW',
    agePrefix: 'Age guide:',
    locationPrefix: 'Location / scope:',
    benefitPrefix: 'Benefit type:',
    frequencyPrefix: 'Frequency:',
    lastCheckedPrefix: 'Last reviewed:',
    missingRequirements: 'We need to confirm some requirements with the responsible agency.',
    viewDetails: 'View details',
    save: 'Save',
    saved: 'Saved',
    share: 'Share',
    linkCopied: 'Link copied',
    unconfirmedFrequency: 'To be confirmed with agency',
  },
  availability: {
    available_confirmed: 'Available & confirmed',
    open_applications: 'Applications open',
    waitlist: 'Waitlist',
    limited_funds: 'Limited funds',
    temporarily_closed: 'Temporarily closed',
    pending_verification: 'Pending verification',
  },
  eligibilityAssessment: {
    possible: 'Possible',
    conditional: 'Conditional',
    insufficient_status_alone: 'This status alone is not sufficient',
    requires_verification: 'Requires verification',
    expressly_excluded: 'Expressly documented exclusion',
  },
  detail: {
    backToResults: 'Back to search',
    questions: {
      whatIsIt: 'What is this program?',
      whoOffersIt: 'Who offers it?',
      whatFor: 'What does it help with?',
      whoCanApply: 'Who may apply?',
      ageNeeded: 'What age is required?',
      incomeRequirements: 'What are the income requirements?',
      howMuchReceive: 'How much could I receive?',
      frequency: 'Is it monthly, annual, or one-time?',
      canWork: 'Can I apply if I am working?',
      selfEmployed1099: 'Does it apply if I am self-employed?',
      documentsNeeded: 'What documents do I need?',
      howToStart: 'How do I start the application?',
      whereToCall: 'Where can I call?',
      spanishHelp: 'Is Spanish support available?',
      fundsOrWaitlist: 'Are funds open or is there a waitlist?',
      lastVerified: 'When was this information verified?',
    },
    yes: 'Yes, per documented info',
    no: 'Not specified',
    needsConfirmation: 'We need to confirm some requirements with the responsible agency.',
    actions: {
      officialSite: 'Go to official website',
      callAgency: 'Call the agency',
      saveProgram: 'Save program',
      removeSaved: 'Remove from saved',
      shareWhatsApp: 'Share via WhatsApp',
      shareFacebook: 'Share on Facebook',
      copyLink: 'Copy link',
      printSheet: 'Print sheet',
    },
    sourcesTitle: 'Official sources & verified references',
    disclaimer:
      'Your Path 55+ is an independent educational tool by Perquin de León. The responsible agency determines final eligibility and benefit availability.',
    notFoundTitle: 'Program not found',
    notFoundBody:
      'This program is not available in the current view or is currently under internal review.',
  },
  favorites: {
    title: 'Your saved programs',
    subtitle: 'Save programs of interest on this device with no account or personal data required.',
    emptyTitle: 'You have not saved any programs yet',
    emptyBody: 'Browse the directory and press "Save" on any program to keep it handy.',
    browseButton: 'Browse programs',
    clearAll: 'Clear saved list',
    privacyNote: 'We only store program IDs on this device.',
    alertsTitle: 'Get notified when new benefits appear in your area.',
    alertsSubtitle:
      'We are preparing a free email alert service to notify you when new verified programs are added in your state or Puerto Rico.',
    alertsComingSoonBadge: 'Coming soon • In preparation',
    alertsNameLabel: 'Name (optional)',
    alertsEmailLabel: 'Email address',
    alertsJurisdictionLabel: 'State or territory',
    alertsCategoriesLabel: 'Categories of interest',
    alertsLanguageLabel: 'Preferred language',
    alertsConsentLabel:
      'I agree to receive free educational updates from Your Path 55+ when new verified assistance programs are published.',
    alertsDisabledNotice:
      'Email alert signups are not active in Phase 1. No emails are sent and no subscriptions are recorded yet.',
    alertsButtonDisabled: 'Alerts in preparation (Next phase)',
  },
  howItWorks: {
    title: 'How Your Path 55+ Works',
    subtitle: 'Transparency, official sources, and strict respect for your privacy.',
    pillars: [
      {
        title: '1. Verified against official sources',
        body: 'Every listing is reviewed against official government (.gov) portals, state agencies, municipalities, and trusted organizations before going live.',
      },
      {
        title: '2. Privacy with zero registration',
        body: 'No account is needed to browse programs. We never ask for SSN, ITIN, bank accounts, or store sensitive personal answers.',
      },
      {
        title: '3. Clear guidance, never false promises',
        body: 'We clearly separate whether a program exists from whether funds are currently open. The responsible agency always makes the final eligibility decision.',
      },
    ],
    disclaimerTitle: 'Important educational notice',
    disclaimerBody:
      'Your Path 55+ is an independent educational tool by Perquin de León. The responsible agency determines final eligibility and benefit availability.',
  },
  footer: {
    credit: 'Your Path 55+ • A free resource by Perquin de León (@perquindeleon)',
    disclaimer:
      'Your Path 55+ is an independent educational tool by Perquin de León. The responsible agency determines final eligibility and benefit availability.',
    privacyNote: 'No registration · No sensitive personal tracking · ES / EN',
  },
};

export function getRuta55Copy(lang: Ruta55Language): Ruta55Translations {
  return lang === 'en' ? EN : ES;
}
