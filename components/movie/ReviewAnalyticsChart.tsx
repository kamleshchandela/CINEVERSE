"use client";

import { useMemo, useState } from "react";
import { Award, BarChart3, Star, TrendingUp } from "lucide-react";
import type { Review } from "@/types";

interface ReviewAnalyticsChartProps {
  reviews: Review[];
  fallbackRating: number;
}

export default function ReviewAnalyticsChart({
  reviews,
  fallbackRating,
}: ReviewAnalyticsChartProps) {
  const [hoveredBucket, setHoveredBucket] = useState<number | null>(null);

  const analytics = useMemo(() => {
    const counts: Record<number, number> = {};
    for (let s = 1; s <= 10; s++) counts[s] = 0;

    for (const r of reviews) {
      const score = Math.max(1, Math.min(10, Math.round(r.rating)));
      counts[score] = (counts[score] || 0) + 1;
    }

    const total = reviews.length;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    const avg = total > 0 ? Number((sum / total).toFixed(1)) : fallbackRating;
    const maxCount = Math.max(1, ...Object.values(counts));

    // Sentiment buckets
    const masterpiece = (counts[10] || 0) + (counts[9] || 0);
    const great = (counts[8] || 0) + (counts[7] || 0);
    const mixed = (counts[6] || 0) + (counts[5] || 0);
    const critical = (counts[4] || 0) + (counts[3] || 0) + (counts[2] || 0) + (counts[1] || 0);

    // Chronological trend points (up to last 10 reviews)
    const sorted = [...reviews].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    const recent = sorted.slice(-10);

    return {
      counts,
      total,
      avg,
      maxCount,
      sentiments: [
        { label: "Masterpiece (9–10)", count: masterpiece, color: "#e8c98a" },
        { label: "Great (7–8)", count: great, color: "#72d6a0" },
        { label: "Mixed (5–6)", count: mixed, color: "#9270f5" },
        { label: "Critical (1–4)", count: critical, color: "#d98a9a" },
      ],
      recent,
    };
  }, [reviews, fallbackRating]);

  // SVG Donut math
  const donutSegments = useMemo(() => {
    const total = analytics.total || 1;
    const radius = 38;
    const circumference = 2 * Math.PI * radius;

    return analytics.sentiments.reduce<
      Array<{
        label: string;
        count: number;
        color: string;
        ratio: number;
        dasharray: string;
        dashoffset: number;
        accOffset: number;
      }>
    >((acc, s) => {
      const prevOffset = acc.length > 0 ? acc[acc.length - 1].accOffset : 0;
      const ratio = analytics.total > 0 ? s.count / total : 0;
      const length = ratio * circumference;
      acc.push({
        ...s,
        ratio,
        dasharray: `${length} ${circumference - length}`,
        dashoffset: -prevOffset,
        accOffset: prevOffset + length,
      });
      return acc;
    }, []);
  }, [analytics]);

  // SVG Sparkline path for score trend
  const sparkline = useMemo(() => {
    const pts = analytics.recent;
    if (pts.length === 0) return null;
    const w = 240;
    const h = 68;
    const padX = 12;
    const padY = 10;
    const usableW = w - padX * 2;
    const usableH = h - padY * 2;

    const coords = pts.map((r, i) => {
      const x =
        pts.length === 1
          ? w / 2
          : padX + (i / (pts.length - 1)) * usableW;
      const y = padY + ((10 - r.rating) / 9) * usableH;
      return { x, y, rating: r.rating, author: r.author };
    });

    const linePath = coords
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(" ");

    const areaPath =
      coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${h} L ${coords[0].x.toFixed(1)} ${h} Z`
        : "";

    return { coords, linePath, areaPath, w, h };
  }, [analytics.recent]);

  return (
    <div className="analytics-grid">
      {/* Panel 1: 1-10 Score Distribution Bar Chart */}
      <div className="analytics-card">
        <div className="analytics-card-head">
          <div className="analytics-title-wrap">
            <BarChart3 size={16} className="analytics-icon" aria-hidden="true" />
            <h3>Rating Distribution</h3>
          </div>
          <span className="analytics-pill">
            <Star size={12} fill="currentColor" aria-hidden="true" />
            <span>{analytics.avg.toFixed(1)} avg</span>
          </span>
        </div>

        <div className="dist-chart-bars" role="img" aria-label="Rating distribution from 1 to 10">
          {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((score) => {
            const count = analytics.counts[score] || 0;
            const heightPct =
              analytics.total > 0
                ? Math.max(count > 0 ? 12 : 4, Math.round((count / analytics.maxCount) * 100))
                : 4;
            const isActive = hoveredBucket === score;

            return (
              <button
                key={score}
                type="button"
                className={`dist-col-btn ${isActive ? "is-active" : ""}`}
                onMouseEnter={() => setHoveredBucket(score)}
                onMouseLeave={() => setHoveredBucket(null)}
                onFocus={() => setHoveredBucket(score)}
                onBlur={() => setHoveredBucket(null)}
                aria-label={`Score ${score}: ${count} ${count === 1 ? "review" : "reviews"}`}
              >
                <span className="dist-col-count">{count}</span>
                <div className="dist-col-track">
                  <div
                    className={`dist-col-bar ${score >= 9 ? "tier-gold" : score >= 7 ? "tier-green" : "tier-muted"}`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="dist-col-label">{score}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Panel 2: Sentiment Ring + Trend Sparkline */}
      <div className="analytics-card">
        <div className="analytics-card-head">
          <div className="analytics-title-wrap">
            <Award size={16} className="analytics-icon" aria-hidden="true" />
            <h3>Audience Sentiment</h3>
          </div>
          <span className="analytics-sub-count">
            {analytics.total} {analytics.total === 1 ? "review" : "reviews"}
          </span>
        </div>

        <div className="sentiment-body">
          <div className="sentiment-donut-wrap">
            <svg viewBox="0 0 100 100" className="sentiment-donut-svg" aria-hidden="true">
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="none"
                stroke="rgba(255,255,255,0.06)"
                strokeWidth="10"
              />
              {analytics.total > 0 &&
                donutSegments.map((seg) =>
                  seg.count > 0 ? (
                    <circle
                      key={seg.label}
                      cx="50"
                      cy="50"
                      r="38"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="10"
                      strokeDasharray={seg.dasharray}
                      strokeDashoffset={seg.dashoffset}
                      strokeLinecap="round"
                      transform="rotate(-90 50 50)"
                    />
                  ) : null
                )}
            </svg>
            <div className="sentiment-donut-center">
              <strong>{analytics.avg.toFixed(1)}</strong>
              <span>/ 10</span>
            </div>
          </div>

          <div className="sentiment-legend">
            {analytics.sentiments.map((s) => {
              const pct =
                analytics.total > 0 ? Math.round((s.count / analytics.total) * 100) : 0;
              return (
                <div key={s.label} className="sentiment-legend-row">
                  <span
                    className="sentiment-dot"
                    style={{ backgroundColor: s.color }}
                    aria-hidden="true"
                  />
                  <span className="sentiment-label">{s.label}</span>
                  <span className="sentiment-val">{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>

        {sparkline && (
          <div className="trend-wrap">
            <div className="trend-head">
              <TrendingUp size={13} aria-hidden="true" />
              <span>Recent Rating Momentum</span>
            </div>
            <svg
              viewBox={`0 0 ${sparkline.w} ${sparkline.h}`}
              className="trend-svg"
              role="img"
              aria-label="Recent rating trend"
            >
              <defs>
                <linearGradient id="trendArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#e8c98a" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#e8c98a" stopOpacity="0" />
                </linearGradient>
              </defs>
              {sparkline.areaPath && (
                <path d={sparkline.areaPath} fill="url(#trendArea)" />
              )}
              {sparkline.coords.length > 1 && (
                <path
                  d={sparkline.linePath}
                  fill="none"
                  stroke="#e8c98a"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {sparkline.coords.map((pt, idx) => (
                <circle
                  key={idx}
                  cx={pt.x}
                  cy={pt.y}
                  r="3.2"
                  fill="#e8c98a"
                  stroke="#121117"
                  strokeWidth="1.5"
                >
                  <title>{`${pt.author}: ${pt.rating}/10`}</title>
                </circle>
              ))}
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
