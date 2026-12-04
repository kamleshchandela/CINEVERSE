import { Suspense } from "react";
import type { Metadata } from "next";
import PageHero from "@/components/layout/PageHero";
import TopRatedView from "@/components/top-rated/TopRatedView";
import { getTopTenMovies, getTopTenSeries } from "@/lib/data";

export const metadata: Metadata = {
  title: "Top Rated | Cineverse Canon",
  description:
    "Ten films. Ten series. Ranked by editorial score and reader response.",
};

export default function TopRatedPage() {
  const topMovies = getTopTenMovies();
  const topSeries = getTopTenSeries();

  return (
    <>
      <PageHero
        kicker="The canon"
        title="Top Rated"
        subtitle="Ten films. Ten series. Ranked by our editorial score and the weight of reader response."
        image={topMovies[0]?.backdropUrl}
      />

      <div className="container" style={{ paddingTop: 16, paddingBottom: 60 }}>
        <Suspense
          fallback={
            <div className="empty-state">
              <p className="empty-text">Loading the ranking…</p>
            </div>
          }
        >
          <TopRatedView movies={topMovies} series={topSeries} />
        </Suspense>
      </div>
    </>
  );
}
