import { Language } from '../types';

export interface Survival50Copy {
  seo: {
    title: string;
    description: string;
  };
  nav: {
    backToHub: string;
    badge: string;
  };
  landing: {
    eyebrow: string;
    headline: string;
    subtitle: string;
    benefitsTitle: string;
    benefits: string[];
    ctaPrimary: string;
    ctaSecondary: string;
    privacyNoteTitle: string;
    privacyNote: string;
    disclaimer: string;
  };
  questionnairePreview: {
    title: string;
    subtitle: string;
    steps: Array<{
      number: number;
      title: string;
      description: string;
    }>;
    phaseNotice: string;
  };
}

export const SURVIVAL50_COPY: Record<Language, Survival50Copy> = {
  es: {
    seo: {
      title: 'Plan de supervivencia financiera después de los 50 | Tu Ruta Financiera',
      description:
        'Calcula cuánto tiempo podrías vivir sin tu salario y descarga gratuitamente tu plan de protección financiera personalizado.',
    },
    nav: {
      backToHub: 'Volver al Inicio',
      badge: 'Plan 50+',
    },
    landing: {
      eyebrow: 'Herramienta Educativa Gratuita • Perquin de León',
      headline:
        'Si mañana pierdes tu empleo, ¿cuánto tiempo podría sobrevivir tu familia sin tu salario?',
      subtitle:
        'Descubre en pocos minutos qué tan preparado estás para enfrentar una emergencia laboral y obtén gratuitamente tu plan financiero personalizado.',
      benefitsTitle: '¿Qué lograrás con tu diagnóstico gratuito?',
      benefits: [
        'Calcula cuántos meses puedes vivir sin tu salario.',
        'Descubre cuánto necesitas ahorrar.',
        'Identifica tus vulnerabilidades financieras.',
        'Construye un plan de protección.',
        'Descarga tus resultados en PDF.',
      ],
      ctaPrimary: 'Crear mi plan gratuito',
      ctaSecondary: 'Ver cómo funciona (6 pasos)',
      privacyNoteTitle: '100% Privado y Educativo — Sin cuentas ni datos bancarios',
      privacyNote:
        'Esta herramienta es educativa y no requiere introducir números de cuentas bancarias, Seguro Social (SSN) ni información financiera identificable. Tus respuestas permanecen únicamente en la memoria de tu sesión actual y puedes borrarlas en cualquier momento.',
      disclaimer:
        'Esta herramienta tiene fines educativos e informativos. Sus resultados son estimaciones basadas en los datos proporcionados y no constituyen asesoramiento financiero, fiscal o legal profesional.',
    },
    questionnairePreview: {
      title: 'Recorrido guiado en 6 pasos claros',
      subtitle:
        'Diseñado con tipografía amplia, alto contraste y lenguaje directo para completarlo cómodamente desde tu celular o computadora.',
      steps: [
        {
          number: 1,
          title: 'Información general',
          description: 'Edad, situación laboral actual, dependientes y estado o territorio.',
        },
        {
          number: 2,
          title: 'Ingresos',
          description: 'Salario neto principal, ingreso de pareja y fuentes que continuarían.',
        },
        {
          number: 3,
          title: 'Gastos esenciales',
          description: 'Vivienda, alimentación, servicios, transporte, salud y pagos mínimos.',
        },
        {
          number: 4,
          title: 'Recursos disponibles',
          description: 'Ahorros líquidos, fondo de emergencia e indemnización confirmada.',
        },
        {
          number: 5,
          title: 'Deudas',
          description: 'Registro dinámico de tarjetas, préstamos, saldos, tasas y pagos mínimos.',
        },
        {
          number: 6,
          title: 'Preparación laboral',
          description: 'Currículum, habilidades transferibles, nuevas tecnologías y seguro médico.',
        },
      ],
      phaseNotice:
        'Vista de diseño de FASE 2 verificada. El cuestionario interactivo completo, motor de cálculos y PDF de 5 páginas se activarán en las siguientes fases.',
    },
  },
  en: {
    seo: {
      title: 'Financial Survival Plan After 50 | Your Financial Roadmap',
      description:
        'Calculate how long you could live without your salary and download your personalized financial protection plan for free.',
    },
    nav: {
      backToHub: 'Back to Home',
      badge: '50+ Plan',
    },
    landing: {
      eyebrow: 'Free Educational Tool • Perquin de León',
      headline:
        'If you lose your job tomorrow, how long could your family survive without your paycheck?',
      subtitle:
        'Find out in just a few minutes how prepared you are to face a job emergency and get your personalized financial plan for free.',
      benefitsTitle: 'What you will get from your free assessment:',
      benefits: [
        'Calculate how many months you can live without your paycheck.',
        'Estimate the savings gap in your chosen scenario.',
        'Identify your top financial vulnerabilities.',
        'Build a practical protection action plan.',
        'Download your personalized results in PDF.',
      ],
      ctaPrimary: 'Create my free plan',
      ctaSecondary: 'See how it works (6 steps)',
      privacyNoteTitle: '100% Private & Educational — No Bank Accounts or SSN Required',
      privacyNote:
        'This tool is strictly educational and never asks for bank account numbers, Social Security numbers (SSN), or identifiable financial credentials. Your answers stay only in your current browser session memory and can be cleared at any time.',
      disclaimer:
        'This tool is for educational and informational purposes only. Results are estimates based on the data you provide and do not constitute professional financial, tax, or legal advice.',
    },
    questionnairePreview: {
      title: 'Guided 6-step financial assessment',
      subtitle:
        'Built with large typography, high contrast, and clear language so you can complete it comfortably on mobile or desktop.',
      steps: [
        {
          number: 1,
          title: 'General information',
          description: 'Age, current employment status, dependents, and state or territory.',
        },
        {
          number: 2,
          title: 'Income',
          description: 'Primary net salary, partner income, and reliable ongoing sources.',
        },
        {
          number: 3,
          title: 'Essential expenses',
          description: 'Housing, food, utilities, transport, healthcare, and minimum payments.',
        },
        {
          number: 4,
          title: 'Available resources',
          description: 'Liquid savings, emergency fund, and confirmed severance pay.',
        },
        {
          number: 5,
          title: 'Debts',
          description: 'Dynamic list of cards, loans, balances, interest rates, and minimums.',
        },
        {
          number: 6,
          title: 'Career readiness',
          description: 'Resume status, transferable skills, new tech learning, and health coverage.',
        },
      ],
      phaseNotice:
        'FASE 2 UI design preview. The interactive 6-step questionnaire, deterministic engine, and 5-page PDF generator will be activated in the next phases.',
    },
  },
};

export function getSurvival50Copy(lang: Language): Survival50Copy {
  return SURVIVAL50_COPY[lang];
}
