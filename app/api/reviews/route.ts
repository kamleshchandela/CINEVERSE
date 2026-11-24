import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/mongodb";
import { getCurrentUser } from "@/lib/auth/jwt";
import {
  fetchAggregatedStatsMap,
  fetchReviewsFromDb,
  mapReviewDoc,
} from "@/lib/db/reviews";
import { getContentById } from "@/lib/catalog/data";

export const dynamic = "force-dynamic";

const CreateReviewSchema = z.object({
  contentId: z.string().trim().min(1),
  contentType: z.enum(["movie", "series"]),
  rating: z.number().min(1).max(10),
  title: z.string().trim().max(120).optional(),
  body: z.string().trim().min(3, "Review must be at least 3 characters.").max(1500),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const statsOnly = searchParams.get("statsOnly") === "true";

    if (statsOnly) {
      const stats = await fetchAggregatedStatsMap();
      return NextResponse.json({ stats });
    }

    const contentId = searchParams.get("contentId") || undefined;
    const contentTypeParam = searchParams.get("contentType");
    const contentType =
      contentTypeParam === "movie" || contentTypeParam === "series"
        ? contentTypeParam
        : undefined;
    const limitParam = Number(searchParams.get("limit"));
    const limit = Number.isFinite(limitParam) && limitParam > 0 ? limitParam : undefined;
    const userId = searchParams.get("userId");

    if (userId) {
      const db = await getDb();
      const docs = await db
        .collection("reviews")
        .find({ userId })
        .sort({ date: -1 })
        .limit(limit ?? 100)
        .toArray();
      const reviews = docs.map(mapReviewDoc);
      return NextResponse.json({ count: reviews.length, reviews });
    }

    const reviews = await fetchReviewsFromDb(contentId, contentType, limit);

    let stats = null;
    if (contentId && reviews.length > 0) {
      const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
      stats = {
        rating: Number((sum / reviews.length).toFixed(1)),
        reviewCount: reviews.length,
      };
    }

    return NextResponse.json({ count: reviews.length, reviews, stats });
  } catch (err) {
    console.error("GET /api/reviews error:", err);
    return NextResponse.json(
      { error: "Failed to load reviews." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to post a rating and review." },
        { status: 401 }
      );
    }

    const json = await request.json();
    const parsed = CreateReviewSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review payload." },
        { status: 400 }
      );
    }

    const catalogItem = getContentById(parsed.data.contentId);
    if (!catalogItem) {
      return NextResponse.json(
        { error: "Title not found in catalog." },
        { status: 404 }
      );
    }

    const db = await getDb();
    const now = new Date();
    const roundedRating = Math.round(parsed.data.rating);
    const headline =
      parsed.data.title && parsed.data.title.length > 0
        ? parsed.data.title
        : `Review of ${catalogItem.item.title}`;

    const doc = {
      contentId: parsed.data.contentId,
      contentType: parsed.data.contentType,
      userId: user._id,
      author: user.name,
      avatarUrl: user.avatarUrl,
      rating: roundedRating,
      title: headline,
      body: parsed.data.body,
      date: now,
      likes: 0,
      likedBy: [] as string[],
      replies: [],
      isSeeded: false,
    };

    const insertResult = await db.collection("reviews").insertOne(doc);
    const createdReview = mapReviewDoc({ ...doc, _id: insertResult.insertedId });

    // Recompute live average for this title
    const allForContent = await db
      .collection("reviews")
      .find({ contentId: parsed.data.contentId })
      .project({ rating: 1 })
      .toArray();

    const sum = allForContent.reduce((acc, item) => acc + Number(item.rating || 0), 0);
    const reviewCount = allForContent.length;
    const avg = reviewCount > 0 ? Number((sum / reviewCount).toFixed(1)) : catalogItem.item.rating;

    return NextResponse.json(
      {
        review: createdReview,
        stats: { rating: avg, reviewCount },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/reviews error:", err);
    return NextResponse.json(
      { error: "Unable to publish review." },
      { status: 500 }
    );
  }
}
