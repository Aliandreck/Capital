"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  LineStyle,
  createChart,
  type CandlestickData,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from "lightweight-charts";

import type { Candle } from "@/lib/mock/ohlc";
import { formatPrice } from "@/lib/utils";

type PriceChartProps = {
  candles: Candle[];
  livePrice: number;
  precision: number;
  intervalSec: number;
};

export function PriceChart({
  candles,
  livePrice,
  precision,
  intervalSec,
}: PriceChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const lastCandleRef = useRef<Candle | null>(null);
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === "light";

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const dark = !isLight;
    const palette = dark
      ? {
          text: "#8A93A6",
          grid: "rgba(30, 37, 51, 0.6)",
          border: "#1E2533",
          crosshair: "rgba(138, 147, 166, 0.4)",
          labelBackground: "#1E2533",
          priceLine: "rgba(138, 147, 166, 0.45)",
          up: "#00C896",
          down: "#FF5A5F",
          wickUp: "rgba(0, 200, 150, 0.7)",
          wickDown: "rgba(255, 90, 95, 0.7)",
        }
      : {
          text: "#64748B",
          grid: "rgba(15, 23, 42, 0.08)",
          border: "#E2E8F0",
          crosshair: "rgba(100, 116, 139, 0.4)",
          labelBackground: "#E2E8F0",
          priceLine: "rgba(100, 116, 139, 0.5)",
          up: "#047857",
          down: "#D22B32",
          wickUp: "rgba(4, 120, 87, 0.7)",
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

    return () => {
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
      lastCandleRef.current = null;
    };
  }, [precision, isLight]);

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
      aria-label="Simulated candlestick price chart"
    />
  );
}