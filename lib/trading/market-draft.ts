"use client";

import { useSyncExternalStore } from "react";

import type { TradeSide } from "./types";

/**
 * The market order being composed in the ticket. The chart renders a single
 * preview line at the market price; dragging it up or down fills the ticket's
 * TP/SL inputs before the order is confirmed.
 *
 * `revision` only advances when the chart edits a level, so the ticket can
 * distinguish its own edits from drags on the chart.
 */
export type MarketDraft = {
  symbol: string;
  side: TradeSide;
  price: number;
  stopLoss?: number;
  takeProfit?: number;
  revision: number;
};

type MarketDraftInput = Omit<MarketDraft, "revision">;

const listeners = new Set<() => void>();
let state: MarketDraft | null = null;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): MarketDraft | null {
  return state;
}

function getServerSnapshot(): MarketDraft | null {
  return null;
}

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

export function setMarketDraft(next: MarketDraftInput | null): void {
  if (!next) {
    if (state === null) {
      return;
    }
    state = null;
    emit();
    return;
  }
  if (
    state &&
    state.symbol === next.symbol &&
    state.side === next.side &&
    state.price === next.price &&
    state.stopLoss === next.stopLoss &&
    state.takeProfit === next.takeProfit
  ) {
    return;
  }
  const samePreview =
    state !== null &&
    state.symbol === next.symbol &&
    state.side === next.side &&
    state.price === next.price;
  state = { ...next, revision: samePreview ? state!.revision : 0 };
  emit();
}

export function setMarketDraftLevel(
  field: "stopLoss" | "takeProfit",
  price: number,
): void {
  if (!state || state[field] === price) {
    return;
  }
  state = { ...state, [field]: price, revision: state.revision + 1 };
  emit();
}

export function clearMarketDraftLevel(
  field: "stopLoss" | "takeProfit",
): void {
  if (!state || state[field] === undefined) {
    return;
  }
  const next = { ...state, revision: state.revision + 1 };
  delete next[field];
  state = next;
  emit();
}

export function useMarketDraft(): MarketDraft | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
