"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "@/context/AuthContext";
import type { ContentStats } from "@/types";

interface RatingsContextType {
  getStats: (
    contentId: string,
    fallbackRating?: number,
    fallbackCount?: number
  ) => ContentStats;
  setItemStats: (contentId: string, stats: ContentStats) => void;
  refreshStats: () => Promise<void>;
  watchlistIds: Set<string>;
  toggleWatchlist: (
    contentId: string,
    contentType: "movie" | "series"
  ) => Promise<{ ok: boolean; saved?: boolean; error?: string }>;
}

const RatingsContext = createContext<RatingsContextType | null>(null);

const EMPTY_WATCHLIST = new Set<string>();

export function RatingsProvider({
  children,
  initialStats = {},
}: {
  children: React.ReactNode;
  initialStats?: Record<string, ContentStats>;
}) {
  const { user } = useAuth();
  const [statsMap, setStatsMap] = useState<Record<string, ContentStats>>(initialStats);
  const [watchlistIds, setWatchlistIds] = useState<Set<string>>(EMPTY_WATCHLIST);

  const refreshStats = useCallback(async () => {
    try {
      const res = await fetch("/api/reviews?statsOnly=true", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.stats && typeof data.stats === "object") {
        setStatsMap(data.stats);
      }
    } catch {
      // keep existing stats on transient network failure
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/reviews?statsOnly=true", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.stats && typeof data.stats === "object") {
          setStatsMap(data.stats);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    fetch("/api/watchlist", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data) => {
        if (cancelled) return;
        const ids = new Set<string>(
          Array.isArray(data.items)
            ? data.items.map((item: { contentId: string }) => item.contentId)
            : []
        );
        setWatchlistIds(ids);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [user]);

  const effectiveWatchlist = user ? watchlistIds : EMPTY_WATCHLIST;

  const getStats = useCallback(
    (
      contentId: string,
      fallbackRating = 8.0,
      fallbackCount = 0
    ): ContentStats => {
      const live = statsMap[contentId];
      if (!live || live.reviewCount === 0) {
        return { rating: fallbackRating, reviewCount: fallbackCount };
      }
      return live;
    },
    [statsMap]
  );

  const setItemStats = useCallback((contentId: string, stats: ContentStats) => {
    setStatsMap((prev) => ({
      ...prev,
      [contentId]: stats,
    }));
  }, []);

  const toggleWatchlist = useCallback(
    async (contentId: string, contentType: "movie" | "series") => {
      try {
        const res = await fetch("/api/watchlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contentId, contentType }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || "Sign in required." };
        }
        setWatchlistIds((prev) => {
          const next = new Set(prev);
          if (data.saved) next.add(contentId);
          else next.delete(contentId);
          return next;
        });
        return { ok: true, saved: Boolean(data.saved) };
      } catch {
        return { ok: false, error: "Network error updating watchlist." };
      }
    },
    []
  );

  const value = useMemo(
    () => ({
      getStats,
      setItemStats,
      refreshStats,
      watchlistIds: effectiveWatchlist,
      toggleWatchlist,
    }),
    [getStats, setItemStats, refreshStats, effectiveWatchlist, toggleWatchlist]
  );

  return (
    <RatingsContext.Provider value={value}>{children}</RatingsContext.Provider>
  );
}

export function useRating(
  contentId: string,
  initialRating = 8.0,
  initialReviewCount = 0
): ContentStats {
  const context = useContext(RatingsContext);
  if (!context) {
    return { rating: initialRating, reviewCount: initialReviewCount };
  }
  return context.getStats(contentId, initialRating, initialReviewCount);
}

export function useRatingsContext() {
  return useContext(RatingsContext);
}
