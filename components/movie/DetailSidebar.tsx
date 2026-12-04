"use client";

import { Tv } from "lucide-react";
import { useRating } from "@/context/RatingsContext";
import type { Movie, Series } from "@/types";

interface DetailSidebarProps {
  item: Movie | Series;
  type: "movie" | "series";
}

export default function DetailSidebar({ item, type }: DetailSidebarProps) {
  const { rating, reviewCount } = useRating(item._id, item.rating, item.reviewCount);
  const isSeries = type === "series";
  const movie = !isSeries ? (item as Movie) : null;
  const series = isSeries ? (item as Series) : null;

  return (
    <aside>
      <div className="info-panel">
        <div className="info-row">
          <span className="info-label">{isSeries ? "Creator" : "Director"}</span>
          <span className="info-value">{isSeries ? series?.creator : movie?.director}</span>
        </div>

        <div className="info-row">
          <span className="info-label">{isSeries ? "Premiered" : "Released"}</span>
          <span className="info-value">{item.year}</span>
        </div>

        {isSeries && series && (
          <>
            <div className="info-row">
              <span className="info-label">Seasons</span>
              <span className="info-value">{series.seasons}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Episodes</span>
              <span className="info-value">{series.episodes}</span>
            </div>
          </>
        )}

        {!isSeries && movie && (
          <div className="info-row">
            <span className="info-label">Runtime</span>
            <span className="info-value">{movie.runtime} min</span>
          </div>
        )}

        <div className="info-row">
          <span className="info-label">Language</span>
          <span className="info-value">{item.language}</span>
        </div>

        {isSeries && series && (
          <div className="info-row">
            <span className="info-label">Status</span>
            <span
              className={`status-badge ${
                series.status === "Ongoing" ? "status-ongoing" : "status-ended"
              }`}
            >
              {series.status}
            </span>
          </div>
        )}

        <div className="info-row">
          <span className="info-label">Genres</span>
          <span className="info-value">{item.genre.join(", ")}</span>
        </div>

        {/* Live Dynamic Rating */}
        <div className="info-row">
          <span className="info-label">Live Rating</span>
          <span className="info-value" style={{ color: isSeries ? "#c4b5fd" : "var(--gold)", fontWeight: 700 }}>
            {rating.toFixed(1)} / 10
          </span>
        </div>

        {/* Live Dynamic Reviews Count */}
        <div className="info-row">
          <span className="info-label">Reviews</span>
          <span className="info-value" style={{ fontWeight: 600 }}>
            {reviewCount} {reviewCount === 1 ? "review" : "reviews"}
          </span>
        </div>

        <div className="info-row">
          <span className="info-label">Top ten</span>
          <span className="info-value">#{item.topTenRank}</span>
        </div>

        <div style={{ marginTop: 18 }}>
          <span className="info-label">Where to watch</span>
          <div className="stream-list">
            {item.streamingOn.map((service) => (
              <span key={service} className="stream-pill">
                <Tv size={13} aria-hidden="true" />
                {service}
              </span>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}

