import { NextResponse, type NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getDb } from "@/lib/db/mongodb";
import { getCurrentUser } from "@/lib/auth/jwt";

const ReplySchema = z.object({
  body: z
    .string()
    .trim()
    .min(2, "Reply must be at least 2 characters.")
    .max(800, "Reply cannot exceed 800 characters."),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to reply to comments." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid review ID." }, { status: 400 });
    }

    const json = await request.json();
    const parsed = ReplySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reply text." },
        { status: 400 }
      );
    }

    const reply = {
      _id: new ObjectId().toString(),
      userId: user._id,
      author: user.name,
      avatarUrl: user.avatarUrl,
      body: parsed.data.body,
      createdAt: new Date().toISOString(),
      likes: 0,
      likedBy: [] as string[],
    };

    const db = await getDb();
    const updateRes = await db.collection("reviews").updateOne(
      { _id: new ObjectId(id) },
      {
        $push: {
          replies: reply,
        } as never,
      }
    );

    if (updateRes.matchedCount === 0) {
      return NextResponse.json({ error: "Review not found." }, { status: 404 });
    }

    return NextResponse.json({ reply }, { status: 201 });
  } catch (err) {
    console.error("POST /api/reviews/[id]/reply error:", err);
    return NextResponse.json(
      { error: "Unable to post reply." },
      { status: 500 }
    );
  }
}
