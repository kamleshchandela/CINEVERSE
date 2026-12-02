"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  CornerDownRight,
  Filter,
  LogIn,
  MessageCircle,
  MessageSquare,
  PenLine,
  Send,
  Sparkles,
  Star,
  ThumbsUp,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import StarRating from "@/components/ui/StarRating";
import ReviewAnalyticsChart from "@/components/movie/ReviewAnalyticsChart";
import { useAuth } from "@/context/AuthContext";
import { useRatingsContext } from "@/context/RatingsContext";
import type { Review, ReviewReply } from "@/types";

interface ReviewsSectionProps {
  contentId: string;
  contentTitle: string;
  contentType: "movie" | "series";
  initialReviews: Review[];
  initialRating: number;
  initialReviewCount: number;
}

const RATING_SENTIMENTS: Record<number, { label: string; desc: string }> = {
  10: { label: "Masterpiece", desc: "Perfection in storytelling and craft" },
  9: { label: "Extraordinary", desc: "A cinematic triumph, must watch" },
  8: { label: "Great", desc: "Highly compelling and recommended" },
  7: { label: "Good", desc: "Well-crafted and very enjoyable" },
  6: { label: "Decent", desc: "Entertaining with noticeable flaws" },
  5: { label: "Average", desc: "Passable, mixed feelings overall" },
  4: { label: "Below Average", desc: "Fell short of expectations" },
  3: { label: "Poor", desc: "Weak execution and script" },
  2: { label: "Very Poor", desc: "Struggled to finish" },
  1: { label: "Unwatchable", desc: "Complete misfire" },
};

function formatDate(value: string) {
  try {
    const d = new Date(value);
    if (isNaN(d.getTime())) return "Recently";
    return d.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "Recently";
  }
}

export default function ReviewsSection({
  contentId,
  contentTitle,
  contentType,
  initialReviews,
  initialRating,
  initialReviewCount,
}: ReviewsSectionProps) {
  const { user } = useAuth();
  const ratingsCtx = useRatingsContext();

  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [formOpen, setFormOpen] = useState(false);
  const [userRating, setUserRating] = useState<number>(9);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewBody, setReviewBody] = useState("");
  const [formError, setFormError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reply state per reviewId
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [replyError, setReplyError] = useState("");

  // Sorting & Filter state
  const [sortBy, setSortBy] = useState<"newest" | "highest" | "helpful">("newest");
  const [minRatingFilter, setMinRatingFilter] = useState<number>(0);

  // Always sync live reviews from MongoDB on mount/contentId change
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/reviews?contentId=${encodeURIComponent(contentId)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && Array.isArray(data.reviews)) {
          setReviews(data.reviews);
          if (data.stats) {
            ratingsCtx?.setItemStats(contentId, data.stats);
          }
        }
      })
      .catch(() => {
        // fallback to SSR initialReviews
      });
    return () => {
      cancelled = true;
    };
  }, [contentId, ratingsCtx]);

  const { avgRating, totalCount, ratingSum } = useMemo(() => {
    if (reviews.length === 0) {
      return {
        avgRating: initialRating,
        totalCount: initialReviewCount,
        ratingSum: 0,
      };
    }
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return {
      avgRating: Number((sum / reviews.length).toFixed(1)),
      totalCount: reviews.length,
      ratingSum: sum,
    };
  }, [reviews, initialRating, initialReviewCount]);

  const displayedReviews = useMemo(() => {
    let list = [...reviews];
    if (minRatingFilter > 0) {
      list = list.filter((r) => r.rating >= minRatingFilter);
    }
    if (sortBy === "highest") {
      list.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === "helpful") {
      list.sort((a, b) => b.likes - a.likes);
    } else {
      list.sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
    }
    return list;
  }, [reviews, minRatingFilter, sortBy]);

  const detailPath = `/${contentType === "movie" ? "movies" : "series"}/${contentId}`;

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!user) {
      setFormError("Please sign in to post a review.");
      return;
    }
    if (!reviewBody.trim() || reviewBody.trim().length < 3) {
      setFormError("Please write at least 3 characters for your review.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contentId,
          contentType,
          rating: userRating,
          title:
            reviewTitle.trim() ||
            `${RATING_SENTIMENTS[userRating]?.label ?? "Review"} of ${contentTitle}`,
          body: reviewBody.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Could not publish review.");
        setIsSubmitting(false);
        return;
      }

      setReviews((prev) => [data.review, ...prev]);
      if (data.stats) {
        ratingsCtx?.setItemStats(contentId, data.stats);
      }
      setReviewBody("");
      setReviewTitle("");
      setFormOpen(false);
      setSuccessMsg(
        "Your review and rating have been saved to MongoDB and updated across Cineverse."
      );
      setTimeout(() => setSuccessMsg(""), 6000);
    } catch {
      setFormError("Network error while saving review.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleLike = async (reviewId: string, replyId?: string) => {
    if (!user) {
      setFormError("Sign in to mark reviews or replies as helpful.");
      return;
    }
    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(replyId ? { replyId } : {}),
      });
      if (!res.ok) return;
      const data = await res.json();

      setReviews((prev) =>
        prev.map((rev) => {
          if (rev._id !== reviewId) return rev;
          if (replyId) {
            const nextReplies = (rev.replies || []).map((rep) => {
              if (rep._id !== replyId) return rep;
              const likedBy = new Set(rep.likedBy || []);
              if (data.liked) likedBy.add(user._id);
              else likedBy.delete(user._id);
              return { ...rep, likes: data.likes, likedBy: [...likedBy] };
            });
            return { ...rev, replies: nextReplies };
          }
          const likedBy = new Set(rev.likedBy || []);
          if (data.liked) likedBy.add(user._id);
          else likedBy.delete(user._id);
          return { ...rev, likes: data.likes, likedBy: [...likedBy] };
        })
      );
    } catch {
      // ignore transient error
    }
  };

  const handlePostReply = async (e: React.FormEvent, reviewId: string) => {
    e.preventDefault();
    setReplyError("");
    if (!user) {
      setReplyError("Please sign in to post a reply.");
      return;
    }
    if (!replyText.trim() || replyText.trim().length < 2) {
      setReplyError("Please write at least 2 characters.");
      return;
    }

    setReplySubmitting(true);
    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: replyText.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReplyError(data.error || "Could not post reply.");
        setReplySubmitting(false);
        return;
      }

      const newReply = data.reply as ReviewReply;
      setReviews((prev) =>
        prev.map((rev) =>
          rev._id === reviewId
            ? { ...rev, replies: [...(rev.replies || []), newReply] }
            : rev
        )
      );
      setReplyText("");
      setReplyOpenId(null);
    } catch {
      setReplyError("Network error while posting reply.");
    } finally {
      setReplySubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
        method: "DELETE",
      });
      if (!res.ok) return;
      const data = await res.json();
      setReviews((prev) => prev.filter((r) => r._id !== reviewId));
      if (data.stats) {
        ratingsCtx?.setItemStats(contentId, data.stats);
      } else {
        ratingsCtx?.refreshStats();
      }
    } catch {
      // ignore
    }
  };

  const activeRatingScore = hoverRating ?? userRating;
  const sentiment = RATING_SENTIMENTS[activeRatingScore] ?? {
    label: "Rated",
    desc: "Your rating",
  };

  return (
    <section className="detail-section" id="reviews">
      {/* Header */}
      <div className="section-head" style={{ marginBottom: 20 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h2 className="detail-heading" style={{ marginBottom: 0 }}>
              Community Reviews &amp; Analytics
            </h2>
            <span className="reviews-count-badge">
              {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
            </span>
          </div>
          <p className="section-sub" style={{ marginTop: 4 }}>
            Live MongoDB Score:{" "}
            <strong style={{ color: "var(--gold)" }}>
              {avgRating.toFixed(1)} / 10
            </strong>{" "}
            {totalCount > 0
              ? `(${ratingSum} points across ${totalCount} ${totalCount === 1 ? "review" : "reviews"})`
              : "· Be the first member to rate this title"}
          </p>
        </div>

        {!formOpen && (
          <button
            type="button"
            className="btn btn-gold btn-sm write-review-btn"
            onClick={() => {
              setFormOpen(true);
              setSuccessMsg("");
              setFormError("");
            }}
          >
            <PenLine size={15} aria-hidden="true" />
            <span>Rate &amp; Write Review</span>
          </button>
        )}
      </div>

      {/* Review Analytics Charts */}
      <ReviewAnalyticsChart reviews={reviews} fallbackRating={initialRating} />

      {/* Success Banner */}
      {successMsg && (
        <div className="review-success-banner" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{successMsg}</span>
          <button
            type="button"
            className="review-banner-close"
            onClick={() => setSuccessMsg("")}
            aria-label="Dismiss message"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Write Review Panel (Authenticated Identity — No Name Input!) */}
      {formOpen && (
        <div className="review-form-card">
          <div className="review-form-head">
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div className="review-form-icon">
                <Sparkles size={18} aria-hidden="true" />
              </div>
              <div>
                <h3 className="review-form-title">
                  Review {contentTitle}
                </h3>
                <p className="review-form-sub">
                  {user
                    ? `Posting directly as ${user.name}`
                    : "Sign in to publish with your verified profile"}
                </p>
              </div>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setFormOpen(false)}
              aria-label="Close review form"
            >
              <X size={16} />
            </button>
          </div>

          {!user ? (
            <div className="auth-gate-box">
              <div className="auth-gate-copy">
                <strong>Account required to publish</strong>
                <p>
                  Cineverse links every review and reply to a real verified member profile so discussions stay authentic.
                </p>
              </div>
              <div className="auth-gate-actions">
                <Link
                  href={`/auth/login?next=${encodeURIComponent(detailPath)}`}
                  className="btn btn-ghost btn-sm"
                >
                  <LogIn size={14} aria-hidden="true" />
                  <span>Sign In</span>
                </Link>
                <Link
                  href={`/auth/signup?next=${encodeURIComponent(detailPath)}`}
                  className="btn btn-gold btn-sm"
                >
                  <UserPlus size={14} aria-hidden="true" />
                  <span>Create Account</span>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitReview} className="review-form">
              {/* Authenticated Author Chip */}
              <div className="posting-as-pill">
                <span className="posting-as-avatar">
                  <Image
                    src={user.avatarUrl}
                    alt={user.name}
                    fill
                    sizes="32px"
                    style={{ objectFit: "cover" }}
                  />
                </span>
                <span>
                  Posting as <strong>{user.name}</strong>
                </span>
              </div>

              {/* Interactive 10-Star Picker */}
              <div className="rating-select-group">
                <div className="rating-select-header">
                  <span className="rating-select-label">Your Rating</span>
                  <div className="rating-preview-badge">
                    <Star size={16} fill="var(--gold)" color="var(--gold)" aria-hidden="true" />
                    <span className="rating-preview-score">
                      {activeRatingScore}.0 / 10
                    </span>
                    <span className="rating-preview-sentiment">
                      — {sentiment.label}
                    </span>
                  </div>
                </div>

                <div
                  className="rating-stars-interactive"
                  role="radiogroup"
                  aria-label="Rating out of 10 stars"
                >
                  {Array.from({ length: 10 }, (_, i) => {
                    const score = i + 1;
                    const isFilled = score <= activeRatingScore;
                    return (
                      <button
                        key={score}
                        type="button"
                        className={`star-pick-btn ${isFilled ? "filled" : ""}`}
                        onMouseEnter={() => setHoverRating(score)}
                        onMouseLeave={() => setHoverRating(null)}
                        onClick={() => setUserRating(score)}
                        aria-label={`${score} of 10 stars`}
                      >
                        <Star
                          size={22}
                          fill={isFilled ? "var(--gold)" : "rgba(255, 255, 255, 0.08)"}
                          color={isFilled ? "var(--gold)" : "rgba(255, 255, 255, 0.3)"}
                        />
                        <span className="star-num">{score}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="input-group">
                <label htmlFor="review-title" className="input-label">
                  Headline (Optional)
                </label>
                <input
                  id="review-title"
                  type="text"
                  className="styled-input"
                  placeholder="Summarize your impression in one line"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  maxLength={120}
                />
              </div>

              <div className="input-group">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label htmlFor="review-body" className="input-label">
                    Your Review *
                  </label>
                  <span className="char-counter">{reviewBody.length} / 1500</span>
                </div>
                <textarea
                  id="review-body"
                  className="styled-textarea"
                  rows={4}
                  placeholder="Share what stood out to you — direction, performances, pacing, score..."
                  value={reviewBody}
                  onChange={(e) => setReviewBody(e.target.value.slice(0, 1500))}
                  required
                />
              </div>

              {formError && (
                <p className="form-error-msg" role="alert">
                  {formError}
                </p>
              )}

              <div className="review-form-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setFormOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-gold btn-sm"
                  disabled={isSubmitting}
                >
                  <Send size={14} aria-hidden="true" />
                  <span>{isSubmitting ? "Publishing..." : "Publish Review"}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Filter & Sort Controls */}
      <div className="reviews-filter-bar">
        <div className="filter-group">
          <Filter size={14} className="filter-icon" aria-hidden="true" />
          <span className="filter-label">Filter:</span>
          <button
            type="button"
            className={`filter-pill ${minRatingFilter === 0 ? "active" : ""}`}
            onClick={() => setMinRatingFilter(0)}
          >
            All ({reviews.length})
          </button>
          <button
            type="button"
            className={`filter-pill ${minRatingFilter === 9 ? "active" : ""}`}
            onClick={() => setMinRatingFilter(9)}
          >
            Top Rated (9+)
          </button>
          <button
            type="button"
            className={`filter-pill ${minRatingFilter === 8 ? "active" : ""}`}
            onClick={() => setMinRatingFilter(8)}
          >
            8+ Score
          </button>
        </div>

        <div className="sort-group">
          <label htmlFor="sort-reviews" className="sort-label">
            Sort:
          </label>
          <select
            id="sort-reviews"
            className="sort-select"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "newest" | "highest" | "helpful")
            }
          >
            <option value="newest">Most Recent</option>
            <option value="highest">Highest Rating</option>
            <option value="helpful">Most Helpful</option>
          </select>
        </div>
      </div>

      {/* Reviews & Nested Replies Feed */}
      {displayedReviews.length === 0 ? (
        <div className="empty-state">
          <MessageSquare
            size={30}
            style={{ color: "var(--text-dim)", marginBottom: 12 }}
            aria-hidden="true"
          />
          <div className="empty-title">No reviews match this filter</div>
          <p className="empty-text">
            {reviews.length === 0
              ? `Be the first to share a review for ${contentTitle}.`
              : "Adjust your rating filter above to view all reviews."}
          </p>
        </div>
      ) : (
        <div className="reviews">
          {displayedReviews.map((review) => {
            const isOwner = Boolean(user && review.userId === user._id);
            const isLiked = Boolean(
              user && review.likedBy?.includes(user._id)
            );
            const replies = review.replies || [];
            const isReplying = replyOpenId === review._id;

            return (
              <article
                key={review._id}
                className={`review-card ${isOwner ? "user-review-card" : ""}`}
              >
                <div className="review-head">
                  <div className="review-avatar">
                    <Image
                      src={review.avatarUrl || "/images/avatars/review_001.jpg"}
                      alt={review.author}
                      fill
                      sizes="42px"
                      style={{ objectFit: "cover" }}
                    />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        flexWrap: "wrap",
                      }}
                    >
                      <span className="review-author">{review.author}</span>
                      {isOwner && (
                        <span className="user-review-tag">Your Review</span>
                      )}
                      {review.isSeeded ? (
                        <span className="review-verified-pill">Editorial</span>
                      ) : (
                        <span className="review-verified-pill">Member</span>
                      )}
                    </div>
                    <div className="review-date">{formatDate(review.date)}</div>
                  </div>

                  <div className="review-rating-display">
                    <div className="review-score-badge">
                      <Star size={13} fill="currentColor" aria-hidden="true" />
                      <span>{review.rating.toFixed(1)} / 10</span>
                    </div>
                    <div className="review-stars-wrap-cell review-stars-hide-sm">
                      <StarRating rating={review.rating / 2} size={14} />
                    </div>
                  </div>
                </div>

                <h3 className="review-title">{review.title}</h3>
                <p className="review-body">{review.body}</p>

                <div className="review-foot">
                  <button
                    type="button"
                    className={`review-action-pill ${isLiked ? "liked" : ""}`}
                    aria-pressed={isLiked}
                    onClick={() => handleToggleLike(review._id)}
                  >
                    <ThumbsUp
                      size={14}
                      fill={isLiked ? "currentColor" : "none"}
                      aria-hidden="true"
                    />
                    <span>{review.likes} Helpful</span>
                  </button>

                  <button
                    type="button"
                    className={`review-action-pill ${isReplying ? "active" : ""}`}
                    onClick={() => {
                      setReplyError("");
                      setReplyText("");
                      setReplyOpenId(isReplying ? null : review._id);
                    }}
                  >
                    <MessageCircle size={14} aria-hidden="true" />
                    <span>
                      Reply{replies.length > 0 ? ` (${replies.length})` : ""}
                    </span>
                  </button>

                  {isOwner && (
                    <button
                      type="button"
                      className="review-action-pill danger"
                      style={{ marginLeft: "auto" }}
                      onClick={() => handleDeleteReview(review._id)}
                      aria-label="Delete your review"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>

                {/* Inline Reply Composer */}
                {isReplying && (
                  <div className="reply-composer-wrap">
                    {!user ? (
                      <div className="reply-signin-inline">
                        <span>Sign in to reply to {review.author}.</span>
                        <Link
                          href={`/auth/login?next=${encodeURIComponent(detailPath)}`}
                          className="btn btn-gold btn-sm"
                        >
                          <LogIn size={13} aria-hidden="true" />
                          <span>Sign In</span>
                        </Link>
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => handlePostReply(e, review._id)}
                        className="reply-form"
                      >
                        <div className="reply-form-avatar">
                          <Image
                            src={user.avatarUrl}
                            alt={user.name}
                            fill
                            sizes="32px"
                            style={{ objectFit: "cover" }}
                          />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <textarea
                            className="styled-textarea reply-textarea"
                            rows={2}
                            placeholder={`Write a reply as ${user.name}...`}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value.slice(0, 800))}
                            required
                          />
                          {replyError && (
                            <p className="form-error-msg" style={{ marginTop: 6 }}>
                              {replyError}
                            </p>
                          )}
                          <div className="reply-form-actions">
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setReplyOpenId(null)}
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="btn btn-gold btn-sm"
                              disabled={replySubmitting}
                            >
                              <Send size={13} aria-hidden="true" />
                              <span>{replySubmitting ? "Sending..." : "Post Reply"}</span>
                            </button>
                          </div>
                        </div>
                      </form>
                    )}
                  </div>
                )}

                {/* Threaded Replies List */}
                {replies.length > 0 && (
                  <div className="replies-thread">
                    {replies.map((reply) => {
                      const replyLiked = Boolean(
                        user && reply.likedBy?.includes(user._id)
                      );
                      return (
                        <div key={reply._id} className="reply-card">
                          <CornerDownRight
                            size={14}
                            className="reply-thread-icon"
                            aria-hidden="true"
                          />
                          <div className="reply-avatar">
                            <Image
                              src={reply.avatarUrl || "/images/avatars/review_001.jpg"}
                              alt={reply.author}
                              fill
                              sizes="30px"
                              style={{ objectFit: "cover" }}
                            />
                          </div>
                          <div className="reply-content">
                            <div className="reply-meta">
                              <strong>{reply.author}</strong>
                              <span>{formatDate(reply.createdAt)}</span>
                            </div>
                            <p className="reply-body">{reply.body}</p>
                            <button
                              type="button"
                              className={`reply-like-btn ${replyLiked ? "liked" : ""}`}
                              onClick={() => handleToggleLike(review._id, reply._id)}
                            >
                              <ThumbsUp
                                size={12}
                                fill={replyLiked ? "currentColor" : "none"}
                                aria-hidden="true"
                              />
                              <span>{reply.likes}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
