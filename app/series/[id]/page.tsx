import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SeriesDetailHero from "@/components/series/SeriesDetailHero";
import CastGrid from "@/components/movie/CastGrid";
import DetailSidebar from "@/components/movie/DetailSidebar";
import SimilarityGalaxy from "@/components/movie/SimilarityGalaxy";
import ReviewsSection from "@/components/movie/ReviewsSection";
import { getSeriesById } from "@/lib/catalog/data";
import { getSimilarTitles } from "@/lib/catalog/similarity";
import { fetchReviewsFromDb } from "@/lib/db/reviews";

export const dynamic = "force-dynamic";

type SeriesPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: SeriesPageProps): Promise<Metadata> {
  const { id } = await params;
  const series = getSeriesById(id);

  if (!series) {
    return { title: "Series not found" };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  return {
    title: `${series.title} (${series.year})`,
    description: series.description,
    keywords: [series.title, series.creator, ...series.genre, "tv series", "cineverse"],
    alternates: {
      canonical: `${siteUrl}/series/${series._id}`,
    },
    openGraph: {
      title: `${series.title} (${series.year}) — Cineverse`,
      description: series.description,
      type: "video.tv_show",
      images: [
        {
          url: new URL(series.backdropUrl, siteUrl).toString(),
          alt: `${series.title} backdrop`,
        },
      ],
    },
  };
}

export default async function SeriesDetailPage({ params }: SeriesPageProps) {
  const { id } = await params;
  const series = getSeriesById(id);

  if (!series) {
    notFound();
  }

  const [reviews, similar] = await Promise.all([
    fetchReviewsFromDb(series._id, "series"),
    Promise.resolve(getSimilarTitles(series._id, 10)),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TVSeries",
    name: series.title,
    startDate: String(series.year),
    numberOfSeasons: series.seasons,
    numberOfEpisodes: series.episodes,
    genre: series.genre,
    description: series.description,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: series.rating,
      bestRating: 10,
      worstRating: 1,
      ratingCount: Math.max(1, reviews.length),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <SeriesDetailHero series={series} />

      <div className="container detail-body">
        <div className="detail-layout">
          <div>
            <section className="detail-section">
              <h2 className="detail-heading">Synopsis</h2>
              <p className="detail-text">{series.longDescription}</p>
            </section>

            <section className="detail-section">
              <h2 className="detail-heading">Cast</h2>
              <CastGrid cast={series.cast} />
            </section>

            <SimilarityGalaxy
              centerTitle={series.title}
              centerId={series._id}
              centerType="series"
              centerPoster={series.posterUrl}
              centerRating={series.rating}
              matches={similar}
            />

            <ReviewsSection
              contentId={series._id}
              contentTitle={series.title}
              contentType="series"
              initialReviews={reviews}
              initialRating={series.rating}
              initialReviewCount={reviews.length}
            />
          </div>

          <DetailSidebar item={series} type="series" />
        </div>
      </div>
    </>
  );
}
