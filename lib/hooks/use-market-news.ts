"use client";

import { useEffect, useState } from "react";

export type NewsItem = {
  title: string;
  link: string;
  published: string;
};

const FALLBACK_NEWS: NewsItem[] = [
  {
    title: "Dollar steadies as markets weigh the rate outlook",
    link: "#",
    published: "Today",
  },
  {
    title: "Gold holds gains near recent highs",
    link: "#",
    published: "Today",
  },
  {
    title: "Sterling drifts ahead of UK data",
    link: "#",
    published: "Yesterday",
  },
];

const CACHE_KEY = "capitalt.news";
const CACHE_TTL = 60_000;

type Cached = { at: number; items: NewsItem[] };

export function useMarketNews() {
  const [items, setItems] = useState<NewsItem[]>(FALLBACK_NEWS);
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
          setItems(parsed.items);
          setLive(true);
          setLoading(false);
          return () => controller.abort();
        }
      }
    } catch {
      // Ignore storage failures.
    }

    const url =
      "https://api.rss2json.com/v1/api.json?rss_url=" +
      encodeURIComponent("https://www.forexfactory.com/news");

    fetch(url, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload: { items?: { title: string; link: string; pubDate: string }[] } | null) => {
        const mapped = (payload?.items ?? []).slice(0, 4).map((item) => ({
          title: item.title,
          link: item.link,
          published: new Date(item.pubDate).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          }),
        }));
        if (mapped.length > 0) {
          setItems(mapped);
          setLive(true);
          window.sessionStorage.setItem(
            CACHE_KEY,
            JSON.stringify({ at: Date.now(), items: mapped } satisfies Cached),
          );
        }
      })
      .catch(() => {
        // Keep the offline headlines.
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  return { items, live, loading };
}