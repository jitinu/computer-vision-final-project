"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Answers, DetectionResult } from "./types";

const STORAGE_KEY = "cv-house-state-v1";

export const emptyAnswers: Answers = { features: [], demographics: {} };

interface HouseState {
  answers: Answers;
  updateAnswers: (patch: Partial<Answers>) => void;
  detection: DetectionResult | null;
  setDetection: (d: DetectionResult | null) => void;
  imageDataUrl: string | null;
  setImageDataUrl: (url: string | null) => void;
  reset: () => void;
  hydrated: boolean;
}

const HouseContext = createContext<HouseState | null>(null);

export function HouseProvider({ children }: { children: ReactNode }) {
  const [answers, setAnswers] = useState<Answers>(emptyAnswers);
  const [detection, setDetection] = useState<DetectionResult | null>(null);
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Client-side only: keep state across page refreshes within the tab.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.answers) setAnswers({ ...emptyAnswers, ...saved.answers });
        if (saved.detection) setDetection(saved.detection);
        if (saved.imageDataUrl) setImageDataUrl(saved.imageDataUrl);
      }
    } catch {
      /* ignore corrupt storage */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const write = (withImage: boolean) =>
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ answers, detection, imageDataUrl: withImage ? imageDataUrl : null }),
      );
    try {
      write(true);
    } catch {
      try {
        write(false);
      } catch {
        /* storage unavailable */
      }
    }
  }, [answers, detection, imageDataUrl, hydrated]);

  const updateAnswers = useCallback(
    (patch: Partial<Answers>) => setAnswers((prev) => ({ ...prev, ...patch })),
    [],
  );

  const reset = useCallback(() => {
    setAnswers(emptyAnswers);
    setDetection(null);
    setImageDataUrl(null);
  }, []);

  const value = useMemo(
    () => ({
      answers,
      updateAnswers,
      detection,
      setDetection,
      imageDataUrl,
      setImageDataUrl,
      reset,
      hydrated,
    }),
    [answers, updateAnswers, detection, imageDataUrl, reset, hydrated],
  );

  return <HouseContext.Provider value={value}>{children}</HouseContext.Provider>;
}

export function useHouse() {
  const ctx = useContext(HouseContext);
  if (!ctx) throw new Error("useHouse must be used inside <HouseProvider>");
  return ctx;
}
