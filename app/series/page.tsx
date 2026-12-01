import type { Metadata } from "next";
import PageHero from "@/components/layout/PageHero";
import FilterableSeriesGrid from "@/components/series/FilterableSeriesGrid";
import { getAllSeries } from "@/lib/catalog/data";

export const metadata: Metadata = {
  title: "Series",
  description:
    "Explore 150 acclaimed series in the Cineverse collection, filterable by genre, language, and status.",
};

export default function SeriesPage() {
  const series = getAllSeries();

  return (
    <>
      <PageHero
        kicker="The small screen"
        title="Series"
        subtitle={`${series.length} landmark series with the ambition of cinema. Filter by genre, language, and status to find your next watch.`}
        image={series[0]?.backdropUrl}
      />

      <div className="container" style={{ paddingTop: 24 }}>
        <FilterableSeriesGrid series={series} />
      </div>
    </>
  );
}
