"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Orbit, Search, Sparkles } from "lucide-react";
import SimilarityGalaxy from "@/components/movie/SimilarityGalaxy";
import type { SearchItem, SimilarTitleMatch } from "@/types";

interface GalaxyExplorerProps {
  items: SearchItem[];
  initialId: string;
  initialMatches: SimilarTitleMatch[];
}

export default function GalaxyExplorer({
  items,
  initialId,
  initialMatches,
}: GalaxyExplorerProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(initialId);

  const selected = useMemo(
    () => items.find((i) => i.id === selectedId) ?? items[0],
    [items, selectedId]
  );

  const quickResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 12);
    return items
      .filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.genre.some((g) => g.toLowerCase().includes(q))
      )
      .slice(0, 12);
  }, [items, query]);

  const handleSelect = (id: string) => {
    setSelectedId(id);
    router.push(`/galaxy?id=${encodeURIComponent(id)}`);
  };

  if (!selected) return null;

  return (
    <div className="galaxy-explorer">
      {/* Search & Selector Bar */}
      <div className="galaxy-selector-card">
        <div className="galaxy-selector-top">
          <div className="galaxy-selector-heading">
            <Orbit size={18} className="analytics-icon" aria-hidden="true" />
            <div>
              <h2>Choose a Title to Map Its Constellation</h2>
              <p>
                Search across {items.length} films and series to trace director, cast, genre, and language links.
              </p>
            </div>
          </div>

          <label className="search-box galaxy-search-input">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search any movie or series..."
              aria-label="Search galaxy titles"
            />
          </label>
        </div>

        <div className="galaxy-quick-picks">
          {quickResults.map((item) => {
            const active = item.id === selected.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`galaxy-pick-pill ${active ? "active" : ""}`}
                onClick={() => handleSelect(item.id)}
              >
                <span className="galaxy-pick-thumb">
                  <Image
                    src={item.posterUrl}
                    alt=""
                    fill
                    sizes="28px"
                    style={{ objectFit: "cover" }}
                  />
                </span>
                <span className="galaxy-pick-title">{item.title}</span>
                <span className="galaxy-pick-year">{item.year}</span>
              </button>
            );
          })}
        </div>
      </div>

      {initialMatches.length > 0 ? (
        <SimilarityGalaxy
          centerTitle={selected.title}
          centerId={selected.id}
          centerType={selected.type}
          centerPoster={selected.posterUrl}
          centerRating={selected.rating}
          matches={initialMatches}
          onSelectCenter={(match) => handleSelect(match.id)}
        />
      ) : (
        <div className="empty-state">
          <Sparkles size={28} style={{ color: "var(--gold)", marginBottom: 10 }} />
          <div className="empty-title">No constellation links found</div>
          <p className="empty-text">Try selecting another film or series above.</p>
        </div>
      )}
    </div>
  );
}
