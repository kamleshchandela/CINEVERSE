import type { Metadata } from "next";
import { notFound } from "next/navigation";
import MovieDetailHero from "@/components/movie/MovieDetailHero";
import CastGrid from "@/components/movie/CastGrid";
import DetailSidebar from "@/components/movie/DetailSidebar";
import SimilarityGalaxy from "@/components/movie/SimilarityGalaxy";
import ReviewsSection from "@/components/movie/ReviewsSection";
import { getMovieById } from "@/lib/catalog/data";
import { getSimilarTitles } from "@/lib/catalog/similarity";
import { fetchReviewsFromDb } from "@/lib/db/reviews";

export const dynamic = "force-dynamic";

type MoviePageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: MoviePageProps): Promise<Metadata> {
  const { id } = await params;
  const movie = getMovieById(id);

  if (!movie) {
    return { title: "Film not found" };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  return {
    title: `${movie.title} (${movie.year})`,
    description: movie.description,
    keywords: [movie.title, movie.director, ...movie.genre, "movie review", "cineverse"],
    alternates: {
      canonical: `${siteUrl}/movies/${movie._id}`,
    },
    openGraph: {
      title: `${movie.title} (${movie.year}) — Cineverse`,
      description: movie.description,
      type: "video.movie",
      images: [
        {
          url: new URL(movie.backdropUrl, siteUrl).toString(),
          alt: `${movie.title} backdrop`,
        },
      ],
    },
  };
}

export default async function MovieDetailPage({ params }: MoviePageProps) {
  const { id } = await params;
  const movie = getMovieById(id);

  if (!movie) {
    notFound();
  }

  const [reviews, similar] = await Promise.all([
    fetchReviewsFromDb(movie._id, "movie"),
    Promise.resolve(getSimilarTitles(movie._id, 10)),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Movie",
    name: movie.title,
    datePublished: String(movie.year),
    director: {
      "@type": "Person",
      name: movie.director,
    },
    genre: movie.genre,
    description: movie.description,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: movie.rating,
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

      <MovieDetailHero movie={movie} />

      <div className="container detail-body">
        <div className="detail-layout">
          <div>
            <section className="detail-section">
              <h2 className="detail-heading">Synopsis</h2>
              <p className="detail-text">{movie.longDescription}</p>
            </section>

            <section className="detail-section">
              <h2 className="detail-heading">Cast</h2>
              <CastGrid cast={movie.cast} />
            </section>

            <SimilarityGalaxy
              centerTitle={movie.title}
              centerId={movie._id}
              centerType="movie"
              centerPoster={movie.posterUrl}
              centerRating={movie.rating}
              matches={similar}
            />

            <ReviewsSection
              contentId={movie._id}
              contentTitle={movie.title}
              contentType="movie"
              initialReviews={reviews}
              initialRating={movie.rating}
              initialReviewCount={reviews.length}
            />
          </div>

          <DetailSidebar item={movie} type="movie" />
        </div>
      </div>
    </>
  );
}
