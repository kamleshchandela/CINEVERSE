import type { Metadata } from "next";
import ProfileView from "@/components/auth/ProfileView";
import { getAllMovies, getAllSeries } from "@/lib/catalog/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Profile",
  description: "Manage your Cineverse profile, saved watchlist, and published reviews.",
};

export default function ProfilePage() {
  const allMovies = getAllMovies();
  const allSeries = getAllSeries();
  return <ProfileView allMovies={allMovies} allSeries={allSeries} />;
}
