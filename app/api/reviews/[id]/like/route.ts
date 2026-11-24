import { NextResponse, type NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db/mongodb";
import { getCurrentUser } from "@/lib/auth/jwt";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to like reviews." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid review ID." }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const replyId = typeof body?.replyId === "string" ? body.replyId : null;

    const db = await getDb();
    const review = await db.collection("reviews").findOne({ _id: new ObjectId(id) });
    if (!review) {
      return NextResponse.json({ error: "Review not found." }, { status: 404 });
    }

    if (replyId) {
      const replies = Array.isArray(review.replies) ? [...review.replies] : [];
      const idx = replies.findIndex((r) => String(r._id) === replyId);
      if (idx === -1) {
        return NextResponse.json({ error: "Reply not found." }, { status: 404 });
      }
      const target = { ...replies[idx] };
      const likedBy: string[] = Array.isArray(target.likedBy)
        ? target.likedBy.map(String)
        : [];
      const already = likedBy.includes(user._id);
      const nextLikedBy = already
        ? likedBy.filter((uid) => uid !== user._id)
        : [...likedBy, user._id];
      const delta = already ? -1 : 1;
      const nextLikes = Math.max(0, Number(target.likes || 0) + delta);

      replies[idx] = {
        ...target,
        likedBy: nextLikedBy,
        likes: nextLikes,
      };

      await db
        .collection("reviews")
        .updateOne({ _id: new ObjectId(id) }, { $set: { replies } });

      return NextResponse.json({
        liked: !already,
        likes: nextLikes,
        replyId,
      });
    }

    const likedBy: string[] = Array.isArray(review.likedBy)
      ? review.likedBy.map(String)
      : [];
    const already = likedBy.includes(user._id);
    const nextLikedBy = already
      ? likedBy.filter((uid) => uid !== user._id)
      : [...likedBy, user._id];
    const delta = already ? -1 : 1;
    const nextLikes = Math.max(0, Number(review.likes || 0) + delta);

    await db.collection("reviews").updateOne(
      { _id: new ObjectId(id) },
      { $set: { likedBy: nextLikedBy, likes: nextLikes } }
    );

    return NextResponse.json({
      liked: !already,
      likes: nextLikes,
    });
  } catch (err) {
    console.error("POST /api/reviews/[id]/like error:", err);
    return NextResponse.json(
      { error: "Unable to update like." },
      { status: 500 }
    );
  }
}
