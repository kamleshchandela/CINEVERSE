import { getDb } from "@/lib/db/mongodb";
import type { Review, ReviewReply } from "@/types";
import type { Document } from "mongodb";

function mapReply(raw: Record<string, unknown>): ReviewReply {
  return {
    _id: String(raw._id || ""),
    userId: String(raw.userId || ""),
    author: String(raw.author || "Member"),
    avatarUrl: String(raw.avatarUrl || ""),
    body: String(raw.body || ""),
    createdAt:
      raw.createdAt instanceof Date
        ? raw.createdAt.toISOString()
        : String(raw.createdAt || new Date().toISOString()),
    likes: typeof raw.likes === "number" ? raw.likes : 0,
    likedBy: Array.isArray(raw.likedBy) ? raw.likedBy.map(String) : [],
  };
}

export function mapReviewDoc(doc: Document): Review {
  const repliesRaw = Array.isArray(doc.replies) ? doc.replies : [];
  return {
    _id: doc._id.toString(),
    contentId: String(doc.contentId),
    contentType: doc.contentType === "series" ? "series" : "movie",
    userId: doc.userId ? String(doc.userId) : undefined,
    author: String(doc.author || "Member"),
    avatarUrl: String(doc.avatarUrl || ""),
    rating: Number(doc.rating || 0),
    title: String(doc.title || ""),
    body: String(doc.body || ""),
    date:
      doc.date instanceof Date
        ? doc.date.toISOString()
        : String(doc.date || new Date().toISOString()),
    likes: typeof doc.likes === "number" ? doc.likes : 0,
    likedBy: Array.isArray(doc.likedBy) ? doc.likedBy.map(String) : [],
    replies: repliesRaw.map((r) => mapReply(r as Record<string, unknown>)),
    isSeeded: Boolean(doc.isSeeded),
  };
}

export async function fetchReviewsFromDb(
  contentId?: string,
  contentType?: "movie" | "series",
  limit?: number
): Promise<Review[]> {
  try {
    const db = await getDb();
    const filter: Record<string, unknown> = {};
    if (contentId) filter.contentId = contentId;
    if (contentType) filter.contentType = contentType;

    let cursor = db.collection("reviews").find(filter).sort({ date: -1 });
    if (limit && limit > 0) {
      cursor = cursor.limit(limit);
    }

    const docs = await cursor.toArray();
    return docs.map(mapReviewDoc);
  } catch (err) {
    console.error("Failed to fetch reviews from MongoDB:", err);
    return [];
  }
}

export async function fetchAggregatedStatsMap(): Promise<
  Record<string, { rating: number; reviewCount: number }>
> {
  try {
    const db = await getDb();
    const rows = await db
      .collection("reviews")
      .aggregate<{
        _id: string;
        avgRating: number;
        reviewCount: number;
      }>([
        {
          $group: {
            _id: "$contentId",
            avgRating: { $avg: "$rating" },
            reviewCount: { $sum: 1 },
          },
        },
      ])
      .toArray();

    const map: Record<string, { rating: number; reviewCount: number }> = {};
    for (const row of rows) {
      map[row._id] = {
        rating: Number(row.avgRating.toFixed(1)),
        reviewCount: row.reviewCount,
      };
    }
    return map;
  } catch (err) {
    console.error("Failed to aggregate stats from MongoDB:", err);
    return {};
  }
}
