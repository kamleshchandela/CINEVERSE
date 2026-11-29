import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { AuthProvider } from "@/context/AuthContext";
import { RatingsProvider } from "@/context/RatingsContext";
import { getSearchItems } from "@/lib/catalog/data";
import { getCurrentUser } from "@/lib/auth/jwt";
import "./globals.css";
import "./styles/cineverse-soft.css";

const instrument = localFont({
  src: "./fonts/instrument-serif.woff2",
  weight: "400",
  variable: "--font-instrument",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

const inter = localFont({
  src: "./fonts/inter.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
  fallback: ["system-ui", "Segoe UI", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ),
  title: {
    default: "Cineverse — Cinema, Series & Community Discovery",
    template: "%s — Cineverse",
  },
  description:
    "Explore 500 curated films and series on Cineverse with live MongoDB community reviews, rating analytics charts, threaded discussions, and an interactive Cinema Similarity Galaxy.",
  applicationName: "Cineverse",
  keywords: [
    "cinema",
    "movies",
    "tv series",
    "film reviews",
    "movie ratings",
    "similar movies",
    "cineverse",
  ],
  authors: [{ name: "Cineverse Editorial" }],
  openGraph: {
    title: "Cineverse — Cinema, Series & Community Discovery",
    description:
      "Curated 500-title cinema catalog with live ratings, analytics charts, and interactive similarity galaxy.",
    type: "website",
    siteName: "Cineverse",
  },
  twitter: {
    card: "summary_large_image",
    title: "Cineverse — Cinema, Series & Community Discovery",
    description:
      "Explore 500 films & series with real reviews, charts, and similarity constellations.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0a0e",
  colorScheme: "dark",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const initialUser = await getCurrentUser().catch(() => null);
  const searchItems = getSearchItems();

  return (
    <html lang="en" className={`${instrument.variable} ${inter.variable}`}>
      <body className="site-body">
        <AuthProvider initialUser={initialUser}>
          <RatingsProvider>
            <Suspense fallback={<header className="navbar" />}>
              <Navbar items={searchItems} />
            </Suspense>
            <main className="site-main">{children}</main>
            <Footer />
          </RatingsProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
