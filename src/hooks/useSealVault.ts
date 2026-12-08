import { useCallback, useEffect, useState } from 'react';
import { REALMS } from '../data/realms';

export interface StampedSealItem {
  code: string;
  xPct: number; // 0..100 on Xuan paper scroll
  yPct: number; // 0..100 on Xuan paper scroll
  angle: number; // subtle hand-stamped tilt in degrees
}

export interface SealVaultPersisted {
  unlockedSeals: string[];
  stampedOnScroll: StampedSealItem[];
  travelerName: string;
  epigraph: string;
}

const STORAGE_KEY = 'huaxia_bajing_seal_vault_v1';

const DEFAULT_PERSISTED: SealVaultPersisted = {
  unlockedSeals: [],
  stampedOnScroll: [],
  travelerName: '观境雅士',
  epigraph: '移步换景，观天地大美，溯华夏八境。',
};

function loadInitial(): SealVaultPersisted {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED;
    const parsed = JSON.parse(raw) as Partial<SealVaultPersisted>;
    return {
      unlockedSeals: Array.isArray(parsed.unlockedSeals) ? parsed.unlockedSeals : [],
      stampedOnScroll: Array.isArray(parsed.stampedOnScroll) ? parsed.stampedOnScroll : [],
      travelerName: typeof parsed.travelerName === 'string' && parsed.travelerName.trim()
        ? parsed.travelerName
        : DEFAULT_PERSISTED.travelerName,
      epigraph: typeof parsed.epigraph === 'string' && parsed.epigraph.trim()
        ? parsed.epigraph
        : DEFAULT_PERSISTED.epigraph,
    };
  } catch {
    return DEFAULT_PERSISTED;
  }
}

export function useSealVault(onUnlockSound?: () => void) {
  const [state, setState] = useState<SealVaultPersisted>(loadInitial);
  const [previewAllMode, setPreviewAllMode] = useState(false);
  const [toastSealCode, setToastSealCode] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }, [state]);

  const unlockSeal = useCallback(
    (code: string) => {
      if (!REALMS.some((r) => r.code === code)) return;
      setState((prev) => {
        if (prev.unlockedSeals.includes(code)) return prev;
        onUnlockSound?.();
        setToastSealCode(code);
        return {
          ...prev,
          unlockedSeals: [...prev.unlockedSeals, code],
        };
      });
    },
    [onUnlockSound],
  );

  useEffect(() => {
    if (!toastSealCode) return;
    const t = window.setTimeout(() => setToastSealCode(null), 4600);
    return () => window.clearTimeout(t);
  }, [toastSealCode]);

  const stampSeal = useCallback((code: string, xPct: number, yPct: number) => {
    setState((prev) => {
      const filtered = prev.stampedOnScroll.filter((s) => s.code !== code);
      const angle = ((code.charCodeAt(0) * 7 + filtered.length * 11) % 9) - 4;
      return {
        ...prev,
        stampedOnScroll: [
          ...filtered,
          {
            code,
            xPct: Math.max(10, Math.min(90, xPct)),
            yPct: Math.max(12, Math.min(88, yPct)),
            angle,
          },
        ],
      };
    });
  }, []);

  const autoStampAvailable = useCallback((availableCodes: string[]) => {
    // Artistic Song-Yuan staggered placement clear of right colophon columns
    const slots: Array<[number, number]> = [
      [54, 24],
      [54, 34],
      [54, 44],
      [42, 30],
      [42, 41],
      [22, 44],
      [22, 74],
      [34, 79],
    ];
    setState((prev) => ({
      ...prev,
      stampedOnScroll: availableCodes.map((code, idx) => ({
        code,
        xPct: slots[idx % slots.length][0],
        yPct: slots[idx % slots.length][1],
        angle: ((idx * 5) % 9) - 4,
      })),
    }));
  }, []);

  const removeStamp = useCallback((code: string) => {
    setState((prev) => ({
      ...prev,
      stampedOnScroll: prev.stampedOnScroll.filter((s) => s.code !== code),
    }));
  }, []);

  const clearStamps = useCallback(() => {
    setState((prev) => ({ ...prev, stampedOnScroll: [] }));
  }, []);

  const resetVault = useCallback(() => {
    setPreviewAllMode(false);
    setState(DEFAULT_PERSISTED);
  }, []);

  const setTravelerName = useCallback((travelerName: string) => {
    setState((prev) => ({ ...prev, travelerName }));
  }, []);

  const setEpigraph = useCallback((epigraph: string) => {
    setState((prev) => ({ ...prev, epigraph }));
  }, []);

  const dismissToast = useCallback(() => setToastSealCode(null), []);

  return {
    unlockedSeals: state.unlockedSeals,
    stampedOnScroll: state.stampedOnScroll,
    travelerName: state.travelerName,
    epigraph: state.epigraph,
    previewAllMode,
    setPreviewAllMode,
    toastSealCode,
    dismissToast,
    unlockSeal,
    stampSeal,
    autoStampAvailable,
    removeStamp,
    clearStamps,
    resetVault,
    setTravelerName,
    setEpigraph,
  };
}
