import React, { useEffect, useState } from 'react';
import { AssistantChatbot } from './AssistantChatbot';
import { BrandHeader } from './Brand';
import { useLanguage } from '../context/LanguageContext';
import {
  getCurrentIncentivesMonthBadge,
  isIncentivesDataPendingReview,
} from '../data/floridaBuildersData';
import {
  fetchSharedLiveIncentivesDate,
  getInitialIncentivesDate,
} from '../utils/incentivesDateSync';

interface NavbarProps {
  onNavigate: (sectionId: string) => void;
  onOpenPdf: () => void;
  onResetSession?: () => void;
  onOpenResetModal?: () => void;
  onGoToFloridaIncentives?: () => void;
  onGoToRealtorPortal?: () => void;
  currentRoute?: 'main' | 'florida';
}

export const Navbar: React.FC<NavbarProps> = ({ 
  onNavigate, 
  onOpenPdf, 
  onResetSession,
  onOpenResetModal,
  onGoToFloridaIncentives,
  onGoToRealtorPortal,
  currentRoute = 'main'
}) => {
  const { lang, r5 } = useLanguage();
  const isEn = lang === 'en';
  const [syncedIncentivesDate, setSyncedIncentivesDate] = useState<Date>(() =>
    getInitialIncentivesDate()
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let active = true;
    fetchSharedLiveIncentivesDate().then((d) => {
      if (active) setSyncedIncentivesDate(d);
    });
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ timestamp?: number }>).detail;
      if (detail?.timestamp) {
        setSyncedIncentivesDate(new Date(detail.timestamp));
      }
    };
    window.addEventListener('incentives-month-sync', handler);
    return () => {
      active = false;
      window.removeEventListener('incentives-month-sync', handler);
    };
  }, []);

  const incentivesPendingReview = isIncentivesDataPendingReview(syncedIncentivesDate);
  const incentivesMonthBadge = `${getCurrentIncentivesMonthBadge(lang, syncedIncentivesDate)}${
    incentivesPendingReview ? (isEn ? ' · Review' : ' · Rev.') : ''
  }`;

  const handleResetTrigger = onOpenResetModal || onResetSession;

  return (
    <BrandHeader tool="house" controls={<AssistantChatbot onNavigateToSection={onNavigate} />} onStart={() => onNavigate('inicio')} extra={<>
      <button onClick={() => onNavigate('inicio')}>{isEn ? 'Purchase summary' : 'Resumen de compra'}</button>
      <button onClick={() => onNavigate('cierre')}>{isEn ? 'Closing costs' : 'Gastos de cierre'}</button>
      <button onClick={() => onNavigate('preguntas')}>{isEn ? 'FAQs' : 'Preguntas frecuentes'}</button>
      <button onClick={() => onNavigate('biblioteca')}>{isEn ? 'Resources' : 'Recursos'}</button>
      <button onClick={onGoToFloridaIncentives} aria-current={currentRoute === 'florida' ? 'page' : undefined}>
        {isEn ? 'Florida incentives' : 'Incentivos Florida'} · {incentivesMonthBadge}
      </button>
      <a href="/formulario" title={r5.navRealtorsTitle} onClick={e => {
        if (onGoToRealtorPortal && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          onGoToRealtorPortal();
        }
      }}>{r5.navRealtorsLabel}</a>
      <button onClick={handleResetTrigger}>{isEn ? 'Reset simulation' : 'Reiniciar simulación'}</button>
    </>}>
      <button onClick={() => onNavigate('calculadora')}>{isEn ? 'Calculator' : 'Calculadora'}</button>
      <button onClick={() => onNavigate('diagnostico')}>{isEn ? 'Assessment' : 'Diagnóstico'}</button>
      <button onClick={() => onNavigate('checklist')}>{isEn ? 'My checklist' : 'Mi checklist'}</button>
      <button onClick={() => onNavigate('asistencia')}>{isEn ? 'Buyer assistance' : 'Ayudas'}</button>
      <button onClick={onOpenPdf}>{isEn ? 'My PDF' : 'Mi PDF'}</button>
    </BrandHeader>
  );
};
