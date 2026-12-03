"use client";

import { useEffect, useRef, useState } from "react";

/**
 * localStorage-backed state that is safe to render on the server.
 * Reads after mount so SSR markup and the first client render match.
 */
export function useLocalStorage<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(initialValue);
  const [hydrated, setHydrated] = useState(false);
  const keyRef = useRef(key);

  useEffect(() => {
    keyRef.current = key;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) {
        setValue(JSON.parse(raw) as T);
      }
    } catch {
      // Corrupt or unavailable storage: keep the initial value.
    }
    setHydrated(true);
  }, [key]);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    try {
      window.localStorage.setItem(keyRef.current, JSON.stringify(value));
    } catch {
      // Quota or privacy mode: state still works in memory.
    }
  }, [value, hydrated]);

  return [value, setValue, hydrated] as const;
}