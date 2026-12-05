import type { MetadataRoute } from "next";
import { getAllGenres, getAllMovies, getAllSeries } from "@/lib/catalog/data";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/movies`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/series`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/genres`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/top-rated`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/galaxy`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
  ];

  const movieRoutes: MetadataRoute.Sitemap = getAllMovies().map((m) => ({
    url: `${baseUrl}/movies/${m._id}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const seriesRoutes: MetadataRoute.Sitemap = getAllSeries().map((s) => ({
    url: `${baseUrl}/series/${s._id}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const genreRoutes: MetadataRoute.Sitemap = getAllGenres().map((g) => ({
    url: `${baseUrl}/genres/${encodeURIComponent(g)}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...movieRoutes, ...seriesRoutes, ...genreRoutes];
}
