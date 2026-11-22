import { getAllMovies, getAllSeries, getContentById } from "./data";
import type { Movie, Series, SimilarTitleMatch } from "@/types";

function getCreatorOrDirector(item: Movie | Series): string {
  return "director" in item ? item.director : item.creator;
}

export function getSimilarTitles(
  sourceId: string,
  limit = 10
): SimilarTitleMatch[] {
  const found = getContentById(sourceId);
  if (!found) return [];

  const { item: source } = found;
  const sourceCreator = getCreatorOrDirector(source).toLowerCase();
  const sourceGenres = new Set(source.genre.map((g) => g.toLowerCase()));
  const sourceCast = new Set(source.cast.map((c) => c.name.toLowerCase()));

  const candidates: Array<{ item: Movie | Series; type: "movie" | "series" }> = [
    ...getAllMovies().map((item) => ({ item, type: "movie" as const })),
    ...getAllSeries().map((item) => ({ item, type: "series" as const })),
  ];

  const scored: SimilarTitleMatch[] = [];

  for (const candidate of candidates) {
    if (candidate.item._id === sourceId) continue;

    const target = candidate.item;
    const targetCreator = getCreatorOrDirector(target);
    let score = 0;
    const reasons: string[] = [];

    // 1. Same director / creator
    if (
      sourceCreator &&
      targetCreator.toLowerCase() === sourceCreator
    ) {
      score += 38;
      reasons.push(`Same Creator: ${targetCreator}`);
    }

    // 2. Shared cast members
    const sharedActors = target.cast
      .filter((c) => sourceCast.has(c.name.toLowerCase()))
      .map((c) => c.name);
    if (sharedActors.length > 0) {
      score += Math.min(32, sharedActors.length * 22);
      reasons.push(`Shared Cast: ${sharedActors.slice(0, 2).join(", ")}`);
    }

    // 3. Shared genres
    const sharedGenres = target.genre.filter((g) =>
      sourceGenres.has(g.toLowerCase())
    );
    if (sharedGenres.length > 0) {
      score += sharedGenres.length * 16;
      reasons.push(`Genres: ${sharedGenres.join(", ")}`);
    }

    // 4. Same language
    if (
      target.language &&
      source.language &&
      target.language.toLowerCase() === source.language.toLowerCase()
    ) {
      score += 10;
      if (target.language !== "English") {
        reasons.push(`${target.language} Cinema`);
      }
    }

    // 5. Era proximity
    const yearGap = Math.abs(target.year - source.year);
    if (yearGap <= 4) {
      score += 8;
    } else if (yearGap <= 10) {
      score += 4;
    }

    // 6. Same medium bonus
    if (candidate.type === found.type) {
      score += 5;
    }

    if (score >= 22 && reasons.length > 0) {
      const normalized = Math.min(99, Math.max(58, Math.round(52 + score * 0.62)));
      scored.push({
        id: target._id,
        type: candidate.type,
        title: target.title,
        year: target.year,
        rating: target.rating,
        posterUrl: target.posterUrl,
        backdropUrl: target.backdropUrl,
        genre: target.genre,
        creatorOrDirector: targetCreator,
        language: target.language,
        score: normalized,
        reasons: reasons.slice(0, 3),
      });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || b.rating - a.rating)
    .slice(0, limit);
}
