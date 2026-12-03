"use client";

import { useEffect, useState } from "react";

export type CalendarEvent = {
  title: string;
  country: string;
  date: string;
  impact: "High" | "Medium" | "Low";
  forecast: string;
  previous: string;
};

const CACHE_KEY = "capitalt.calendar";
const CACHE_TTL = 60_000;

function dayOffset(days: number, hour: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 30, 0, 0);
  return date.toISOString();
}

const FALLBACK_EVENTS: CalendarEvent[] = [
  {
    title: "US CPI m/m",
    country: "USD",
    date: dayOffset(1, 13),
    impact: "High",
    forecast: "—",
    previous: "—",
  },
  {
    title: "ECB press conference",
    country: "EUR",
    date: dayOffset(2, 13),
    impact: "High",
    forecast: "—",
    previous: "—",
  },
  {
    title: "UK GDP q/q",
    country: "GBP",
    date: dayOffset(3, 7),
    impact: "Medium",
    forecast: "—",
    previous: "—",
  },
  {
    title: "US non-farm payrolls",
    country: "USD",
    date: dayOffset(4, 13),
    impact: "High",
    forecast: "—",
    previous: "—",
  },
  {
    title: "Japan trade balance",
    country: "JPY",
    date: dayOffset(5, 0),
    impact: "Low",
    forecast: "—",
    previous: "—",
  },
];

type Cached = { at: number; items: CalendarEvent[] };

type RawEvent = {
  title?: string;
  country?: string;
  date?: string;
  impact?: string;
  forecast?: string;
  previous?: string;
};

export function useEconomicCalendar() {
  const [events, setEvents] = useState<CalendarEvent[]>(FALLBACK_EVENTS);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    if (process.env.NEXT_PUBLIC_USE_LIVE_DATA !== "true") {
      setLoading(false);
      return () => controller.abort();
    }

    try {
      const cached = window.sessionStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as Cached;
        if (Date.now() - parsed.at < CACHE_TTL && parsed.items.length > 0) {
          setEvents(parsed.items);
          setLive(true);
          setLoading(false);
          return () => controller.abort();
        }
      }
    } catch {
      // Ignore storage failures.
    }

    fetch("https://nfs.faireconomy.media/ff_calendar_thisweek.json", {
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload: RawEvent[] | null) => {
        const mapped = (payload ?? [])
          .slice(0, 5)
          .map((event): CalendarEvent => ({
            title: event.title ?? "Economic release",
            country: event.country ?? "—",
            date: event.date ?? new Date().toISOString(),
            impact:
              event.impact === "High" ||
              event.impact === "Medium" ||
              event.impact === "Low"
                ? event.impact
                : "Low",
            forecast: event.forecast ?? "—",
            previous: event.previous ?? "—",
          }));
        if (mapped.length > 0) {
          setEvents(mapped);
          setLive(true);
          window.sessionStorage.setItem(
            CACHE_KEY,
            JSON.stringify({ at: Date.now(), items: mapped } satisfies Cached),
          );
        }
      })
      .catch(() => {
        // Keep the offline schedule.
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  return { events, live, loading };
}