import { NextResponse } from "next/server";
import { getDb, getDbName } from "@/lib/db/mongodb";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    const [usersCount, reviewsCount] = await Promise.all([
      db.collection("users").countDocuments(),
      db.collection("reviews").countDocuments(),
    ]);

    return NextResponse.json({
      ok: true,
      database: getDbName(),
      usersCount,
      reviewsCount,
    });
  } catch (err) {
    console.error("Health check error:", err);
    return NextResponse.json(
      { ok: false, error: "Database connection failed." },
      { status: 500 }
    );
  }
}
