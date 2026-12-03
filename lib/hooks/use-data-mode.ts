"use client";

import { useSyncExternalStore } from "react";

import { getMode, getServerMode, subscribeMode } from "@/lib/services/mode";
import type { DataMode } from "@/lib/services/types";

export function useDataMode(): DataMode {
  return useSyncExternalStore(subscribeMode, getMode, getServerMode);
}