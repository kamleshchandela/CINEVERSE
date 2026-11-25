import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/mongodb";
import { getCurrentUser } from "@/lib/auth/jwt";

export const dynamic = "force-dynamic";

const WatchlistToggleSchema = z.object({
  contentId: z.string().trim().min(1),
  contentType: z.enum(["movie", "series"]),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ items: [] });
    }

    const db = await getDb();
    const docs = await db
      .collection("watchlist")
      .find({ userId: user._id })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({
      items: docs.map((d) => ({
        contentId: String(d.contentId),
        contentType: d.contentType === "series" ? "series" : "movie",
        createdAt:
          d.createdAt instanceof Date
            ? d.createdAt.toISOString()
            : String(d.createdAt || ""),
      })),
    });
  } catch (err) {
    console.error("GET /api/watchlist error:", err);
    return NextResponse.json({ items: [] });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to save titles to your watchlist." },
        { status: 401 }
      );
    }

    const json = await request.json();
    const parsed = WatchlistToggleSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid watchlist request." }, { status: 400 });
    }

    const db = await getDb();
    const existing = await db.collection("watchlist").findOne({
      userId: user._id,
      contentId: parsed.data.contentId,
    });

    if (existing) {
      await db.collection("watchlist").deleteOne({ _id: existing._id });
      return NextResponse.json({ saved: false, contentId: parsed.data.contentId });
    }

    await db.collection("watchlist").insertOne({
      userId: user._id,
      contentId: parsed.data.contentId,
      contentType: parsed.data.contentType,
      createdAt: new Date(),
    });

    return NextResponse.json({ saved: true, contentId: parsed.data.contentId });
  } catch (err) {
    console.error("POST /api/watchlist error:", err);
    return NextResponse.json(
      { error: "Unable to update watchlist." },
      { status: 500 }
    );
  }
}
