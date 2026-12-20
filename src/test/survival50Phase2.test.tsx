import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { resolveAppRoute } from '../portal/utils/routing.ts';
import { LanguageProvider } from '../context/LanguageContext.tsx';
import { FreeToolsHub } from '../components/FreeToolsHub.tsx';
import { SurvivalPage } from '../survival50/components/SurvivalPage.tsx';
import { getSurvival50Copy } from '../survival50/i18n.ts';

describe('Survival 50+ FASE 2: Routing, Hub, and Bilingual UI', () => {
  it('resolves /plan-financiero-50 to plan50 route cleanly', () => {
    expect(resolveAppRoute('/plan-financiero-50')).toBe('plan50');
    expect(resolveAppRoute('/plan-financiero-50/')).toBe('plan50');
    expect(resolveAppRoute('/')).toBe('buyer');
    expect(resolveAppRoute('/formulario')).toBe('formulario');
  });

  it('renders FreeToolsHub with all 3 options in ES and EN', () => {
    const htmlEs = renderToStaticMarkup(
      <LanguageProvider initialLang="es">
        <FreeToolsHub
          onSelectCasa2027={vi.fn()}
          onSelectRealtors={vi.fn()}
          onSelectPlan50={vi.fn()}
        />
      </LanguageProvider>
    );

    expect(htmlEs).toContain('Herramientas Financieras Gratuitas');
    expect(htmlEs).toContain('Tu Ruta a Casa');
    expect(htmlEs).toContain('Web y Contenido para Realtors');
    expect(htmlEs).toContain('Tu Ruta Financiera');

    const htmlEn = renderToStaticMarkup(
      <LanguageProvider initialLang="en">
        <FreeToolsHub
          onSelectCasa2027={vi.fn()}
          onSelectRealtors={vi.fn()}
          onSelectPlan50={vi.fn()}
        />
      </LanguageProvider>
    );

    expect(htmlEn).toContain('Free Financial Tools');
    expect(htmlEn).toContain('Tu Ruta a Casa');
    expect(htmlEn).toContain('Realtor Web &amp; Content Portal');
    expect(htmlEn).toContain('Tu Ruta Financiera');
  });

  it('renders SurvivalPage landing in ES and EN with exact headline, CTA, and privacy notice', () => {
    const copyEs = getSurvival50Copy('es');
    const htmlEs = renderToStaticMarkup(
      <LanguageProvider initialLang="es">
        <SurvivalPage onBackToHome={vi.fn()} />
      </LanguageProvider>
    );

    expect(htmlEs).toContain(copyEs.landing.headline);
    expect(htmlEs).toContain(copyEs.landing.ctaPrimary);
    expect(htmlEs.indexOf(copyEs.landing.ctaPrimary)).toBeLessThan(htmlEs.indexOf(copyEs.landing.benefitsTitle));
    expect(htmlEs).toContain('Seguro Social (SSN)');
    expect(htmlEs).toContain(copyEs.landing.disclaimer);

    const copyEn = getSurvival50Copy('en');
    const htmlEn = renderToStaticMarkup(
      <LanguageProvider initialLang="en">
        <SurvivalPage onBackToHome={vi.fn()} />
      </LanguageProvider>
    );

    expect(htmlEn).toContain(copyEn.landing.headline);
    expect(htmlEn).toContain(copyEn.landing.ctaPrimary);
    expect(htmlEn).toContain('Social Security numbers (SSN)');
    expect(htmlEn).toContain(copyEn.landing.disclaimer);
  });
});
