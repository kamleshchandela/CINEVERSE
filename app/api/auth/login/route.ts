import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/mongodb";
import { verifyPassword } from "@/lib/auth/password";
import { setAuthCookie, signAuthToken } from "@/lib/auth/jwt";

const LoginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email.").toLowerCase(),
  password: z.string().min(1, "Password is required."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = LoginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const userDoc = await db
      .collection("users")
      .findOne({ email: parsed.data.email });

    if (!userDoc || typeof userDoc.passwordHash !== "string") {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(parsed.data.password, userDoc.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const userId = userDoc._id.toString();
    const role = userDoc.role === "critic" ? "critic" : "member";
    const token = await signAuthToken({
      sub: userId,
      email: String(userDoc.email),
      name: String(userDoc.name),
      avatarUrl: String(userDoc.avatarUrl),
      role,
    });

    await setAuthCookie(token);

    return NextResponse.json({
      user: {
        _id: userId,
        name: String(userDoc.name),
        email: String(userDoc.email),
        avatarUrl: String(userDoc.avatarUrl),
        role,
        createdAt:
          userDoc.createdAt instanceof Date
            ? userDoc.createdAt.toISOString()
            : String(userDoc.createdAt || new Date().toISOString()),
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Unable to sign in right now." },
      { status: 500 }
    );
  }
}
