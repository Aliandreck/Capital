"use client";

import { useSyncExternalStore } from "react";

import type { PendingOrderType } from "./types";

/**
 * The pending order currently being composed in the ticket. The chart draws it
 * as draggable preview lines, so the user positions the price before placing.
 */
export type PendingDraft = {
  symbol: string;
  type: PendingOrderType;
  triggerPrice: number;
  limitPrice?: number;
};

const listeners = new Set<() => void>();
let state: PendingDraft | null = null;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): PendingDraft | null {
  return state;
}

function getServerSnapshot(): PendingDraft | null {
  return null;
}

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

export function setPendingDraft(next: PendingDraft | null): void {
  if (state === next) {
    return;
  }
  if (
    state &&
    next &&
    state.symbol === next.symbol &&
    state.type === next.type &&
    state.triggerPrice === next.triggerPrice &&
    state.limitPrice === next.limitPrice
  ) {
    return;
  }
  state = next;
  emit();
}

/** Called when a preview line on the chart is dragged to a new price. */
export function updatePendingDraftPrice(
  field: "triggerPrice" | "limitPrice",
  price: number,
): void {
  if (!state) {
    return;
  }
  state = { ...state, [field]: price };
  emit();
}

export function usePendingDraft(): PendingDraft | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
