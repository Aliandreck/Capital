import type { DataMode } from "./types";

const STORAGE_KEY = "capitalt.data-mode";
const listeners = new Set<() => void>();
let cached: DataMode | null = null;

function environmentMode(): DataMode {
  return process.env.NEXT_PUBLIC_DATA_MODE === "live" ? "live" : "demo";
}

function isDataMode(value: unknown): value is DataMode {
  return value === "demo" || value === "live";
}

/** Active mode for this browser; persisted choice wins over the env default. */
export function getMode(): DataMode {
  if (typeof window === "undefined") {
    return environmentMode();
  }
  if (cached === null) {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      stored = null;
    }
    cached = isDataMode(stored) ? stored : environmentMode();
  }
  return cached;
}

export function getServerMode(): DataMode {
  return environmentMode();
}

export function subscribeMode(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setMode(mode: DataMode): void {
  if (cached === mode) {
    return;
  }
  cached = mode;
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Storage is optional; the in-memory choice still applies.
  }
  for (const listener of listeners) {
    listener();
  }
}