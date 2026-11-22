import moviesData from "@/data/movies.json";
import seriesData from "@/data/series.json";
import type { Movie, SearchItem, Series } from "@/types";

const movies: Movie[] = moviesData as Movie[];
const series: Series[] = seriesData as Series[];

export function getAllMovies(): Movie[] {
  return movies;
}

export function getMovieById(id: string): Movie | undefined {
  return movies.find((m) => m._id === id);
}

export function getTopTenMovies(): Movie[] {
  return [...movies]
    .filter((m) => m.isTopTen)
    .sort((a, b) => a.topTenRank - b.topTenRank)
    .slice(0, 10);
}

export function getMoviesByGenre(genre: string): Movie[] {
  const needle = genre.toLowerCase();
  return movies.filter((m) => m.genre.some((g) => g.toLowerCase() === needle));
}

export function getAllSeries(): Series[] {
  return series;
}

export function getSeriesById(id: string): Series | undefined {
  return series.find((s) => s._id === id);
}

export function getTopTenSeries(): Series[] {
  return [...series]
    .filter((s) => s.isTopTen)
    .sort((a, b) => a.topTenRank - b.topTenRank)
    .slice(0, 10);
}

export function getSeriesByGenre(genre: string): Series[] {
  const needle = genre.toLowerCase();
  return series.filter((s) => s.genre.some((g) => g.toLowerCase() === needle));
}

export function getContentById(
  id: string
): { item: Movie | Series; type: "movie" | "series" } | undefined {
  const movie = getMovieById(id);
  if (movie) return { item: movie, type: "movie" };
  const show = getSeriesById(id);
  if (show) return { item: show, type: "series" };
  return undefined;
}

export function getAllGenres(): string[] {
  const movieGenres = movies.flatMap((m) => m.genre);
  const seriesGenres = series.flatMap((s) => s.genre);
  return [...new Set([...movieGenres, ...seriesGenres])].sort();
}

export function getGenreCount(genre: string): number {
  return getMoviesByGenre(genre).length + getSeriesByGenre(genre).length;
}

export function getGenrePoster(genre: string): string {
  const match =
    getMoviesByGenre(genre)[0] ?? getSeriesByGenre(genre)[0] ?? undefined;
  return match?.posterUrl ?? "";
}

export function getSearchItems(): SearchItem[] {
  return [
    ...movies.map((m) => ({
      id: m._id,
      title: m.title,
      type: "movie" as const,
      year: m.year,
      genre: m.genre,
      rating: m.rating,
      posterUrl: m.posterUrl,
    })),
    ...series.map((s) => ({
      id: s._id,
      title: s.title,
      type: "series" as const,
      year: s.year,
      genre: s.genre,
      rating: s.rating,
      posterUrl: s.posterUrl,
    })),
  ].sort((a, b) => a.title.localeCompare(b.title));
}
