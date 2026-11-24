import { NextResponse, type NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db/mongodb";
import { getCurrentUser } from "@/lib/auth/jwt";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid review ID." }, { status: 400 });
    }

    const db = await getDb();
    const doc = await db.collection("reviews").findOne({ _id: new ObjectId(id) });
    if (!doc) {
      return NextResponse.json({ error: "Review not found." }, { status: 404 });
    }

    if (String(doc.userId || "") !== user._id) {
      return NextResponse.json(
        { error: "You can only delete your own reviews." },
        { status: 403 }
      );
    }

    await db.collection("reviews").deleteOne({ _id: new ObjectId(id) });

    // Recalculate remaining stats
    const remaining = await db
      .collection("reviews")
      .find({ contentId: doc.contentId })
      .project({ rating: 1 })
      .toArray();
    const reviewCount = remaining.length;
    const sum = remaining.reduce((acc, r) => acc + Number(r.rating || 0), 0);

    return NextResponse.json({
      ok: true,
      contentId: doc.contentId,
      stats: reviewCount > 0 ? { rating: Number((sum / reviewCount).toFixed(1)), reviewCount } : null,
    });
  } catch (err) {
    console.error("DELETE /api/reviews/[id] error:", err);
    return NextResponse.json(
      { error: "Unable to delete review." },
      { status: 500 }
    );
  }
}
