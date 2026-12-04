"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  CheckCircle2,
  Crown,
  Film,
  LogIn,
  Medal,
  PenLine,
  Search,
  Sparkles,
  Star,
  Tv,
  UserPlus,
  X,
} from "lucide-react";
import GenreChip from "@/components/ui/GenreChip";
import StarRating from "@/components/ui/StarRating";
import { useAuth } from "@/context/AuthContext";
import { useRatingsContext } from "@/context/RatingsContext";
import type { Movie, Series } from "@/types";

interface TopRatedViewProps {
  movies: Movie[];
  series: Series[];
}

const RATING_SENTIMENTS: Record<number, string> = {
  10: "Masterpiece",
  9: "Extraordinary",
  8: "Great Watch",
  7: "Good",
  6: "Decent",
  5: "Average",
  4: "Below Average",
  3: "Poor",
  2: "Very Poor",
  1: "Unwatchable",
};

export default function TopRatedView({ movies, series }: TopRatedViewProps) {
  const { user } = useAuth();
  const context = useRatingsContext();
  const searchParams = useSearchParams();
  const urlTab: "movie" | "series" =
    searchParams?.get("type") === "series" ? "series" : "movie";

  const [tabOverride, setTabOverride] = useState<"movie" | "series" | null>(null);
  const activeTab = tabOverride ?? urlTab;
  const [searchQuery, setSearchQuery] = useState("");

  // Quick rate modal state
  const [modalItem, setModalItem] = useState<Movie | Series | null>(null);
  const [modalRating, setModalRating] = useState<number>(9);
  const [modalHoverRating, setModalHoverRating] = useState<number | null>(null);
  const [modalComment, setModalComment] = useState("");
  const [modalError, setModalError] = useState("");
  const [modalSubmitting, setModalSubmitting] = useState(false);
  const [modalSuccess, setModalSuccess] = useState("");

  const switchTab = (tab: "movie" | "series") => {
    setTabOverride(tab);
    setSearchQuery("");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("type", tab);
      window.history.replaceState({}, "", url.toString());
    }
  };

  const rawItems = activeTab === "movie" ? movies : series;

  const items = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rawItems;
    return rawItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.genre.some((g) => g.toLowerCase().includes(q)) ||
        ("director" in item && item.director.toLowerCase().includes(q)) ||
        ("creator" in item && item.creator.toLowerCase().includes(q))
    );
  }, [rawItems, searchQuery]);

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalItem || !user) return;
    setModalError("");

    if (!modalComment.trim() || modalComment.trim().length < 3) {
      setModalError("Please write at least 3 characters.");
      return;
    }

    setModalSubmitting(true);
    const isSeries = "seasons" in modalItem;

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contentId: modalItem._id,
          contentType: isSeries ? "series" : "movie",
          rating: modalRating,
          title: `${RATING_SENTIMENTS[modalRating] ?? "Review"} of ${modalItem.title}`,
          body: modalComment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data.error || "Could not submit review.");
        setModalSubmitting(false);
        return;
      }

      if (data.stats) {
        context?.setItemStats(modalItem._id, data.stats);
      }

      setModalSuccess(
        `Your rating (${modalRating}/10) and review for ${modalItem.title} have been saved.`
      );
      setTimeout(() => {
        setModalSuccess("");
        setModalItem(null);
        setModalComment("");
      }, 1500);
    } catch {
      setModalError("Network error saving rating.");
    } finally {
      setModalSubmitting(false);
    }
  };

  const activeModalScore = modalHoverRating ?? modalRating;

  return (
    <div className="toprated-wrapper">
      <div className="toprated-controls-bar">
        <div
          className="toprated-tabs-pill"
          role="tablist"
          aria-label="Top rated media selector"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "movie"}
            className={`toprated-tab-btn ${activeTab === "movie" ? "active movie" : ""}`}
            onClick={() => switchTab("movie")}
          >
            <Film size={16} aria-hidden="true" />
            <span>Films (Top 10)</span>
            <span className="tab-count-bubble">{movies.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "series"}
            className={`toprated-tab-btn ${activeTab === "series" ? "active series" : ""}`}
            onClick={() => switchTab("series")}
          >
            <Tv size={16} aria-hidden="true" />
            <span>Series (Top 10)</span>
            <span className="tab-count-bubble">{series.length}</span>
          </button>
        </div>

        <div className="toprated-search-box">
          <Search size={15} className="toprated-search-icon" aria-hidden="true" />
          <input
            type="text"
            className="toprated-search-input"
            placeholder={`Filter top 10 ${activeTab === "movie" ? "films" : "series"}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="toprated-search-clear"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <div
        className={`toprated-header-badge ${activeTab === "series" ? "violet" : "gold"}`}
      >
        <Sparkles size={16} aria-hidden="true" />
        <span>
          Showing Cineverse Canon:{" "}
          <strong>Top 10 {activeTab === "movie" ? "Films" : "Series"}</strong>{" "}
          synced live with MongoDB community reviews
        </span>
      </div>

      {items.length === 0 ? (
        <div className="empty-state" style={{ marginBlock: 30 }}>
          <p className="empty-text">No items match &ldquo;{searchQuery}&rdquo;.</p>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setSearchQuery("")}
            style={{ marginTop: 10 }}
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="toprated-card-list">
          {items.map((item, index) => {
            const isSeries = "seasons" in item;
            const rank = index + 1;
            const rankFormatted = String(rank).padStart(2, "0");
            const liveStats = context
              ? context.getStats(item._id, item.rating, item.reviewCount)
              : { rating: item.rating, reviewCount: item.reviewCount };
            const detailHref = `/${isSeries ? "series" : "movies"}/${item._id}`;

            return (
              <div
                key={item._id}
                className={`toprated-card ${
                  activeTab === "series" ? "series-theme" : "movie-theme"
                } ${
                  rank === 1
                    ? "top-rank-1"
                    : rank <= 3
                    ? "top-rank-podium"
                    : ""
                }`}
              >
                <div className="toprated-card-rank">
                  {rank === 1 ? (
                    <div className="rank-podium-badge gold" title="#1 Highest Rated">
                      <Crown size={15} aria-hidden="true" />
                      <span>01</span>
                    </div>
                  ) : rank === 2 ? (
                    <div className="rank-podium-badge silver" title="#2 Highest Rated">
                      <Medal size={14} aria-hidden="true" />
                      <span>02</span>
                    </div>
                  ) : rank === 3 ? (
                    <div className="rank-podium-badge bronze" title="#3 Highest Rated">
                      <Medal size={14} aria-hidden="true" />
                      <span>03</span>
                    </div>
                  ) : (
                    <span className="rank-num">{rankFormatted}</span>
                  )}
                </div>

                <Link href={detailHref} className="toprated-card-poster">
                  <Image
                    src={item.posterUrl}
                    alt={`${item.title} poster`}
                    fill
                    sizes="(max-width: 640px) 72px, 92px"
                    style={{ objectFit: "cover" }}
                  />
                </Link>

                <div className="toprated-card-content">
                  <div className="toprated-card-title-row">
                    <Link href={detailHref} className="toprated-card-title">
                      {item.title}
                    </Link>
                    <span className="toprated-year-pill">{item.year}</span>
                  </div>

                  <div className="toprated-card-meta">
                    <span className="meta-highlight">
                      {isSeries
                        ? `Created by ${(item as Series).creator}`
                        : `Directed by ${(item as Movie).director}`}
                    </span>
                    <span className="meta-bullet">•</span>
                    <span>
                      {isSeries
                        ? `${(item as Series).seasons} ${
                            (item as Series).seasons === 1 ? "season" : "seasons"
                          }`
                        : `${(item as Movie).runtime} min`}
                    </span>
                    <span className="meta-bullet">•</span>
                    <span className="meta-tag">
                      {isSeries ? (item as Series).status : item.language}
                    </span>
                  </div>

                  <div className="toprated-card-genres">
                    {item.genre.slice(0, 3).map((g) => (
                      <GenreChip key={g} genre={g} size="sm" link={false} />
                    ))}
                    {item.streamingOn && item.streamingOn.length > 0 && (
                      <span className="streaming-badge">
                        On {item.streamingOn[0]}
                      </span>
                    )}
                  </div>

                  <p className="toprated-card-desc">{item.description}</p>
                </div>

                <div className="toprated-card-side">
                  <div className="score-block">
                    <div className="score-numeric-wrap">
                      <span
                        className={`score-big ${
                          activeTab === "series" ? "violet-text" : "gold-text"
                        }`}
                      >
                        {liveStats.rating.toFixed(1)}
                      </span>
                      <span className="score-out-of">/ 10</span>
                    </div>
                    <div className="score-stars-line">
                      <StarRating rating={liveStats.rating / 2} size={13} />
                    </div>
                    <span className="score-review-count">
                      {liveStats.reviewCount}{" "}
                      {liveStats.reviewCount === 1 ? "review" : "reviews"}
                    </span>
                  </div>

                  <div className="card-actions-group">
                    <button
                      type="button"
                      className="btn-quick-rate"
                      onClick={() => {
                        setModalItem(item);
                        setModalRating(9);
                        setModalHoverRating(null);
                        setModalComment("");
                        setModalError("");
                        setModalSuccess("");
                      }}
                    >
                      <PenLine size={13} aria-hidden="true" />
                      <span>Rate</span>
                    </button>

                    <Link href={detailHref} className="btn-detail-link">
                      <span>Explore</span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Rate Modal */}
      {modalItem && (
        <div className="modal-backdrop" onClick={() => setModalItem(null)}>
          <div
            className="modal-container"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="modal-head">
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div className="modal-poster-thumb">
                  <Image
                    src={modalItem.posterUrl}
                    alt={modalItem.title}
                    fill
                    sizes="48px"
                    style={{ objectFit: "cover" }}
                  />
                </div>
                <div>
                  <span className="modal-kicker">Community Rating</span>
                  <h3 id="modal-title" className="modal-title">
                    {modalItem.title} ({modalItem.year})
                  </h3>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setModalItem(null)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            {modalSuccess ? (
              <div className="modal-success-state">
                <CheckCircle2 size={36} color="var(--gold)" />
                <p>{modalSuccess}</p>
              </div>
            ) : !user ? (
              <div className="modal-body">
                <div className="auth-gate-box">
                  <div className="auth-gate-copy">
                    <strong>Sign in to rate this title</strong>
                    <p>
                      Your verified account name and Cloudinary avatar will appear alongside your rating.
                    </p>
                  </div>
                  <div className="auth-gate-actions">
                    <Link
                      href={`/auth/login?next=${encodeURIComponent(`/top-rated?type=${activeTab}`)}`}
                      className="btn btn-ghost btn-sm"
                    >
                      <LogIn size={14} aria-hidden="true" />
                      <span>Sign In</span>
                    </Link>
                    <Link
                      href={`/auth/signup?next=${encodeURIComponent(`/top-rated?type=${activeTab}`)}`}
                      className="btn btn-gold btn-sm"
                    >
                      <UserPlus size={14} aria-hidden="true" />
                      <span>Join</span>
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleModalSubmit} className="modal-body">
                <div className="posting-as-pill">
                  <span className="posting-as-avatar">
                    <Image
                      src={user.avatarUrl}
                      alt={user.name}
                      fill
                      sizes="32px"
                      style={{ objectFit: "cover" }}
                    />
                  </span>
                  <span>
                    Rating as <strong>{user.name}</strong>
                  </span>
                </div>

                <div className="modal-rating-picker">
                  <div className="picker-header">
                    <span>Your Score:</span>
                    <strong className="picker-sentiment">
                      {activeModalScore}.0 / 10 —{" "}
                      {RATING_SENTIMENTS[activeModalScore] ?? "Rated"}
                    </strong>
                  </div>

                  <div className="rating-stars-interactive modal-stars">
                    {Array.from({ length: 10 }, (_, i) => {
                      const score = i + 1;
                      const isFilled = score <= activeModalScore;
                      return (
                        <button
                          key={score}
                          type="button"
                          className={`star-pick-btn ${isFilled ? "filled" : ""}`}
                          onMouseEnter={() => setModalHoverRating(score)}
                          onMouseLeave={() => setModalHoverRating(null)}
                          onClick={() => setModalRating(score)}
                          aria-label={`Rate ${score} stars`}
                        >
                          <Star
                            size={22}
                            fill={isFilled ? "var(--gold)" : "rgba(255, 255, 255, 0.08)"}
                            color={isFilled ? "var(--gold)" : "rgba(255, 255, 255, 0.3)"}
                          />
                          <span className="star-num">{score}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="input-group">
                  <label htmlFor="modal-comment" className="input-label">
                    Your Review *
                  </label>
                  <textarea
                    id="modal-comment"
                    className="styled-textarea"
                    rows={3}
                    placeholder={`Share your thoughts on ${modalItem.title}...`}
                    value={modalComment}
                    onChange={(e) => setModalComment(e.target.value)}
                    required
                  />
                </div>

                {modalError && <p className="form-error-msg">{modalError}</p>}

                <div className="modal-foot">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setModalItem(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-gold btn-sm"
                    disabled={modalSubmitting}
                  >
                    <Sparkles size={14} aria-hidden="true" />
                    <span>{modalSubmitting ? "Saving..." : "Submit Review"}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
