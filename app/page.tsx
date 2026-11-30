import Link from "next/link";
import { ArrowRight, Orbit } from "lucide-react";
import HeroCarousel from "@/components/home/HeroCarousel";
import HorizontalScroll from "@/components/home/HorizontalScroll";
import TopTenList from "@/components/home/TopTenList";
import FeaturedEditorial from "@/components/home/FeaturedEditorial";
import GenreGrid, { type GenreSummary } from "@/components/home/GenreGrid";
import MovieCard from "@/components/movie/MovieCard";
import SeriesCard from "@/components/series/SeriesCard";
import {
  getAllGenres,
  getAllMovies,
  getAllSeries,
  getGenreCount,
  getGenrePoster,
  getMovieById,
  getTopTenMovies,
  getTopTenSeries,
} from "@/lib/catalog/data";

export default function HomePage() {
  const allMovies = getAllMovies();
  const allSeries = getAllSeries();

  const heroMovies = allMovies.slice(0, 5);
  const trending = [...allMovies]
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 18);
  const worldCinema = allMovies
    .filter((m) => m.language !== "English")
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 18);
  const acclaimedSeries = [...allSeries]
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 18);

  const topMovies = getTopTenMovies();
  const topSeries = getTopTenSeries();
  const featured = getMovieById("movie_001") ?? topMovies[0];

  const genres: GenreSummary[] = getAllGenres()
    .map((name) => ({
      name,
      count: getGenreCount(name),
      posterUrl: getGenrePoster(name),
    }))
    .filter((genre) => genre.count > 0)
    .sort((a, b) => b.count - a.count);

  return (
    <>
      <HeroCarousel items={heroMovies} />

      <HorizontalScroll
        title="Trending Now"
        subtitle={`Selected from ${allMovies.length} acclaimed films in our collection.`}
        href="/movies"
        linkLabel={`All ${allMovies.length} films`}
      >
        {trending.map((movie) => (
          <MovieCard key={movie._id} movie={movie} />
        ))}
      </HorizontalScroll>

      <TopTenList
        title="Top Ten Films"
        subtitle="Scroll the canon ranked by editorial score and live MongoDB community ratings."
        href="/top-rated?type=movie"
        items={topMovies}
        type="movie"
      />

      <TopTenList
        title="Top Ten Series"
        subtitle="The finest episodic storytelling, from limited miniseries to long-form drama."
        href="/top-rated?type=series"
        items={topSeries}
        type="series"
      />

      <HorizontalScroll
        title="World & Indian Cinema"
        subtitle="Essential films across Hindi, Tamil, Malayalam, Korean, Japanese, French, and more."
        href="/movies"
        linkLabel="Explore catalog"
      >
        {worldCinema.map((movie) => (
          <MovieCard key={movie._id} movie={movie} />
        ))}
      </HorizontalScroll>

      <HorizontalScroll
        title="Acclaimed Series"
        subtitle={`Discover ${allSeries.length} binge-worthy series across every genre.`}
        href="/series"
        linkLabel={`All ${allSeries.length} series`}
      >
        {acclaimedSeries.map((show) => (
          <SeriesCard key={show._id} series={show} />
        ))}
      </HorizontalScroll>

      <FeaturedEditorial movie={featured} />

      {/* Cinema Similarity Galaxy Callout */}
      <section className="section">
        <div className="container">
          <div className="galaxy-banner">
            <div className="galaxy-banner-copy">
              <div className="galaxy-banner-kicker">
                <Orbit size={15} aria-hidden="true" />
                <span>Cinema Constellation</span>
              </div>
              <h2 className="galaxy-banner-title">
                Discover Connected Films in the Similarity Galaxy
              </h2>
              <p className="galaxy-banner-text">
                Select any film or series out of {allMovies.length + allSeries.length} titles to visualize hidden links by director, cast, genre, and language.
              </p>
            </div>
            <Link href="/galaxy" className="btn btn-gold">
              <Orbit size={16} aria-hidden="true" />
              <span>Open Similarity Galaxy</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <h2 className="section-title">Browse by Genre</h2>
              <p className="section-sub">
                Find your next watch by mood, movement, or mode.
              </p>
            </div>
            <Link href="/genres" className="section-link">
              All genres
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <GenreGrid items={genres} limit={8} />
        </div>
      </section>
    </>
  );
}
