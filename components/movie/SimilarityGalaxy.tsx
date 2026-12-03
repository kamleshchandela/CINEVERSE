"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Compass,
  Film,
  Orbit,
  Sparkles,
  Star,
  Tv,
} from "lucide-react";
import type { SimilarTitleMatch } from "@/types";

interface SimilarityGalaxyProps {
  centerTitle: string;
  centerId: string;
  centerType: "movie" | "series";
  centerPoster: string;
  centerRating: number;
  matches: SimilarTitleMatch[];
  onSelectCenter?: (match: SimilarTitleMatch) => void;
}

type ConnectionFilter = "all" | "creator" | "genre" | "cast" | "language";

export default function SimilarityGalaxy({
  centerTitle,
  centerId,
  centerType,
  centerPoster,
  centerRating,
  matches,
  onSelectCenter,
}: SimilarityGalaxyProps) {
  const [filter, setFilter] = useState<ConnectionFilter>("all");
  const [activeId, setActiveId] = useState<string>(matches[0]?.id ?? "");

  const visibleMatches = useMemo(() => {
    const filtered = matches.filter((m) => {
      if (filter === "all") return true;
      const joined = m.reasons.join(" ").toLowerCase();
      if (filter === "creator") return joined.includes("same creator");
      if (filter === "genre") return joined.includes("genres:");
      if (filter === "cast") return joined.includes("shared cast");
      if (filter === "language") return joined.includes("cinema");
      return true;
    });
    return (filtered.length > 0 ? filtered : matches).slice(0, 8);
  }, [matches, filter]);

  const activeNode =
    visibleMatches.find((m) => m.id === activeId) ?? visibleMatches[0] ?? null;

  // Deterministic two-ring orbital layout so nodes never overlap
  const positionedNodes = useMemo(() => {
    return visibleMatches.map((node, i) => {
      const isInner = i < 4;
      const ringCount = isInner ? Math.min(4, visibleMatches.length) : Math.max(1, visibleMatches.length - 4);
      const idxInRing = isInner ? i : i - 4;
      const baseAngle = isInner ? -Math.PI / 4 : 0;
      const angle = baseAngle + (idxInRing / ringCount) * Math.PI * 2;
      const radiusPct = isInner ? 27 : 41;
      const xPct = 50 + Math.cos(angle) * radiusPct;
      const yPct = 50 + Math.sin(angle) * radiusPct;
      return { ...node, xPct, yPct, isInner };
    });
  }, [visibleMatches]);

  if (matches.length === 0) return null;

  return (
    <section className="detail-section galaxy-section" id="galaxy">
      <div className="galaxy-head">
        <div>
          <div className="galaxy-kicker">
            <Orbit size={15} aria-hidden="true" />
            <span>Similarity Constellation</span>
          </div>
          <h2 className="detail-heading" style={{ marginBottom: 4 }}>
            Connected Cinema Galaxy
          </h2>
          <p className="section-sub">
            Discover titles linked to <strong>{centerTitle}</strong> by shared director, cast, genre, and language.
          </p>
        </div>

        <div className="galaxy-filters" role="group" aria-label="Filter galaxy connections">
          {(
            [
              { id: "all", label: "All Links" },
              { id: "genre", label: "Genre" },
              { id: "creator", label: "Creator" },
              { id: "cast", label: "Cast" },
              { id: "language", label: "Language" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              className={`filter-pill ${filter === f.id ? "active" : ""}`}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="galaxy-layout">
        {/* Interactive Orbital Canvas */}
        <div className="galaxy-stage" role="region" aria-label="Interactive movie similarity galaxy">
          {/* Decorative orbital rings & beams */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="galaxy-svg-beams"
            aria-hidden="true"
          >
            <circle
              cx="50"
              cy="50"
              r="27"
              fill="none"
              stroke="rgba(232, 201, 138, 0.14)"
              strokeDasharray="1.5 1.5"
              strokeWidth="0.3"
            />
            <circle
              cx="50"
              cy="50"
              r="41"
              fill="none"
              stroke="rgba(146, 112, 245, 0.16)"
              strokeDasharray="1.5 1.5"
              strokeWidth="0.3"
            />
            {positionedNodes.map((node) => {
              const isSelected = activeNode?.id === node.id;
              return (
                <line
                  key={node.id}
                  x1="50"
                  y1="50"
                  x2={node.xPct}
                  y2={node.yPct}
                  stroke={
                    isSelected
                      ? "rgba(232, 201, 138, 0.85)"
                      : "rgba(255, 255, 255, 0.14)"
                  }
                  strokeWidth={isSelected ? "0.65" : "0.3"}
                />
              );
            })}
          </svg>

          {/* Center Star Node */}
          <div className="galaxy-center-node" title={centerTitle}>
            <div className="galaxy-center-ring">
              <Image
                src={centerPoster}
                alt={centerTitle}
                fill
                sizes="76px"
                style={{ objectFit: "cover" }}
              />
            </div>
            <span className="galaxy-center-label">{centerTitle}</span>
            <span className="galaxy-center-badge">
              {centerType === "movie" ? "Film" : "Series"} · {centerRating.toFixed(1)}
            </span>
          </div>

          {/* Orbiting Planet Nodes */}
          {positionedNodes.map((node) => {
            const isSelected = activeNode?.id === node.id;
            return (
              <button
                key={node.id}
                type="button"
                className={`galaxy-planet-node ${isSelected ? "is-selected" : ""}`}
                style={{
                  left: `${node.xPct}%`,
                  top: `${node.yPct}%`,
                }}
                onMouseEnter={() => setActiveId(node.id)}
                onFocus={() => setActiveId(node.id)}
                onClick={() => setActiveId(node.id)}
                aria-label={`${node.title} (${node.score}% match)`}
              >
                <span className="galaxy-planet-avatar">
                  <Image
                    src={node.posterUrl}
                    alt={node.title}
                    fill
                    sizes="52px"
                    style={{ objectFit: "cover" }}
                  />
                  <span className="galaxy-match-chip">{node.score}%</span>
                </span>
                <span className="galaxy-planet-title">{node.title}</span>
              </button>
            );
          })}
        </div>

        {/* Selected Node Inspector Card */}
        {activeNode && (
          <div className="galaxy-inspector">
            <div className="galaxy-inspector-top">
              <div className="galaxy-inspector-poster">
                <Image
                  src={activeNode.posterUrl}
                  alt={activeNode.title}
                  fill
                  sizes="96px"
                  style={{ objectFit: "cover" }}
                />
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="galaxy-match-pill">
                  <Sparkles size={12} aria-hidden="true" />
                  <span>{activeNode.score}% Constellation Match</span>
                </div>
                <h3 className="galaxy-inspector-title">{activeNode.title}</h3>
                <div className="galaxy-inspector-meta">
                  <span>{activeNode.type === "movie" ? <Film size={12} /> : <Tv size={12} />}</span>
                  <span>{activeNode.year}</span>
                  <span className="movie-card-dot" />
                  <span>{activeNode.language}</span>
                  <span className="movie-card-dot" />
                  <span className="galaxy-inspector-rating">
                    <Star size={12} fill="currentColor" aria-hidden="true" />
                    {activeNode.rating.toFixed(1)}
                  </span>
                </div>
                <p className="galaxy-inspector-creator">
                  {activeNode.creatorOrDirector}
                </p>
              </div>
            </div>

            <div className="galaxy-reasons-block">
              <span className="galaxy-reasons-heading">Why it connects to {centerTitle}</span>
              <div className="galaxy-reasons-list">
                {activeNode.reasons.map((reason) => (
                  <span key={reason} className="galaxy-reason-chip">
                    {reason}
                  </span>
                ))}
              </div>
            </div>

            <div className="galaxy-inspector-actions">
              <Link
                href={`/${activeNode.type === "movie" ? "movies" : "series"}/${activeNode.id}`}
                className="btn btn-gold btn-sm"
              >
                <span>Open Title</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>

              {onSelectCenter && activeNode.id !== centerId ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onSelectCenter(activeNode)}
                >
                  <Compass size={14} aria-hidden="true" />
                  <span>Center Galaxy Here</span>
                </button>
              ) : (
                <Link
                  href={`/galaxy?id=${encodeURIComponent(activeNode.id)}`}
                  className="btn btn-ghost btn-sm"
                >
                  <Orbit size={14} aria-hidden="true" />
                  <span>Explore Galaxy</span>
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
