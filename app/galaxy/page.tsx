import type { Metadata } from "next";
import PageHero from "@/components/layout/PageHero";
import GalaxyExplorer from "@/components/movie/GalaxyExplorer";
import { getAllMovies, getContentById, getSearchItems } from "@/lib/catalog/data";
import { getSimilarTitles } from "@/lib/catalog/similarity";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cinema Similarity Galaxy",
  description:
    "Explore connected movies and series across 500 titles in an interactive Cinema Similarity Galaxy.",
};

export default async function GalaxyPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  const searchItems = getSearchItems();
  const fallbackId = getAllMovies()[0]?._id ?? "movie_001";
  const resolved = (id && getContentById(id) ? id : fallbackId);
  const matches = getSimilarTitles(resolved, 10);

  return (
    <>
      <PageHero
        kicker="Visual Discovery"
        title="Cinema Galaxy"
        subtitle="Navigate constellations of connected cinema. Pick any film or series to reveal its closest matches by creator, cast, genre, and language."
        image={getContentById(resolved)?.item.backdropUrl}
      />

      <div className="container" style={{ paddingTop: 12, paddingBottom: 40 }}>
        <GalaxyExplorer
          key={resolved}
          items={searchItems}
          initialId={resolved}
          initialMatches={matches}
        />
      </div>
    </>
  );
}
