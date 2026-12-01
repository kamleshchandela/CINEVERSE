"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import MovieCard from "@/components/movie/MovieCard";
import { useRatingsContext } from "@/context/RatingsContext";
import type { Movie } from "@/types";

type SortKey = "rating" | "year" | "title";

const sortLabels: Record<SortKey, string> = {
  rating: "Highest rated",
  year: "Newest first",
  title: "Title A–Z",
};

const PAGE_SIZE = 30;

export default function FilterableGrid({
  movies,
  initialQuery = "",
}: {
  movies: Movie[];
  initialQuery?: string;
}) {
  const context = useRatingsContext();
  const [genre, setGenre] = useState("All");
  const [language, setLanguage] = useState("All");
  const [sort, setSort] = useState<SortKey>("rating");
  const [query, setQuery] = useState(initialQuery);
  const [page, setPage] = useState(1);

  const genres = useMemo(
    () =>
      ["All", ...new Set(movies.flatMap((movie) => movie.genre))].sort((a, b) =>
        a === "All" ? -1 : b === "All" ? 1 : a.localeCompare(b)
      ),
    [movies]
  );

  const languages = useMemo(
    () =>
      ["All", ...new Set(movies.map((m) => m.language).filter(Boolean))].sort(
        (a, b) => (a === "All" ? -1 : b === "All" ? 1 : a.localeCompare(b))
      ),
    [movies]
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = movies.filter((movie) => {
      const matchesGenre = genre === "All" || movie.genre.includes(genre);
      const matchesLang = language === "All" || movie.language === language;
      const matchesQuery =
        !needle ||
        movie.title.toLowerCase().includes(needle) ||
        movie.director.toLowerCase().includes(needle) ||
        movie.language.toLowerCase().includes(needle) ||
        movie.genre.some((item) => item.toLowerCase().includes(needle));
      return matchesGenre && matchesLang && matchesQuery;
    });

    return [...list].sort((a, b) => {
      if (sort === "year") return b.year - a.year;
      if (sort === "title") return a.title.localeCompare(b.title);
      const ratingA =
        context?.getStats(a._id, a.rating, a.reviewCount).rating ?? a.rating;
      const ratingB =
        context?.getStats(b._id, b.rating, b.reviewCount).rating ?? b.rating;
      return ratingB - ratingA;
    });
  }, [movies, genre, language, sort, query, context]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  const reset = () => {
    setGenre("All");
    setLanguage("All");
    setQuery("");
    setSort("rating");
    setPage(1);
  };

  return (
    <div>
      <div className="filter-bar">
        <div className="filter-chips">
          {genres.map((item) => (
            <button
              key={item}
              type="button"
              className={`chip ${genre === item ? "active" : ""}`}
              aria-pressed={genre === item}
              onClick={() => {
                setGenre(item);
                setPage(1);
              }}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="filter-controls">
          <label className="search-box">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Search films, directors..."
              aria-label="Search films"
            />
          </label>
          <select
            className="select"
            value={language}
            onChange={(event) => {
              setLanguage(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by language"
          >
            {languages.map((lang) => (
              <option key={lang} value={lang}>
                {lang === "All" ? "All languages" : lang}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
            aria-label="Sort films"
          >
            <option value="rating">Highest rated</option>
            <option value="year">Newest first</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
      </div>

      <div className="results-meta">
        <span>
          Showing {paginated.length} of {filtered.length}{" "}
          {filtered.length === 1 ? "film" : "films"}
        </span>
        <span>
          Page {safePage} of {totalPages} · Sorted by {sortLabels[sort].toLowerCase()}
        </span>
      </div>

      {paginated.length > 0 ? (
        <>
          <div className="cards-grid">
            {paginated.map((movie) => (
              <MovieCard key={movie._id} movie={movie} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="pagination-bar">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={safePage <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 260, behavior: "smooth" });
                }}
              >
                <ChevronLeft size={15} aria-hidden="true" />
                Previous
              </button>
              <span className="pagination-info">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={safePage >= totalPages}
                onClick={() => {
                  setPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 260, behavior: "smooth" });
                }}
              >
                Next
                <ChevronRight size={15} aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="empty-state">
          <div className="empty-title">Nothing in this frame</div>
          <p className="empty-text">
            No films match those filters. Try a different genre, language, or title.
          </p>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ marginTop: 18 }}
            onClick={reset}
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
