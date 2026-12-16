import { useCallback, useEffect, useState } from 'react';
import type { Ruta55Language } from '../types';

export type SpeechState = 'idle' | 'speaking' | 'paused';

export function useSpeechReader(lang: Ruta55Language) {
  const [speechState, setSpeechState] = useState<SpeechState>('idle');

  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';

  const stop = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    setSpeechState('idle');
  }, [isSupported]);

  const speak = useCallback(
    (text: string) => {
      if (!isSupported || !text.trim()) return;
      window.speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = lang === 'en' ? 'en-US' : 'es-US';
      utterance.rate = 0.94;
      utterance.onend = () => setSpeechState('idle');
      utterance.onerror = () => setSpeechState('idle');
      setSpeechState('speaking');
      window.speechSynthesis.speak(utterance);
    },
    [isSupported, lang]
  );

  const togglePause = useCallback(() => {
    if (!isSupported) return;
    if (speechState === 'speaking') {
      window.speechSynthesis.pause();
      setSpeechState('paused');
    } else if (speechState === 'paused') {
      window.speechSynthesis.resume();
      setSpeechState('speaking');
    }
  }, [isSupported, speechState]);

  useEffect(() => {
    return () => {
      if (isSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isSupported]);

  return {
    isSupported,
    speechState,
    speak,
    togglePause,
    stop,
  };
}
