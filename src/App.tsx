import React, { Suspense, lazy, useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { FreeToolsHub } from './components/FreeToolsHub';
import { Hero } from './components/Hero';
import { DiagnosticModule } from './components/DiagnosticModule';
import { CalculatorModule } from './components/CalculatorModule';
import { ChecklistModule } from './components/ChecklistModule';
import { AssistanceModule } from './components/AssistanceModule';
import { EducationModule } from './components/EducationModule';
const PdfExportModule = lazy(() =>
  import('./components/PdfExportModule').then((m) => ({ default: m.PdfExportModule }))
);
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { LegalModal } from './components/LegalModal';
import { ResetModal } from './components/ResetModal';
const FloridaIncentivesPage = lazy(() =>
  import('./components/FloridaIncentivesPage').then((m) => ({ default: m.FloridaIncentivesPage }))
);
import { CheckCircle2 } from 'lucide-react';

import { DiagnosticAnswers, CalculatorInputs } from './types';
import { evaluateDiagnostic } from './data/questions';
import { calculateRealMortgage, calculateRateComparisons } from './utils/calculator';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import {
  extractProposalToken,
  normalizePathname,
  resolveAppRoute,
  type AppRoute,
} from './portal/utils/routing';

const Story = lazy(() => import('./components/Story'));
const IntakeFormPage = lazy(() => import('./portal/pages/IntakeFormPage'));
const PrivacyPage = lazy(() => import('./portal/pages/PrivacyPage'));
const AdminPanelPage = lazy(() => import('./portal/pages/AdminPanelPage'));
const ClientProposalPage = lazy(
  () => import('./portal/pages/ClientProposalPage')
);
const SurvivalPage = lazy(
  () => import('./survival50/components/SurvivalPage')
);
const Ruta55App = lazy(
  () => import('./ruta55/components/Ruta55App')
);
const PerquinBrandHomePage = lazy(() =>
  import('./components/PerquinBrandHomePage').then((m) => ({ default: m.PerquinBrandHomePage }))
);

const PortalLoadingFallback: React.FC = () => {
  const isEn = typeof document !== 'undefined' && document.documentElement.lang === 'en';
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <div className="text-center space-y-2">
        <div className="w-10 h-10 mx-auto rounded-lg bg-[#102C46] border border-[#C7E7A4]/40 flex items-center justify-center font-bold text-[#C7E7A4]">
          PL
        </div>
        <p className="text-sm font-medium text-slate-600">
          {isEn ? 'Loading portal...' : 'Cargando portal...'}
        </p>
      </div>
    </div>
  );
};

const STORAGE_KEY = 'tu_ruta_2027_data';

// Standard realistic Florida starter baseline (prevents deceptive $0 estimates)
export const FLORIDA_DEFAULTS_CALCULATOR: CalculatorInputs = {
  purchasePrice: 400000,
  downPaymentMode: 'percent',
  downPaymentPercent: 5.0,
  downPaymentDollar: 20000,
  annualInterestRate: 6.75,
  loanTermYears: 30,
  annualPropertyTax: 4800, // 1.2% Florida average
  annualHomeInsurance: 2640, // ~$220/mo Florida average
  monthlyPMI: 206, // ~0.65% annual on $380,000 loan
  monthlyHOA: 120, // Typical Florida community fee
  monthlyFloodInsurance: 0,
  otherMonthlyExpenses: 0,
  closingCostsMode: 'percent',
  closingCostsPercent: 3.0,
  closingCostsDollar: 12000,
  inspectionCost: 450,
  appraisalCost: 550,
  movingCost: 1200,
  initialRepairsCost: 1500,
  emergencyReserveCost: 5000,
};

export const BLANK_CALCULATOR_INPUTS: CalculatorInputs = {
  purchasePrice: 0,
  downPaymentMode: 'percent',
  downPaymentPercent: 0,
  downPaymentDollar: 0,
  annualInterestRate: 0,
  loanTermYears: 30,
  annualPropertyTax: 0,
  annualHomeInsurance: 0,
  monthlyPMI: 0,
  monthlyHOA: 0,
  monthlyFloodInsurance: 0,
  otherMonthlyExpenses: 0,
  closingCostsMode: 'percent',
  closingCostsPercent: 3.0,
  closingCostsDollar: 0,
  inspectionCost: 0,
  appraisalCost: 0,
  movingCost: 0,
  initialRepairsCost: 0,
  emergencyReserveCost: 0,
};

interface AppSavedState {
  diagnosticAnswers?: DiagnosticAnswers;
  calculatorInputs?: CalculatorInputs;
  completedChecklistIds?: string[];
  comparisonRates?: [number, number, number];
  ratesUserModified?: boolean;
}

function loadSavedState(): AppSavedState {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage parse errors
  }
  return {};
}

interface AppContentProps {
  onNavigateToPortal: (
    path: '/formulario' | '/privacidad' | '/plan-financiero-50' | '/tu-ruta-55'
  ) => void;
}

const AppContent: React.FC<AppContentProps> = ({ onNavigateToPortal }) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const initialSaved = React.useMemo(() => loadSavedState(), []);

  // 1. Diagnostic state (persisted locally)
  const [diagnosticAnswers, setDiagnosticAnswers] = useState<DiagnosticAnswers>(
    initialSaved.diagnosticAnswers || {
      timeframe: undefined,
      creditReviewed: undefined,
      creditSituation: undefined,
      savings: undefined,
      monthlyDebts: undefined,
      calculatedBudget: undefined,
      talkedToLender: undefined,
      state: '',
      countyOrCity: '',
    }
  );

  // 2. Calculator state (persisted locally with Florida defaults)
  const [calculatorInputs, setCalculatorInputs] = useState<CalculatorInputs>(() => {
    if (initialSaved.calculatorInputs && initialSaved.calculatorInputs.purchasePrice > 0) {
      return initialSaved.calculatorInputs;
    }
    return FLORIDA_DEFAULTS_CALCULATOR;
  });

  // 3. Checklist state (persisted locally)
  const [completedChecklistIds, setCompletedChecklistIds] = useState<string[]>(
    initialSaved.completedChecklistIds || []
  );

  // 4. Rate comparison scenarios state (initialized with 3 positive numbers)
  const [comparisonRates, setComparisonRates] = useState<[number, number, number]>(() => {
    const saved = initialSaved.comparisonRates;
    if (saved && Array.isArray(saved) && saved.length === 3 && saved.every((r) => typeof r === 'number' && r > 0)) {
      return saved as [number, number, number];
    }
    const base = initialSaved.calculatorInputs?.annualInterestRate && initialSaved.calculatorInputs.annualInterestRate > 0
      ? initialSaved.calculatorInputs.annualInterestRate
      : 6.75;
    return [
      Math.max(0.5, Number((base - 1).toFixed(2))),
      Number(base.toFixed(2)),
      Number((base + 1).toFixed(2)),
    ];
  });
  const [ratesUserModified, setRatesUserModified] = useState<boolean>(
    initialSaved.ratesUserModified || false
  );

  // Modal & Toast States
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetToastMessage, setResetToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setResetToastMessage(msg);
    setTimeout(() => {
      setResetToastMessage(null);
    }, 4000);
  };

  // Routing state for Florida New Construction Incentives (/incentivos-florida)
  const [currentRoute, setCurrentRoute] = useState<'main' | 'florida'>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase();
      const hash = window.location.hash.toLowerCase();
      return path.includes('incentivos-florida') || hash.includes('incentivos-florida')
        ? 'florida'
        : 'main';
    }
    return 'main';
  });

  React.useEffect(() => {
    if (currentRoute === 'florida') return;
    document.title = isEn
      ? 'Tu Ruta a Casa — Perquin de León'
      : 'Tu Ruta a Casa — Perquin de León';
  }, [isEn, currentRoute]);

  // Listen to browser forward/backward navigation and hash change
  useEffect(() => {
    const handleLocationChange = () => {
      if (typeof window === 'undefined') return;
      const path = window.location.pathname.toLowerCase();
      const hash = window.location.hash.toLowerCase();
      if (path.includes('incentivos-florida') || hash.includes('incentivos-florida')) {
        setCurrentRoute('florida');
      } else {
        setCurrentRoute('main');
      }
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  const handleGoToFloridaIncentives = () => {
    if (currentRoute === 'florida') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setCurrentRoute('florida');
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '/incentivos-florida');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBackToMain = () => {
    setCurrentRoute('main');
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '/comprar-casa');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Auto-save all simulation state to localStorage (100% private to user's device)
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          diagnosticAnswers,
          calculatorInputs,
          completedChecklistIds,
          comparisonRates,
          ratesUserModified,
        })
      );
    } catch {
      // Ignore private-browsing or quota errors
    }
  }, [diagnosticAnswers, calculatorInputs, completedChecklistIds, comparisonRates, ratesUserModified]);

  // 5. Assistance module selected state
  const [selectedState, setSelectedState] = useState<string>('');

  // 6. Legal Modals
  const [legalModalType, setLegalModalType] = useState<'privacy' | 'terms' | null>(null);

  // Dynamically sync rate comparison scenarios when the user inputs their own interest rate
  useEffect(() => {
    if (calculatorInputs.annualInterestRate > 0) {
      const base = calculatorInputs.annualInterestRate;
      const r1 = Math.max(0.5, Number((base - 1).toFixed(2)));
      const r2 = Number(base.toFixed(2));
      const r3 = Number((base + 1).toFixed(2));
      if (!ratesUserModified || comparisonRates.some((r) => !r || r <= 0)) {
        setComparisonRates([r1, r2, r3]);
      }
    }
  }, [calculatorInputs.annualInterestRate, ratesUserModified]);

  // Sync state selection from diagnostic to assistance filter
  useEffect(() => {
    if (diagnosticAnswers.state && diagnosticAnswers.state !== selectedState) {
      setSelectedState(diagnosticAnswers.state);
    }
  }, [diagnosticAnswers.state]);

  // Update HTML lang attribute dynamically
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const handleUpdateDiagnostic = (updated: Partial<DiagnosticAnswers>) => {
    setDiagnosticAnswers((prev) => ({ ...prev, ...updated }));
  };

  const handleResetDiagnostic = (notify = false) => {
    setDiagnosticAnswers({
      timeframe: undefined,
      creditReviewed: undefined,
      creditSituation: undefined,
      savings: undefined,
      monthlyDebts: undefined,
      calculatedBudget: undefined,
      talkedToLender: undefined,
      state: '',
      countyOrCity: '',
    });
    if (notify) {
      showToast(
        isEn
          ? '✓ Assessment questionnaire answers reset.'
          : '✓ Cuestionario de diagnóstico reiniciado a pendientes.'
      );
    }
  };

  const handleUpdateCalculator = (updated: Partial<CalculatorInputs>) => {
    setCalculatorInputs((prev) => ({ ...prev, ...updated }));
  };

  const handleToggleChecklist = (id: string) => {
    setCompletedChecklistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleResetChecklist = () => {
    setCompletedChecklistIds([]);
    showToast(
      isEn
        ? '✓ Checklist checkboxes reset to pending.'
        : '✓ Casillas del checklist reiniciadas a pendientes.'
    );
  };

  const handleResetWithFloridaDefaults = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    handleResetDiagnostic(false);
    setCalculatorInputs(FLORIDA_DEFAULTS_CALCULATOR);
    setCompletedChecklistIds([]);
    setComparisonRates([5.75, 6.75, 7.75]);
    setRatesUserModified(false);
    setSelectedState('FL');
    setIsResetModalOpen(false);

    if (currentRoute !== 'main') {
      handleBackToMain();
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    showToast(
      isEn
        ? '✓ Clean simulation loaded with Florida typical estimates ($400k home, 5% down, PITI + HOA).'
        : '✓ Simulación limpia cargada con estimados típicos de Florida ($400k, 5% pronto, PITI + HOA).'
    );
  };

  const handleResetToBlank = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    handleResetDiagnostic(false);
    setCalculatorInputs(BLANK_CALCULATOR_INPUTS);
    setCompletedChecklistIds([]);
    setComparisonRates([5.75, 6.75, 7.75]);
    setRatesUserModified(false);
    setIsResetModalOpen(false);

    if (currentRoute !== 'main') {
      handleBackToMain();
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    showToast(
      isEn
        ? '✓ All data cleared to $0. Local device memory reset.'
        : '✓ Todos los datos han sido borrados a $0 de tu dispositivo.'
    );
  };

  const revealSection = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    const group = target.closest('details');
    if (group) group.open = true;
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (currentRoute !== 'main') return;
    const go = () => {
      if (location.hash) revealSection(location.hash.slice(1));
    };
    go();
    window.addEventListener('hashchange', go);
    return () => window.removeEventListener('hashchange', go);
  }, [currentRoute]);

  const scrollToSection = (id: string) => {
    if (currentRoute !== 'main') {
      setCurrentRoute('main');
      if (typeof window !== 'undefined') {
        window.history.pushState(null, '', '/comprar-casa');
      }

      if (id === 'inicio') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // Allow the DOM to mount the main landing view before scrolling
      setTimeout(() => revealSection(id), 70);
      return;
    }

    if (id === 'inicio') window.scrollTo({ top: 0, behavior: 'smooth' });
    else revealSection(id);
  };

  const diagnosticResult = evaluateDiagnostic(diagnosticAnswers, lang);
  const calculatorOutputs = calculateRealMortgage(calculatorInputs);
  const rateScenarios = calculateRateComparisons(
    calculatorOutputs.loanAmount,
    calculatorInputs.loanTermYears,
    comparisonRates
  );

  return (
    <div className="buyer-page min-h-screen flex flex-col bg-[#F8FAFC]">
      {/* Top Navbar */}
      <Navbar
        onNavigate={scrollToSection}
        onOpenPdf={() => scrollToSection('mi-pdf')}
        onOpenResetModal={() => setIsResetModalOpen(true)}
        onResetSession={() => setIsResetModalOpen(true)}
        onGoToFloridaIncentives={handleGoToFloridaIncentives}
        onGoToRealtorPortal={() => onNavigateToPortal('/formulario')}
        currentRoute={currentRoute}
      />

      {currentRoute === 'florida' ? (
        <FloridaIncentivesPage onBackToMain={handleBackToMain} />
      ) : (
        /* Main Body */
        <main id="inicio" className="flex-1">
          {/* Hero Section */}
          <Hero
            onNavigate={scrollToSection}
            onStartDiagnostic={() => scrollToSection('diagnostico')}
            onGoToCalculator={() => scrollToSection('calculadora')}
            onGoToFloridaIncentives={handleGoToFloridaIncentives}
          />

          <CalculatorModule
            inputs={calculatorInputs}
            onUpdateInputs={handleUpdateCalculator}
            comparisonRates={comparisonRates}
            onUpdateComparisonRates={(newRates) => {
              setRatesUserModified(true);
              setComparisonRates(newRates);
            }}
            onContinueToChecklist={() => scrollToSection('checklist')}
          />

          <DiagnosticModule
            answers={diagnosticAnswers}
            onUpdateAnswers={handleUpdateDiagnostic}
            onReset={() => handleResetDiagnostic(true)}
            onContinueToCalculator={() => scrollToSection('calculadora')}
          />

          <details className="buyer-group">
            <summary>{isEn ? 'Buying process and checklist' : 'Proceso de compra y checklist'}</summary>
            <ChecklistModule
              completedIds={completedChecklistIds}
              onToggleItem={handleToggleChecklist}
              onResetChecklist={handleResetChecklist}
              onOpenPdf={() => scrollToSection('mi-pdf')}
            />
          </details>

          <details className="buyer-group">
            <summary>{isEn ? 'Buyer assistance and incentives' : 'Ayudas para compradores e incentivos'}</summary>
            <AssistanceModule
              selectedState={selectedState}
              onSelectState={(st) => {
                setSelectedState(st);
                if (st !== diagnosticAnswers.state) {
                  setDiagnosticAnswers((prev) => ({ ...prev, state: st }));
                }
              }}
              onGoToFloridaIncentives={handleGoToFloridaIncentives}
            />
          </details>

          <PdfExportModule
            answers={diagnosticAnswers}
            diagnosticResult={diagnosticResult}
            calculatorInputs={calculatorInputs}
            calculatorOutputs={calculatorOutputs}
            rateScenarios={rateScenarios}
            completedChecklistIds={completedChecklistIds}
          />

          <details className="buyer-group">
            <summary>{isEn ? 'Frequently asked questions' : 'Preguntas frecuentes'}</summary>
            <FaqSection onGoToRealtorPortal={() => onNavigateToPortal('/formulario')} />
          </details>

          <details className="buyer-group">
            <summary>{isEn ? 'Educational resources' : 'Recursos educativos'}</summary>
            <EducationModule />
          </details>

          <details className="buyer-group">
            <summary>{isEn ? 'More tools and services' : 'Más herramientas y servicios'}</summary>
            <FreeToolsHub
              onSelectCasa2027={() => scrollToSection('diagnostico')}
              onSelectRealtors={() => onNavigateToPortal('/formulario')}
              onSelectPlan50={() => onNavigateToPortal('/plan-financiero-50')}
              onSelectRuta55={() => onNavigateToPortal('/tu-ruta-55')}
            />
          </details>
        </main>
      )}

      {/* Footer */}
      <Footer
        onOpenPrivacy={() => setLegalModalType('privacy')}
        onOpenTerms={() => setLegalModalType('terms')}
        onScrollToTop={() => scrollToSection('inicio')}
        onGoToRealtorPortal={() => onNavigateToPortal('/formulario')}
        onGoToPrivacyPage={() => onNavigateToPortal('/privacidad')}
      />

      {/* Legal Modals */}
      <LegalModal
        isOpen={legalModalType !== null}
        type={legalModalType}
        onClose={() => setLegalModalType(null)}
        onGoToPrivacyPage={() => onNavigateToPortal('/privacidad')}
      />

      {/* Reset Simulation Modal (1-Click for Realtors & Users) */}
      <ResetModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        onResetWithFloridaDefaults={handleResetWithFloridaDefaults}
        onResetToBlank={handleResetToBlank}
      />

      {/* Floating Notification Toast */}
      {resetToastMessage && (
        <div 
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 bg-[#102C46] text-white px-5 py-3 rounded-2xl shadow-2xl border border-[#C7E7A4]/50 flex items-center space-x-3 text-xs sm:text-sm font-bold animate-in fade-in slide-in-from-bottom-4 duration-300 max-w-md text-center"
        >
          <CheckCircle2 className="w-5 h-5 text-[#C7E7A4] shrink-0" />
          <span>{resetToastMessage}</span>
        </div>
      )}

    </div>
  );
};

const AppRouter: React.FC = () => {
  const { lang, setLang } = useLanguage();
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ lang?: 'es' | 'en' }>).detail;
      if (detail?.lang === 'es' || detail?.lang === 'en') {
        setLang(detail.lang);
      }
    };
    window.addEventListener('portal-lang-change', handler);
    return () => window.removeEventListener('portal-lang-change', handler);
  }, [setLang]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const route: AppRoute = resolveAppRoute(pathname);
  const isBrandHome = normalizePathname(pathname) === '/';
  const proposalToken =
    route === 'propuesta' ? (extractProposalToken(pathname) ?? '') : '';

  useEffect(() => {
    if (typeof window !== 'undefined' && normalizePathname(pathname) === '/plan-financiero') {
      window.history.replaceState(null, '', `/plan-financiero-50${window.location.search || ''}`);
      setPathname('/plan-financiero-50');
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [route, lang]);

  const navigateToPortalPath = (
    targetPath:
      | '/'
      | '/comprar-casa'
      | '/incentivos-florida'
      | '/formulario'
      | '/privacidad'
      | '/plan-financiero-50'
      | '/tu-ruta-55'
  ) => {
    if (typeof window !== 'undefined') {
      const nextUrl = window.location.search
        ? `${targetPath}${window.location.search}`
        : targetPath;
      window.history.pushState(null, '', nextUrl);
      setPathname(window.location.pathname);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setPathname(targetPath);
    }
  };

  if (route === 'formulario') {
    return (
      <Suspense fallback={<PortalLoadingFallback />}>
        <IntakeFormPage />
      </Suspense>
    );
  }

  if (route === 'privacidad') {
    return (
      <Suspense fallback={<PortalLoadingFallback />}>
        <PrivacyPage />
      </Suspense>
    );
  }

  if (route === 'panel') {
    return (
      <Suspense fallback={<PortalLoadingFallback />}>
        <AdminPanelPage />
      </Suspense>
    );
  }

  if (route === 'propuesta') {
    return (
      <Suspense fallback={<PortalLoadingFallback />}>
        <ClientProposalPage token={proposalToken} />
      </Suspense>
    );
  }

  if (route === 'plan50') {
    return (
      <Suspense fallback={<PortalLoadingFallback />}>
        <SurvivalPage onBackToHome={() => navigateToPortalPath('/')} />
      </Suspense>
    );
  }

  if (route === 'ruta55') {
    return (
      <Suspense fallback={<PortalLoadingFallback />}>
        <Ruta55App onBackToMainHub={() => navigateToPortalPath('/')} />
      </Suspense>
    );
  }

  if (route === 'story') {
    return <Suspense fallback={<PortalLoadingFallback />}><Story /></Suspense>;
  }

  if (isBrandHome) {
    return (
      <Suspense fallback={<PortalLoadingFallback />}>
        <PerquinBrandHomePage onNavigate={navigateToPortalPath} />
      </Suspense>
    );
  }

  if (route === 'not_found') {
    const isEnNotFound = typeof document !== 'undefined' && document.documentElement.lang === 'en';
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAFBF8] text-[#0C2339] px-4 py-12 text-center">
        <div className="max-w-lg w-full bg-white rounded-3xl border-2 border-[#0C2339]/15 p-8 shadow-sm space-y-5">
          <span className="inline-block px-3 py-1 rounded-full bg-[#F4AB24]/20 text-[#0C2339] text-sm font-extrabold">
            404
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0C2339]">
            {isEnNotFound ? 'Page not found' : 'Página no encontrada'}
          </h1>
          <p className="text-base text-[#486375]">
            {isEnNotFound
              ? 'The link you opened does not match an active page on perquindeleon.com.'
              : 'El enlace que abriste no corresponde a una página activa de perquindeleon.com.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href="/"
              className="min-h-[48px] inline-flex items-center px-5 py-2.5 rounded-xl bg-[#0C2339] text-white font-bold text-base hover:bg-[#006A64]"
            >
              {isEnNotFound ? '← Home (perquindeleon.com)' : '← Inicio (perquindeleon.com)'}
            </a>
            <a
              href="/tu-ruta-55"
              className="min-h-[48px] inline-flex items-center px-5 py-2.5 rounded-xl bg-[#F4AB24] text-[#0C2339] font-extrabold text-base hover:bg-[#e59b12]"
            >
              {isEnNotFound ? 'Your Path 55+' : 'Tu Ruta 55+'}
            </a>
          </div>
          <div className="pt-3 border-t border-[#0C2339]/10 flex flex-wrap justify-center gap-4 text-sm font-bold text-[#006A64]">
            <a href="/comprar-casa" className="underline">Tu Ruta a Casa</a>
            <a href="/plan-financiero-50" className="underline">Tu Ruta Financiera</a>
            <a href="/formulario" className="underline">Realtors</a>
          </div>
        </div>
      </div>
    );
  }

  return <AppContent onNavigateToPortal={navigateToPortalPath} />;
};

export const App: React.FC = () => (
  <LanguageProvider>
    <AppRouter />
  </LanguageProvider>
);

export default App;
