import { cn } from "@/lib/utils";
import type { Candle } from "@/lib/mock/ohlc";

type MiniCandlesProps = {
  candles: Candle[];
  className?: string;
  showGrid?: boolean;
  animate?: boolean;
  ariaLabel?: string;
};

const WIDTH = 560;
const HEIGHT = 220;
const PAD_TOP = 12;
const PAD_BOTTOM = 12;
const PAD_X = 4;

export function MiniCandles({
  candles,
  className,
  showGrid = true,
  animate = true,
  ariaLabel,
}: MiniCandlesProps) {
  if (candles.length === 0) {
    return null;
  }

  const highs = candles.map((candle) => candle.high);
  const lows = candles.map((candle) => candle.low);
  const rawMax = Math.max(...highs);
  const rawMin = Math.min(...lows);
  const span = rawMax - rawMin || rawMax * 0.01;
  const max = rawMax + span * 0.08;
  const min = rawMin - span * 0.08;

  const y = (price: number) =>
    PAD_TOP + (1 - (price - min) / (max - min)) * (HEIGHT - PAD_TOP - PAD_BOTTOM);

  const slot = (WIDTH - PAD_X * 2) / candles.length;
  const bodyWidth = Math.max(2.4, slot * 0.52);
  const lastCandle = candles[candles.length - 1];
  const lastY = y(lastCandle.close);
  const lastX = PAD_X + (candles.length - 1) * slot + slot / 2;
  const rising = lastCandle.close >= candles[0].open;
  const accent = rising ? "var(--chart-up)" : "var(--chart-down)";

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      className={cn("h-full w-full", className)}
      role={ariaLabel ? "img" : undefined}
      aria-hidden={ariaLabel ? undefined : true}
      aria-label={ariaLabel}
    >
      {ariaLabel ? <title>{ariaLabel}</title> : null}

      {showGrid
        ? [0.18, 0.4, 0.62, 0.84].map((ratio) => (
            <line
              key={ratio}
              x1={0}
              x2={WIDTH}
              y1={HEIGHT * ratio}
              y2={HEIGHT * ratio}
              stroke="var(--chart-grid-line)"
              strokeDasharray="2 6"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
          ))
        : null}

      {candles.map((candle, index) => {
        const up = candle.close >= candle.open;
        const color = up ? "var(--chart-up)" : "var(--chart-down)";
        const x = PAD_X + index * slot + slot / 2;
        const openY = y(candle.open);
        const closeY = y(candle.close);
        const top = Math.min(openY, closeY);
        const bodyHeight = Math.max(1.4, Math.abs(closeY - openY));

        return (
          <g key={candle.time}>
            <line
              x1={x}
              x2={x}
              y1={y(candle.high)}
              y2={y(candle.low)}
              stroke={color}
              strokeWidth={1}
              opacity={0.7}
              vectorEffect="non-scaling-stroke"
            />
            <rect
              x={x - bodyWidth / 2}
              y={top}
              width={bodyWidth}
              height={bodyHeight}
              rx={0.8}
              fill={color}
              opacity={up ? 0.92 : 0.82}
            />
          </g>
        );
      })}

      <line
        x1={0}
        x2={WIDTH}
        y1={lastY}
        y2={lastY}
        stroke={accent}
        strokeDasharray="3 5"
        strokeWidth={1}
        opacity={0.32}
        vectorEffect="non-scaling-stroke"
      />
      <circle
        cx={lastX}
        cy={lastY}
        r={2.6}
        fill={accent}
        className={animate ? "animate-pulse-dot" : undefined}
      />
    </svg>
  );
}