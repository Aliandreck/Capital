import type { Instrument } from "@/lib/mock/markets";
import type { Position, TradeSide } from "./types";

export function spreadPips(instrument: Instrument, spread: number): number {
  return spread / instrument.pipSize;
}

export function pipValuePerLot(instrument: Instrument): number {
  return instrument.contractSize * instrument.pipSize;
}

export function marginRequired(
  instrument: Instrument,
  lots: number,
  price: number,
  leverage: number,
): number {
  return (lots * instrument.contractSize * price) / leverage;
}

export function positionPnl(
  position: Position,
  currentPrice: number,
  contractSize: number,
): number {
  const direction = position.side === "buy" ? 1 : -1;
  return (
    (currentPrice - position.openPrice) *
    direction *
    position.lots *
    contractSize
  );
}

/** Realized P/L for a closing price, using the position's instrument size. */
export function realizedPnl(
  side: TradeSide,
  lots: number,
  openPrice: number,
  closePrice: number,
  contractSize: number,
): number {
  const direction = side === "buy" ? 1 : -1;
  return (closePrice - openPrice) * direction * lots * contractSize;
}

export function formatPips(value: number): string {
  return `${value.toFixed(1)} pips`;
}