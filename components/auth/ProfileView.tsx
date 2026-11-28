"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Calendar,
  Film,
  LogOut,
  Mail,
  MessageSquare,
  Star,
  Tv,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useRatingsContext } from "@/context/RatingsContext";
import type { Movie, Review, Series } from "@/types";

interface ProfileViewProps {
  allMovies: Movie[];
  allSeries: Series[];
}

export default function ProfileView({ allMovies, allSeries }: ProfileViewProps) {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const ratingsCtx = useRatingsContext();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/auth/login?next=/profile");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    fetch(`/api/reviews?userId=${encodeURIComponent(user._id)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : { reviews: [] }))
      .then((data) => {
        if (!cancelled) {
          setReviews(Array.isArray(data.reviews) ? data.reviews : []);
          setLoadedUserId(user._id);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setReviews([]);
          setLoadedUserId(user._id);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const fetchingReviews = Boolean(user && loadedUserId !== user._id);

  if (loading || !user) {
    return (
      <div className="container" style={{ paddingBlock: 120 }}>
        <div className="empty-state">
          <p className="empty-text">Loading your profile...</p>
        </div>
      </div>
    );
  }

  const watchlistItems = [...allMovies, ...allSeries].filter((item) =>
    ratingsCtx?.watchlistIds.has(item._id)
  );

  const lookupTitle = (contentId: string) => {
    const m = allMovies.find((item) => item._id === contentId);
    if (m) return { title: m.title, href: `/movies/${m._id}` };
    const s = allSeries.find((item) => item._id === contentId);
    if (s) return { title: s.title, href: `/series/${s._id}` };
    return { title: contentId, href: "/movies" };
  };

  return (
    <div className="container profile-page">
      <div className="profile-hero-card">
        <div className="profile-avatar-wrap">
          <Image
            src={user.avatarUrl}
            alt={user.name}
            fill
            sizes="104px"
            style={{ objectFit: "cover" }}
          />
        </div>

        <div className="profile-info">
          <div className="profile-role-pill">
            <UserCheck size={14} aria-hidden="true" />
            <span>Verified Cineverse Member</span>
          </div>
          <h1 className="profile-name">{user.name}</h1>
          <div className="profile-meta-row">
            <span>
              <Mail size={14} aria-hidden="true" />
              {user.email}
            </span>
            <span>
              <Calendar size={14} aria-hidden="true" />
              Joined {new Date(user.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
            </span>
          </div>
        </div>

        <div className="profile-stats-row">
          <div className="profile-stat-pill">
            <MessageSquare size={16} aria-hidden="true" />
            <div>
              <strong>{reviews.length}</strong>
              <span>Reviews</span>
            </div>
          </div>
          <div className="profile-stat-pill">
            <Bookmark size={16} aria-hidden="true" />
            <div>
              <strong>{watchlistItems.length}</strong>
              <span>Saved</span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={async () => {
              await logout();
              router.push("/");
              router.refresh();
            }}
          >
            <LogOut size={15} aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Saved Watchlist */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2 className="section-title">Your Watchlist</h2>
            <p className="section-sub">
              Titles saved to your personal MongoDB watchlist.
            </p>
          </div>
        </div>

        {watchlistItems.length === 0 ? (
          <div className="empty-state">
            <Bookmark size={28} style={{ color: "var(--text-dim)", marginBottom: 10 }} />
            <div className="empty-title">Your watchlist is empty</div>
            <p className="empty-text">
              Explore films and series and tap Save to build your queue.
            </p>
            <Link href="/movies" className="btn btn-gold btn-sm" style={{ marginTop: 16 }}>
              Browse Films
            </Link>
          </div>
        ) : (
          <div className="cards-grid">
            {watchlistItems.map((item) => {
              const isSeries = "seasons" in item;
              return (
                <Link
                  key={item._id}
                  href={`/${isSeries ? "series" : "movies"}/${item._id}`}
                  className="movie-card"
                >
                  <div className="movie-card-poster">
                    <Image
                      src={item.posterUrl}
                      alt={item.title}
                      fill
                      sizes="200px"
                      style={{ objectFit: "cover" }}
                    />
                  </div>
                  <div className="movie-card-body">
                    <h3 className="movie-card-title">{item.title}</h3>
                    <p className="movie-card-meta">
                      {isSeries ? <Tv size={12} /> : <Film size={12} />}
                      <span>{item.year}</span>
                      <span className="movie-card-dot" />
                      <span>{item.genre[0]}</span>
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Reviews History */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2 className="section-title">Your Reviews</h2>
            <p className="section-sub">
              Ratings and commentary you have published across Cineverse.
            </p>
          </div>
        </div>

        {fetchingReviews ? (
          <div className="empty-state">
            <p className="empty-text">Loading your reviews...</p>
          </div>
        ) : reviews.length === 0 ? (
          <div className="empty-state">
            <MessageSquare size={28} style={{ color: "var(--text-dim)", marginBottom: 10 }} />
            <div className="empty-title">No reviews published yet</div>
            <p className="empty-text">
              Open any film or series and share your perspective with the community.
            </p>
          </div>
        ) : (
          <div className="reviews">
            {reviews.map((review) => {
              const target = lookupTitle(review.contentId);
              return (
                <article key={review._id} className="review-card">
                  <div className="review-head">
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Link href={target.href} className="profile-review-target">
                        {target.title}
                      </Link>
                      <div className="review-date">
                        {new Date(review.date).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </div>
                    </div>
                    <div className="review-score-badge">
                      <Star size={13} fill="currentColor" aria-hidden="true" />
                      <span>{review.rating.toFixed(1)} / 10</span>
                    </div>
                  </div>
                  <h3 className="review-title">{review.title}</h3>
                  <p className="review-body">{review.body}</p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
