"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useRatingsContext } from "@/context/RatingsContext";

interface WatchlistButtonProps {
  contentId: string;
  contentType: "movie" | "series";
}

export default function WatchlistButton({
  contentId,
  contentType,
}: WatchlistButtonProps) {
  const router = useRouter();
  const { user } = useAuth();
  const ctx = useRatingsContext();
  const [busy, setBusy] = useState(false);

  const saved = Boolean(ctx?.watchlistIds.has(contentId));

  const handleClick = async () => {
    if (!user) {
      router.push(
        `/auth/login?next=${encodeURIComponent(
          `/${contentType === "movie" ? "movies" : "series"}/${contentId}`
        )}`
      );
      return;
    }
    if (!ctx || busy) return;
    setBusy(true);
    await ctx.toggleWatchlist(contentId, contentType);
    setBusy(false);
  };

  return (
    <button
      type="button"
      className={`btn btn-ghost ${saved ? "is-saved-watchlist" : ""}`}
      onClick={handleClick}
      disabled={busy}
      aria-pressed={saved}
    >
      {saved ? (
        <>
          <BookmarkCheck size={16} aria-hidden="true" />
          <span>In Watchlist</span>
        </>
      ) : (
        <>
          <Bookmark size={16} aria-hidden="true" />
          <span>Save to Watchlist</span>
        </>
      )}
    </button>
  );
}
