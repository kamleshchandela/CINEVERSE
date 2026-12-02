"use client";

import ReviewsSection from "./ReviewsSection";
import type { Review } from "@/types";

export default function ReviewsList({
  reviews,
  contentId = "",
  contentTitle = "Title",
  contentType = "movie",
  rating = 8.5,
  reviewCount = reviews.length,
}: {
  reviews: Review[];
  contentId?: string;
  contentTitle?: string;
  contentType?: "movie" | "series";
  rating?: number;
  reviewCount?: number;
}) {
  return (
    <ReviewsSection
      contentId={contentId || reviews[0]?.contentId || "content"}
      contentTitle={contentTitle}
      contentType={contentType}
      initialReviews={reviews}
      initialRating={rating}
      initialReviewCount={reviewCount}
    />
  );
}
