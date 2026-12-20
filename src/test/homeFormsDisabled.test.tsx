import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { LanguageProvider } from '../context/LanguageContext';
import { PerquinBrandHomePage } from '../components/PerquinBrandHomePage';

describe('home lead capture disabled (RUTA55 forms off)', () => {
  for (const lang of ['es', 'en'] as const) {
    it(`hides inputs and submit buttons, keeps Realtor portal link (${lang})`, () => {
      const html = renderToStaticMarkup(
        <LanguageProvider initialLang={lang}>
          <PerquinBrandHomePage onNavigate={() => {}} />
        </LanguageProvider>
      );
      expect(html).not.toContain('home-guide-contact-top');
      expect(html).not.toContain('realtor-name-input');
      expect(html).not.toContain('realtor-contact-input');
      expect(html).not.toContain('<form');
      expect(html).not.toMatch(/Déjanos tu correo|Leave your email/);
      expect(html).toContain('data-testid="guide-coming-soon"');
      expect(html).toContain(lang === 'en' ? 'Coming soon' : 'Pr\u00f3ximamente');
      expect(html).toContain('href="/formulario"');
    });
  }
});
