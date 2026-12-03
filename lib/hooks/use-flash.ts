"use client";

import { useEffect, useRef, useState } from "react";

export function useFlash(value: number): "flash-up" | "flash-down" | "" {
  const previous = useRef(value);
  const [direction, setDirection] = useState<"flash-up" | "flash-down" | "">("");

  useEffect(() => {
    if (value === previous.current) {
      return;
    }
    const next = value > previous.current ? "flash-up" : "flash-down";
    previous.current = value;
    setDirection(next);
    const timer = window.setTimeout(() => setDirection(""), 320);
    return () => window.clearTimeout(timer);
  }, [value]);

  return direction;
}