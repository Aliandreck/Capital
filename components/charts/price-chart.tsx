"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  LineStyle,
  createChart,
  type CandlestickData,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type UTCTimestamp,
} from "lightweight-charts";

import type { Candle } from "@/lib/mock/ohlc";
import { formatPrice } from "@/lib/utils";

export type ChartLineMeta =
  | { kind: "position"; id: string; field: "stopLoss" | "takeProfit" }
  | {
      kind: "pending";
      id: string;
      field: "triggerPrice" | "limitPrice" | "stopLoss" | "takeProfit";
    }
  | { kind: "draft"; field: "triggerPrice" | "limitPrice" };

export type ChartLine = {
  key: string;
  price: number;
  color: string;
  title: string;
  dashed?: boolean;
  draggable?: boolean;
  removable?: boolean;
  meta?: ChartLineMeta;
};

type PriceChartProps = {
  candles: Candle[];
  livePrice: number;
  precision: number;
  intervalSec: number;
  lines?: ChartLine[];
  /** Return false to snap the dragged line back to its original price. */
  onLineChange?: (meta: ChartLineMeta, price: number) => boolean | void;
  /** Fired when a removable line is double-clicked. */
  onLineDelete?: (meta: ChartLineMeta) => void;
};

type OverlayEntry = {
  line: ChartLine;
  api: IPriceLine;
  price: number;
};

const HIT_RADIUS_PX = 7;

export function PriceChart({
  candles,
  livePrice,
  precision,
  intervalSec,
  lines = [],
  onLineChange,
  onLineDelete,
}: PriceChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const lastCandleRef = useRef<Candle | null>(null);
  const overlaysRef = useRef<Map<string, OverlayEntry>>(new Map());
  const draggingRef = useRef<{
    key: string;
    price: number;
    originalPrice: number;
  } | null>(null);
  const precisionRef = useRef(precision);
  const onLineChangeRef = useRef(onLineChange);
  const onLineDeleteRef = useRef(onLineDelete);
  const candlesRef = useRef(candles);
  const [chartVersion, setChartVersion] = useState(0);
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === "light";
  const candlesReady = candles.length > 0;

  precisionRef.current = precision;
  onLineChangeRef.current = onLineChange;
  onLineDeleteRef.current = onLineDelete;
  candlesRef.current = candles;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const dark = !isLight;
    const palette = dark
      ? {
          text: "#8C96AA",
          grid: "rgba(28, 38, 60, 0.65)",
          border: "#1C263C",
          crosshair: "rgba(140, 150, 170, 0.4)",
          labelBackground: "#1C263C",
          priceLine: "rgba(140, 150, 170, 0.45)",
          up: "#FFCF01",
          down: "#FF5A5A",
          wickUp: "rgba(255, 207, 1, 0.75)",
          wickDown: "rgba(255, 90, 90, 0.7)",
        }
      : {
          text: "#6E6E6E",
          grid: "rgba(10, 10, 10, 0.08)",
          border: "#E4E4E4",
          crosshair: "rgba(110, 110, 110, 0.4)",
          labelBackground: "#E4E4E4",
          priceLine: "rgba(110, 110, 110, 0.5)",
          up: "#A67C00",
          down: "#D22B32",
          wickUp: "rgba(166, 124, 0, 0.7)",
          wickDown: "rgba(210, 43, 50, 0.7)",
        };

    const chart = createChart(container, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: palette.text,
        attributionLogo: false,
        fontFamily:
          "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
        fontSize: 10,
      },
      grid: {
        vertLines: {
          color: palette.grid,
          style: LineStyle.SparseDotted,
        },
        horzLines: {
          color: palette.grid,
          style: LineStyle.SparseDotted,
        },
      },
      rightPriceScale: {
        borderColor: palette.border,
        scaleMargins: { top: 0.12, bottom: 0.12 },
      },
      timeScale: {
        borderColor: palette.border,
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 3,
        barSpacing: 7,
        minBarSpacing: 3,
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: palette.crosshair,
          labelBackgroundColor: palette.labelBackground,
        },
        horzLine: {
          color: palette.crosshair,
          labelBackgroundColor: palette.labelBackground,
        },
      },
      localization: {
        priceFormatter: (price: number) => formatPrice(price, precision),
      },
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: palette.up,
      downColor: palette.down,
      borderVisible: false,
      wickUpColor: palette.wickUp,
      wickDownColor: palette.wickDown,
      priceLineColor: palette.priceLine,
      priceLineStyle: LineStyle.Dashed,
    });

    chartRef.current = chart;
    seriesRef.current = series;
    overlaysRef.current.clear();
    setChartVersion((version) => version + 1);

    function findDraggableAt(y: number) {
      const currentSeries = seriesRef.current;
      if (!currentSeries) {
        return null;
      }
      let best: { entry: OverlayEntry; distance: number } | null = null;
      for (const entry of overlaysRef.current.values()) {
        if (!entry.line.draggable || !entry.line.meta) {
          continue;
        }
        const lineY = currentSeries.priceToCoordinate(entry.price);
        if (lineY === null) {
          continue;
        }
        const distance = Math.abs(lineY - y);
        if (distance <= HIT_RADIUS_PX && (!best || distance < best.distance)) {
          best = { entry, distance };
        }
      }
      return best?.entry ?? null;
    }

    function handlePointerDown(event: PointerEvent) {
      const currentSeries = seriesRef.current;
      if (!currentSeries) {
        return;
      }
      const rect = container!.getBoundingClientRect();
      const entry = findDraggableAt(event.clientY - rect.top);
      if (!entry) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      draggingRef.current = {
        key: entry.line.key,
        price: entry.price,
        originalPrice: entry.price,
      };
      try {
        container!.setPointerCapture(event.pointerId);
      } catch {
        // Synthetic or already-released pointers cannot be captured.
      }
      container!.style.cursor = "grabbing";
    }

    function handlePointerMove(event: PointerEvent) {
      const currentSeries = seriesRef.current;
      if (!currentSeries) {
        return;
      }
      const rect = container!.getBoundingClientRect();
      const y = event.clientY - rect.top;
      const drag = draggingRef.current;
      if (!drag) {
        container!.style.cursor = findDraggableAt(y) ? "ns-resize" : "";
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const raw = currentSeries.coordinateToPrice(y);
      if (raw === null) {
        return;
      }
      const digits = precisionRef.current;
      const factor = Math.pow(10, digits);
      const next = Math.max(Math.round(raw * factor) / factor, 1 / factor);
      drag.price = next;
      const entry = overlaysRef.current.get(drag.key);
      if (entry) {
        entry.price = next;
        entry.api.applyOptions({ price: next });
      }
    }

    function finishDrag(event: PointerEvent) {
      const drag = draggingRef.current;
      if (!drag) {
        return;
      }
      draggingRef.current = null;
      container!.style.cursor = "";
      try {
        if (container!.hasPointerCapture(event.pointerId)) {
          container!.releasePointerCapture(event.pointerId);
        }
      } catch {
        // The pointer may already be gone.
      }
      const entry = overlaysRef.current.get(drag.key);
      if (
        entry?.line.meta &&
        Math.abs(drag.price - drag.originalPrice) > 1e-9
      ) {
        const accepted = onLineChangeRef.current?.(entry.line.meta, drag.price);
        if (accepted === false) {
          entry.price = drag.originalPrice;
          entry.api.applyOptions({ price: drag.originalPrice });
        }
      }
    }

    function handleDoubleClick(event: MouseEvent) {
      const currentSeries = seriesRef.current;
      if (!currentSeries) {
        return;
      }
      const rect = container!.getBoundingClientRect();
      const entry = findDraggableAt(event.clientY - rect.top);
      if (!entry?.line.removable || !entry.line.meta) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      onLineDeleteRef.current?.(entry.line.meta);
    }

    container.addEventListener("pointerdown", handlePointerDown, true);
    container.addEventListener("pointermove", handlePointerMove, true);
    container.addEventListener("pointerup", finishDrag, true);
    container.addEventListener("pointercancel", finishDrag, true);
    container.addEventListener("dblclick", handleDoubleClick, true);

    return () => {
      container.removeEventListener("pointerdown", handlePointerDown, true);
      container.removeEventListener("pointermove", handlePointerMove, true);
      container.removeEventListener("pointerup", finishDrag, true);
      container.removeEventListener("pointercancel", finishDrag, true);
      container.removeEventListener("dblclick", handleDoubleClick, true);
      draggingRef.current = null;
      overlaysRef.current.clear();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
      lastCandleRef.current = null;
    };
  }, [precision, isLight]);

  useEffect(() => {
    const series = seriesRef.current;
    if (!series) {
      return;
    }

    for (const entry of overlaysRef.current.values()) {
      series.removePriceLine(entry.api);
    }
    overlaysRef.current.clear();

    for (const line of lines) {
      const api = series.createPriceLine({
        price: line.price,
        color: line.color,
        lineWidth: 1,
        lineStyle: line.dashed ? LineStyle.Dashed : LineStyle.Solid,
        axisLabelVisible: true,
        title: line.title,
      });
      overlaysRef.current.set(line.key, { line, api, price: line.price });
    }
  }, [lines, isLight, chartVersion]);

  useEffect(() => {
    const series = seriesRef.current;
    if (!series || candles.length === 0) {
      return;
    }

    const data: CandlestickData<UTCTimestamp>[] = candles.map((candle) => ({
      time: candle.time as UTCTimestamp,
      open: candle.open,
      high: candle.high,
      low: candle.low,
      close: candle.close,
    }));

    series.setData(data);
    lastCandleRef.current = candles[candles.length - 1];
    chartRef.current?.timeScale().fitContent();
  }, [candles, isLight]);

  useEffect(() => {
    const chart = chartRef.current;
    const priceScale = chart?.priceScale("right");
    if (!chart || !priceScale) {
      return;
    }

    const prices = lines
      .map((line) => line.price)
      .filter((price) => Number.isFinite(price) && price > 0);
    if (prices.length === 0) {
      // No order levels: hand the price axis back to candle autoscaling.
      priceScale.setAutoScale(true);
      return;
    }
    if (!candlesReady) {
      return;
    }

    let min = Math.min(...prices);
    let max = Math.max(...prices);
    for (const candle of candlesRef.current) {
      if (candle.low < min) {
        min = candle.low;
      }
      if (candle.high > max) {
        max = candle.high;
      }
    }
    const span = Math.max(max - min, Math.abs(max) * 0.001, 1e-6);
    const pad = span * 0.08;
    priceScale.setAutoScale(false);
    priceScale.setVisibleRange({ from: min - pad, to: max + pad });
  }, [lines, chartVersion, candlesReady]);

  useEffect(() => {
    const series = seriesRef.current;
    const last = lastCandleRef.current;
    if (!series || !last) {
      return;
    }

    const currentBucket =
      Math.floor(Date.now() / 1000 / intervalSec) * intervalSec;

    if (currentBucket > last.time) {
      const next: Candle = {
        time: currentBucket,
        open: last.close,
        high: Math.max(last.close, livePrice),
        low: Math.min(last.close, livePrice),
        close: livePrice,
      };
      lastCandleRef.current = next;
      series.update({
        time: next.time as UTCTimestamp,
        open: next.open,
        high: next.high,
        low: next.low,
        close: next.close,
      });
      return;
    }

    const updated: Candle = {
      ...last,
      close: livePrice,
      high: Math.max(last.high, livePrice),
      low: Math.min(last.low, livePrice),
    };
    lastCandleRef.current = updated;
    series.update({
      time: updated.time as UTCTimestamp,
      open: updated.open,
      high: updated.high,
      low: updated.low,
      close: updated.close,
    });
  }, [livePrice, intervalSec]);

  return (
    <div
      ref={containerRef}
      className="h-full min-h-[280px] w-full"
      role="img"
      aria-label="Simulated candlestick price chart with draggable order lines. Drag a line to change its price, double-click to delete it."
    />
  );
}
