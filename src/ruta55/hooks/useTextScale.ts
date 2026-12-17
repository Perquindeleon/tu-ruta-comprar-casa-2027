import { useCallback, useEffect, useState } from 'react';
import { RUTA55_CONFIG } from '../data/config';
import { TextScale } from '../types';

const SCALE_ORDER: TextScale[] = ['normal', 'large', 'xlarge'];
const ROOT_FONT_PCT: Record<TextScale, string> = {
  normal: '100%',
  large: '115%',
  xlarge: '130%',
};

function loadTextScale(): TextScale {
  if (typeof window === 'undefined') return 'normal';
  try {
    const val = window.localStorage.getItem(RUTA55_CONFIG.textScaleStorageKey);
    if (val === 'large' || val === 'xlarge') return val;
  } catch {
    // Ignore storage errors
  }
  return 'normal';
}

export function useTextScale() {
  const [scale, setScale] = useState<TextScale>(() => loadTextScale());

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.style.fontSize = ROOT_FONT_PCT[scale];
    return () => {
      document.documentElement.style.fontSize = '';
    };
  }, [scale]);

  const updateScale = useCallback((next: TextScale) => {
    setScale(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(RUTA55_CONFIG.textScaleStorageKey, next);
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const increaseScale = useCallback(() => {
    const idx = SCALE_ORDER.indexOf(scale);
    if (idx < SCALE_ORDER.length - 1) {
      updateScale(SCALE_ORDER[idx + 1]);
    }
  }, [scale, updateScale]);

  const decreaseScale = useCallback(() => {
    const idx = SCALE_ORDER.indexOf(scale);
    if (idx > 0) {
      updateScale(SCALE_ORDER[idx - 1]);
    }
  }, [scale, updateScale]);

  return {
    scale,
    canIncrease: scale !== 'xlarge',
    canDecrease: scale !== 'normal',
    increaseScale,
    decreaseScale,
  };
}
