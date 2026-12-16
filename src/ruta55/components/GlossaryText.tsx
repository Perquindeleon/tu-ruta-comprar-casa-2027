import React, { useState } from 'react';
import { HelpCircle, X } from 'lucide-react';
import { RUTA55_GLOSSARY, type GlossaryTerm } from '../data/glossaryData';
import type { Ruta55Language } from '../types';

interface GlossaryTextProps {
  text: string;
  lang: Ruta55Language;
}

const TERM_REGEX = new RegExp(
  `\\b(${RUTA55_GLOSSARY.map((g) => g.term).join('|')})\\b`,
  'g'
);

export const GlossaryText: React.FC<GlossaryTextProps> = ({ text, lang }) => {
  const [activeTerm, setActiveTerm] = useState<GlossaryTerm | null>(null);
  const isEn = lang === 'en';

  const parts = text.split(TERM_REGEX);

  return (
    <span>
      {parts.map((part, idx) => {
        const found = RUTA55_GLOSSARY.find((g) => g.term === part);
        if (!found) {
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        }
        return (
          <button
            key={idx}
            type="button"
            onClick={() =>
              setActiveTerm((prev) =>
                prev?.term === found.term ? null : found
              )
            }
            className="inline-flex items-center gap-0.5 font-extrabold text-[#006A64] underline decoration-dotted underline-offset-4 hover:text-[#0C2339] cursor-pointer mx-0.5"
            aria-expanded={activeTerm?.term === found.term}
          >
            <span>{found.term}</span>
            <HelpCircle className="w-3.5 h-3.5 inline" aria-hidden="true" />
          </button>
        );
      })}

      {activeTerm && (
        <span
          role="note"
          className="mt-2 block rounded-xl bg-[#E8F4F1] border border-[#006A64]/35 p-3 text-sm text-[#0C2339]"
        >
          <span className="flex items-start justify-between gap-2">
            <span>
              <strong className="font-extrabold">{activeTerm.term}:</strong>{' '}
              {isEn ? activeTerm.explanationEn : activeTerm.explanationEs}
            </span>
            <button
              type="button"
              onClick={() => setActiveTerm(null)}
              aria-label="Cerrar"
              className="p-1 rounded-lg hover:bg-white/60 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </span>
        </span>
      )}
    </span>
  );
};
