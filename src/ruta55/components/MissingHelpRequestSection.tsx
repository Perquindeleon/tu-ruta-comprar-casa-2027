import React, { useEffect, useState } from 'react';
import { CheckCircle2, HelpCircle, Send } from 'lucide-react';
import { RUTA55_CATEGORIES, US_JURISDICTIONS } from '../data/config';
import type { Ruta55Language } from '../types';

interface MissingHelpRequestSectionProps {
  lang: Ruta55Language;
  defaultJurisdiction?: string;
}

export const MissingHelpRequestSection: React.FC<MissingHelpRequestSectionProps> = ({
  lang,
  defaultJurisdiction = '',
}) => {
  const isEn = lang === 'en';
  const [jurisdiction, setJurisdiction] = useState(defaultJurisdiction);
  const [category, setCategory] = useState('');
  const [topic, setTopic] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setJurisdiction(defaultJurisdiction);
    setSubmitted(false);
    setErrorMsg(null);
  }, [defaultJurisdiction]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = topic.trim();
    if (clean.length < 4) {
      setErrorMsg(
        isEn
          ? 'Please write at least 4 characters describing the help you are looking for.'
          : 'Por favor escribe al menos 4 caracteres describiendo la ayuda que buscas.'
      );
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ruta55/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'missing_help',
          jurisdiction,
          categories: category ? [category] : [],
          topic: clean,
          language: lang,
          honeypot,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; stored?: boolean; error?: string };
      if (!res.ok || json.ok !== true || json.stored !== true) {
        setErrorMsg((isEn ? 'Could not submit request.' : 'No se pudo enviar la solicitud.'));
      } else {
        setSubmitted(true);
      }
    } catch {
      setErrorMsg(
        isEn ? 'Connection error. Please try again.' : 'Error de conexión. Inténtalo de nuevo.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="ruta55-missing-help-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6"
    >
      <div className="bg-[#FAFBF8] rounded-3xl border border-[#0C2339]/12 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E8F4F1] text-[#006A64] flex items-center justify-center shrink-0">
            <HelpCircle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2
              id="ruta55-missing-help-heading"
              className="text-lg sm:text-xl font-extrabold text-[#0C2339]"
            >
              {isEn
                ? "Didn't find the help you need?"
                : 'No encontré la ayuda que necesito'}
            </h2>
            <p className="text-sm text-[#486375]">
              {isEn
                ? 'Tell us what type of program or local resource you would like our research team to investigate next. Do not include Social Security numbers, bank info, or personal medical/immigration details.'
                : 'Cuéntanos qué tipo de ayuda o recurso local te gustaría que investiguemos. No incluyas número de Seguro Social, cuentas bancarias ni datos médicos o migratorios personales.'}
            </p>
          </div>
        </div>

        {submitted ? (
          <div className="rounded-2xl bg-[#E8F4F1] border border-[#006A64]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#006A64] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm text-[#0C2339]">
                <p className="font-extrabold">
                  {isEn
                    ? 'Research suggestion prepared (preview mode — no personal data stored).'
                    : 'Solicitud de investigación registrada en esta sesión (sin recopilar datos personales).'}
                </p>
                <p className="text-[#486375] mt-0.5">
                  {isEn
                    ? 'Thank you! We continue expanding this free directory every week.'
                    : '¡Gracias! Continuamos ampliando este directorio gratuito cada semana.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setTopic('');
                setSubmitted(false);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#006A64]/30 bg-white text-[#006A64] text-sm font-bold cursor-pointer shrink-0"
            >
              {isEn ? 'Send another topic' : 'Sugerir otro tema'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              className="hidden"
            />
            <div>
              <label
                htmlFor="missing-help-jurisdiction"
                className="block text-xs font-bold text-[#0C2339] mb-1"
              >
                {isEn ? 'State or territory' : 'Estado o territorio'}
              </label>
              <select
                id="missing-help-jurisdiction"
                value={jurisdiction}
                onChange={(e) => setJurisdiction(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#0C2339]/20 bg-white text-sm text-[#0C2339]"
              >
                <option value="">{isEn ? 'Select...' : 'Seleccionar...'}</option>
                {US_JURISDICTIONS.map((j) => (
                  <option key={j.code} value={j.code}>
                    {isEn ? j.labelEn : j.labelEs}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="missing-help-category"
                className="block text-xs font-bold text-[#0C2339] mb-1"
              >
                {isEn ? 'Topic or category' : 'Tema o categoría'}
              </label>
              <select
                id="missing-help-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#0C2339]/20 bg-white text-sm text-[#0C2339]"
              >
                <option value="">{isEn ? 'General / Other' : 'General / Otro'}</option>
                {RUTA55_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {isEn ? c.labelEn : c.labelEs}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="missing-help-topic"
                className="block text-xs font-bold text-[#0C2339] mb-1"
              >
                {isEn ? 'What help are you looking for?' : '¿Qué ayuda necesitas?'}
              </label>
              <div className="flex gap-2">
                <input
                  id="missing-help-topic"
                  type="text"
                  required
                  maxLength={140}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder={
                    isEn ? 'E.g. dental, property tax...' : 'Ej. dental, propiedad, agua...'
                  }
                  className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl border border-[#0C2339]/20 bg-white text-sm text-[#0C2339]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0C2339] hover:bg-[#006A64] text-white text-sm font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? (isEn ? 'Sending...' : 'Enviando...') : (isEn ? 'Send' : 'Enviar')}</span>
                </button>
              </div>
              {errorMsg && (
                <p role="alert" className="text-xs font-bold text-rose-700 mt-1">
                  {errorMsg}
                </p>
              )}
            </div>
          </form>
        )}
      </div>
    </section>
  );
};
