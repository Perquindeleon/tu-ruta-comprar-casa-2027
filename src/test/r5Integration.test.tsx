import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { FaqSection } from '../components/FaqSection.tsx';
import { Footer } from '../components/Footer.tsx';
import { LegalModal } from '../components/LegalModal.tsx';
import { Navbar } from '../components/Navbar.tsx';
import { LanguageProvider } from '../context/LanguageContext.tsx';
import { getR5Copy, R5_COPY_EN, R5_COPY_ES } from '../data/config.ts';
import { resolveAppRoute } from '../portal/utils/routing.ts';

describe('R5 bilingual copy config', () => {
  it('returns distinct, complete ES and EN R5 copy', () => {
    const es = getR5Copy('es');
    const en = getR5Copy('en');

    expect(es).toEqual(R5_COPY_ES);
    expect(en).toEqual(R5_COPY_EN);
    expect(es.navRealtorsLabel).toBe('Para Realtors');
    expect(en.navRealtorsLabel).toBe('For Realtors');
    expect(es.preFaqHeading).toBe(
      '¿Eres realtor y quieres una página o contenido para tus redes?'
    );
    expect(es.preFaqCta).toBe('Solicitar mi propuesta');
    expect(en.preFaqHeading).toBe(
      'Are you a realtor looking for a landing page or social media content?'
    );
    expect(en.preFaqCta).toBe('Request my proposal');
    expect(es.footerRealtorsLink).toBe('Web y contenido para realtors');
    expect(en.footerRealtorsLink).toBe('Web & content for realtors');
  });
});

describe('R5 buyer-site entry points in ES and EN', () => {
  it('renders Navbar with Para Realtors / For Realtors linking to /formulario in ES and EN', () => {
    const htmlEs = renderToStaticMarkup(
      <LanguageProvider initialLang="es">
        <Navbar
          onNavigate={() => {}}
          onOpenPdf={() => {}}
          onGoToFloridaIncentives={() => {}}
          onGoToRealtorPortal={() => {}}
        />
      </LanguageProvider>
    );

    expect(htmlEs).toContain('href="/formulario"');
    expect(htmlEs).toContain('Para Realtors');
    expect(htmlEs).toContain('Abrir menú de navegación');
    expect(htmlEs).toContain('Incentivos Florida');
    expect(htmlEs).not.toContain('tu_ruta_2027_data');

    const htmlEn = renderToStaticMarkup(
      <LanguageProvider initialLang="en">
        <Navbar
          onNavigate={() => {}}
          onOpenPdf={() => {}}
          onGoToFloridaIncentives={() => {}}
          onGoToRealtorPortal={() => {}}
        />
      </LanguageProvider>
    );

    expect(htmlEn).toContain('href="/formulario"');
    expect(htmlEn).toContain('For Realtors');
    expect(htmlEn).not.toContain('Para Realtors');
    expect(htmlEn).toContain('Open navigation menu');

    const navbarSource = readFileSync(
      resolve(process.cwd(), 'src/components/Navbar.tsx'),
      'utf8'
    );
    expect(navbarSource).toContain('setMobileMenuOpen(false)');
    expect(navbarSource).toContain('onGoToRealtorPortal');
  });

  it('renders FaqSection pre-FAQ realtor block strictly before the FAQ heading in ES and EN', () => {
    const htmlEs = renderToStaticMarkup(
      <LanguageProvider initialLang="es">
        <FaqSection onGoToRealtorPortal={() => {}} />
      </LanguageProvider>
    );

    const promptEs = '¿Eres realtor y quieres una página o contenido para tus redes?';
    const faqHeadingEs = 'Resolvemos tus Dudas sobre la Compra de Vivienda';
    expect(htmlEs).toContain(promptEs);
    expect(htmlEs).toContain('Solicitar mi propuesta');
    expect(htmlEs).toContain('href="/formulario"');
    expect(htmlEs.indexOf(promptEs)).toBeLessThan(htmlEs.indexOf(faqHeadingEs));

    const htmlEn = renderToStaticMarkup(
      <LanguageProvider initialLang="en">
        <FaqSection onGoToRealtorPortal={() => {}} />
      </LanguageProvider>
    );

    const promptEn =
      'Are you a realtor looking for a landing page or social media content?';
    const faqHeadingEn = 'Answers to Your Homebuying Questions';
    expect(htmlEn).toContain(promptEn);
    expect(htmlEn).toContain('Request my proposal');
    expect(htmlEn).toContain('href="/formulario"');
    expect(htmlEn).not.toContain(promptEs);
    expect(htmlEn.indexOf(promptEn)).toBeLessThan(htmlEn.indexOf(faqHeadingEn));
  });

  it('renders Footer with realtor portal link, updated privacy button, and /privacidad link in ES and EN', () => {
    const htmlEs = renderToStaticMarkup(
      <LanguageProvider initialLang="es">
        <Footer
          onOpenPrivacy={() => {}}
          onOpenTerms={() => {}}
          onScrollToTop={() => {}}
          onGoToRealtorPortal={() => {}}
          onGoToPrivacyPage={() => {}}
        />
      </LanguageProvider>
    );

    expect(htmlEs).toContain('Web y contenido para realtors');
    expect(htmlEs).toContain('href="/formulario"');
    expect(htmlEs).toContain('Política de Privacidad (Guía y Portal)');
    expect(htmlEs).toContain('href="/privacidad"');

    const htmlEn = renderToStaticMarkup(
      <LanguageProvider initialLang="en">
        <Footer
          onOpenPrivacy={() => {}}
          onOpenTerms={() => {}}
          onScrollToTop={() => {}}
          onGoToRealtorPortal={() => {}}
          onGoToPrivacyPage={() => {}}
        />
      </LanguageProvider>
    );

    expect(htmlEn).toContain('Web &amp; content for realtors');
    expect(htmlEn).toContain('href="/formulario"');
    expect(htmlEn).toContain('Privacy Policy (Guide &amp; Portal)');
    expect(htmlEn).toContain('href="/privacidad"');
  });
});

describe('LegalModal R5 privacy and terms disclosures', () => {
  it('distinguishes device-only buyer storage from Perquin /formulario submission in ES and EN', () => {
    const privacyEs = renderToStaticMarkup(
      <LanguageProvider initialLang="es">
        <LegalModal
          isOpen
          type="privacy"
          onClose={() => {}}
          onGoToPrivacyPage={() => {}}
        />
      </LanguageProvider>
    );
    expect(privacyEs).toContain('dispositivo');
    expect(privacyEs).toContain('Perquin');
    expect(privacyEs).toContain('/formulario');
    expect(privacyEs).toContain('/privacidad');
    expect(privacyEs).toContain('Entendido y Aceptar');

    const privacyEn = renderToStaticMarkup(
      <LanguageProvider initialLang="en">
        <LegalModal
          isOpen
          type="privacy"
          onClose={() => {}}
          onGoToPrivacyPage={() => {}}
        />
      </LanguageProvider>
    );
    expect(privacyEn).toContain('device');
    expect(privacyEn).toContain('Perquin');
    expect(privacyEn).toContain('/formulario');
    expect(privacyEn).toContain('/privacidad');
    expect(privacyEn).toContain('Understood &amp; Close');

    const termsEs = renderToStaticMarkup(
      <LanguageProvider initialLang="es">
        <LegalModal isOpen type="terms" onClose={() => {}} />
      </LanguageProvider>
    );
    expect(termsEs).toContain('/formulario');
    expect(termsEs).toContain('Perquin');
    expect(termsEs).toContain('/privacidad');

    const termsEn = renderToStaticMarkup(
      <LanguageProvider initialLang="en">
        <LegalModal isOpen type="terms" onClose={() => {}} />
      </LanguageProvider>
    );
    expect(termsEn).toContain('/formulario');
    expect(termsEn).toContain('Perquin');
    expect(termsEn).toContain('/privacidad');

    const closed = renderToStaticMarkup(
      <LanguageProvider initialLang="es">
        <LegalModal isOpen={false} type="privacy" onClose={() => {}} />
      </LanguageProvider>
    );
    expect(closed).toBe('');
  });
});

describe('R5 isolation, package.json test:e2e, and architecture analysis doc', () => {
  it('resolves portal paths and renders R5 copy without touching localStorage', () => {
    const getItemSpy = vi.fn(() => {
      throw new Error('R5 navigation helpers must never read localStorage');
    });
    const setItemSpy = vi.fn(() => {
      throw new Error('R5 navigation helpers must never write localStorage');
    });

    const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: getItemSpy,
        setItem: setItemSpy,
        removeItem: vi.fn(),
        clear: vi.fn(),
        key: vi.fn(),
        length: 0,
      },
    });

    try {
      expect(resolveAppRoute('/formulario')).toBe('formulario');
      expect(resolveAppRoute('/privacidad')).toBe('privacidad');
      expect(getR5Copy('es').navRealtorsLabel).toBe('Para Realtors');
      expect(getR5Copy('en').navRealtorsLabel).toBe('For Realtors');
      expect(getItemSpy).not.toHaveBeenCalled();
      expect(setItemSpy).not.toHaveBeenCalled();
    } finally {
      if (originalStorage) {
        Object.defineProperty(globalThis, 'localStorage', originalStorage);
      } else {
        Reflect.deleteProperty(globalThis, 'localStorage');
      }
    }

    const appSource = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(appSource).toContain('navigateToPortalPath');
    expect(appSource).toContain('<IntakeFormPage />');
    expect(appSource).toContain('<PrivacyPage />');
    expect(appSource).not.toContain('<IntakeFormPage answers');
    expect(appSource).not.toContain('<IntakeFormPage diagnostic');
    expect(appSource).not.toContain('<IntakeFormPage calculator');
  });

  it('wraps AppRouter inside LanguageProvider while confining AppContent and tu_ruta_2027_data to buyer routes', () => {
    const appSource = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');

    // LanguageProvider wraps AppRouter at the App root so EN survives Browser Back from /formulario and /privacidad
    expect(appSource).toMatch(
      /export const App[\s\S]*?<LanguageProvider>\s*<AppRouter \/>\s*<\/LanguageProvider>/
    );
    // Portal branches in AppRouter return before AppContent (and never read tu_ruta_2027_data)
    const routerBlock = appSource.slice(appSource.indexOf('const AppRouter'));
    expect(routerBlock).toContain("if (route === 'formulario')");
    expect(routerBlock).toContain("if (route === 'privacidad')");
    expect(routerBlock).toContain("if (route === 'panel')");
    expect(routerBlock).toContain("if (route === 'propuesta')");
    expect(routerBlock).toContain('<AppContent onNavigateToPortal={navigateToPortalPath} />');
    expect(routerBlock).not.toContain('tu_ruta_2027_data');
    expect(routerBlock).not.toContain('loadSavedState');

    // Verify LanguageProvider preserves initialLang="en" across child switches without touching localStorage
    const getItemSpy = vi.fn(() => {
      throw new Error('LanguageProvider and portal routes must never read buyer localStorage');
    });
    const setItemSpy = vi.fn(() => {
      throw new Error('LanguageProvider and portal routes must never write buyer localStorage');
    });
    const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: getItemSpy,
        setItem: setItemSpy,
        removeItem: vi.fn(),
        clear: vi.fn(),
        key: vi.fn(),
        length: 0,
      },
    });

    try {
      const enNavHtml = renderToStaticMarkup(
        <LanguageProvider initialLang="en">
          <Navbar
            onNavigate={() => {}}
            onOpenPdf={() => {}}
            onGoToRealtorPortal={() => {}}
          />
        </LanguageProvider>
      );
      expect(enNavHtml).toContain('For Realtors');
      expect(getItemSpy).not.toHaveBeenCalled();
      expect(setItemSpy).not.toHaveBeenCalled();
    } finally {
      if (originalStorage) {
        Object.defineProperty(globalThis, 'localStorage', originalStorage);
      } else {
        Reflect.deleteProperty(globalThis, 'localStorage');
      }
    }
  });

  it('prevents desktop Navbar horizontal overflow at 1024px and 1280px by avoiding rigid non-wrapping rules', () => {
    const navbarSource = readFileSync(
      resolve(process.cwd(), 'src/components/Navbar.tsx'),
      'utf8'
    );
    const htmlEs = renderToStaticMarkup(
      <LanguageProvider initialLang="es">
        <Navbar
          onNavigate={() => {}}
          onOpenPdf={() => {}}
          onOpenResetModal={() => {}}
          onGoToFloridaIncentives={() => {}}
          onGoToRealtorPortal={() => {}}
        />
      </LanguageProvider>
    );

    expect(navbarSource).toContain('max-w-[1440px]');
    expect(navbarSource).toContain('min-h-[4.5rem]');
    expect(navbarSource).not.toContain('justify-between h-18');
    expect(htmlEs).toContain('flex-wrap');
    expect(htmlEs).toContain('hidden 2xl:inline');
    // Multi-word nav item buttons must not enforce whitespace-nowrap
    const navItemsMapBlock = navbarSource.slice(
      navbarSource.indexOf('navItems.map'),
      navbarSource.indexOf('onGoToFloridaIncentives')
    );
    expect(navItemsMapBlock).not.toContain('whitespace-nowrap');
  });

  it('keeps a single mobile/tablet menu toggle visible across < 1024px (lg:hidden, not trapped in sm:hidden)', () => {
    const htmlEs = renderToStaticMarkup(
      <LanguageProvider initialLang="es">
        <Navbar
          onNavigate={() => {}}
          onOpenPdf={() => {}}
          onOpenResetModal={() => {}}
          onGoToFloridaIncentives={() => {}}
          onGoToRealtorPortal={() => {}}
        />
      </LanguageProvider>
    );

    const toggleMatches = htmlEs.match(/aria-label="Abrir menú de navegación"/g) ?? [];
    expect(toggleMatches).toHaveLength(1);

    const toggleTagMatch = htmlEs.match(
      /<button[^>]*aria-label="Abrir menú de navegación"[^>]*>/
    );
    expect(toggleTagMatch).not.toBeNull();
    expect(toggleTagMatch![0]).toContain('lg:hidden');

    // Ensure the menu toggle is NOT inside the sm:hidden compact mobile actions wrapper
    const smHiddenMatch = htmlEs.match(
      /<div class="flex items-center space-x-1\.5 sm:hidden">([\s\S]*?)<\/div>/
    );
    expect(smHiddenMatch).not.toBeNull();
    expect(smHiddenMatch![1]).not.toContain('Abrir menú de navegación');
  });

  it('configures package.json test:e2e to use tests/e2e/playwright.config.ts', () => {
    const pkgRaw = readFileSync(resolve(process.cwd(), 'package.json'), 'utf8');
    const pkg = JSON.parse(pkgRaw) as { scripts?: Record<string, string> };
    expect(pkg.scripts?.['test:e2e']).toBe(
      'playwright test -c tests/e2e/playwright.config.ts'
    );
  });

  it('includes a complete docs/ARCHITECTURE_ANALYSIS.md without placeholder tokens', () => {
    const archPath = resolve(process.cwd(), 'docs/ARCHITECTURE_ANALYSIS.md');
    expect(existsSync(archPath)).toBe(true);
    const content = readFileSync(archPath, 'utf8');

    expect(content.trim().length).toBeGreaterThan(300);
    expect(content).not.toMatch(/\bTBD\b|\bTODO\b|\[placeholder\]/i);
    expect(content).toMatch(/pros|ventajas/i);
    expect(content).toMatch(/contras|desventajas/i);
    expect(content).toMatch(/recomendaci[oó]n/i);
    expect(content).toMatch(/Santo Domingo/i);
    expect(content).toContain('functions/api/send-pdf.ts');
    expect(content).toContain('src/utils/pdfGenerator.ts');
    expect(content).toContain('tu_ruta_2027_data');
    expect(content).toMatch(/D1|SQLite/i);
    expect(content).toMatch(/HMAC|HttpOnly|cookie/i);
    expect(content).toMatch(/wrangler/i);
  });
});
