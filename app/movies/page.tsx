import { Suspense } from "react";
import type { Metadata } from "next";
import PageHero from "@/components/layout/PageHero";
import FilterableGrid from "@/components/movie/FilterableGrid";
import { getAllMovies } from "@/lib/catalog/data";
import type { Movie } from "@/types";

export const metadata: Metadata = {
  title: "Films",
  description:
    "Explore 350 films in the Cineverse collection, filterable by genre and language and sortable by live community rating, year, or title.",
};

type MoviesSearchParams = Promise<{ q?: string | string[] }>;

export default function MoviesPage({
  searchParams,
}: {
  searchParams: MoviesSearchParams;
}) {
  const movies = getAllMovies();

  return (
    <>
      <PageHero
        kicker="The collection"
        title="Films"
        subtitle={`${movies.length} acclaimed films across world cinema. Filter by genre or language, sort by live rating, and find the frame that stays with you.`}
        image={movies[0]?.backdropUrl}
      />

      <div className="container" style={{ paddingTop: 24 }}>
        <Suspense
          fallback={
            <div className="empty-state">
              <p className="empty-text">Loading the collection...</p>
            </div>
          }
        >
          <MoviesResults searchParams={searchParams} movies={movies} />
        </Suspense>
      </div>
    </>
  );
}

async function MoviesResults({
  searchParams,
  movies,
}: {
  searchParams: MoviesSearchParams;
  movies: Movie[];
}) {
  const { q } = await searchParams;
  const initialQuery = typeof q === "string" ? q : "";

  return (
    <FilterableGrid
      key={initialQuery}
      movies={movies}
      initialQuery={initialQuery}
    />
  );
}
