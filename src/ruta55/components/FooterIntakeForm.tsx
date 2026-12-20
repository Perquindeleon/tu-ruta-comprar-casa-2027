import React, { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import type { Ruta55Language } from '../types';

interface FooterIntakeFormProps {
  kind: 'report_incorrect' | 'general_contact';
  lang: Ruta55Language;
  programId?: string;
}

export const FooterIntakeForm: React.FC<FooterIntakeFormProps> = ({
  kind,
  lang,
  programId = '',
}) => {
  const isEn = lang === 'en';
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [consentGranted, setConsentGranted] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 4) {
      setErrorMsg(
        isEn
          ? 'Please include at least 4 characters.'
          : 'Por favor escribe al menos 4 caracteres.'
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
          kind,
          programId: kind === 'report_incorrect' ? programId : undefined,
          message: message.trim(),
          email: kind === 'general_contact' && email.trim() ? email.trim() : undefined,
          consentGranted,
          language: lang,
          honeypot,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; stored?: boolean; error?: string };
      if (!res.ok || json.ok !== true || json.stored !== true) {
        setErrorMsg(
          (isEn ? 'Could not submit.' : 'No se pudo enviar el mensaje.')
        );
      } else {
        setDone(true);
      }
    } catch {
      setErrorMsg(
        isEn ? 'Connection error. Please try again.' : 'Error de conexión. Inténtalo de nuevo.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-xl bg-[#E8F4F1] border border-[#006A64]/30 p-3.5 flex items-start gap-2.5 text-sm text-[#0C2339]">
        <CheckCircle2 className="w-5 h-5 text-[#006A64] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="font-semibold">
          {isEn
            ? 'Received and validated cleanly. Personal data storage remains inactive pending final privacy approval.'
            : 'Recibido y validado correctamente. El almacenamiento de datos personales sigue desactivado hasta la aprobación final de privacidad.'}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 pt-2 border-t border-[#0C2339]/10">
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
          htmlFor="ruta55-footer-intake-msg"
          className="block text-xs font-bold text-[#0C2339] mb-1"
        >
          {kind === 'report_incorrect'
            ? isEn
              ? 'What information needs correction? (Do not include SSN or personal data)'
              : '¿Qué dato necesita corrección? (No incluyas SSN ni datos personales)'
            : isEn
              ? 'Your message (Do not include SSN, bank, or medical info)'
              : 'Tu mensaje (No incluyas SSN, datos bancarios ni médicos)'}
        </label>
        <textarea
          id="ruta55-footer-intake-msg"
          rows={3}
          required
          maxLength={1000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-[#0C2339]/20 text-sm text-[#0C2339]"
        />
      </div>

      {kind === 'general_contact' && (
        <div className="space-y-2">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={isEn ? 'Optional reply email' : 'Correo opcional para responder'}
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#0C2339]/20 text-sm text-[#0C2339]"
          />
          {email.trim() !== '' && (
            <label className="flex items-start gap-2 text-xs text-[#486375] cursor-pointer">
              <input
                type="checkbox"
                checked={consentGranted}
                onChange={(e) => setConsentGranted(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                {isEn
                  ? 'I consent to receive a one-time reply regarding this message.'
                  : 'Autorizo recibir una respuesta única sobre este mensaje.'}
              </span>
            </label>
          )}
        </div>
      )}

      {errorMsg && (
        <p role="alert" className="text-xs font-bold text-rose-700">
          {errorMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#006A64] hover:bg-[#0C2339] text-white text-sm font-extrabold cursor-pointer disabled:opacity-60"
      >
        <Send className="w-4 h-4" aria-hidden="true" />
        <span>
          {submitting
            ? isEn
              ? 'Sending...'
              : 'Enviando...'
            : kind === 'report_incorrect'
              ? isEn
                ? 'Submit correction'
                : 'Enviar reporte'
              : isEn
                ? 'Send message'
                : 'Enviar mensaje'}
        </span>
      </button>
    </form>
  );
};
