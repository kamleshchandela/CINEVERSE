import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/mongodb";
import { hashPassword } from "@/lib/auth/password";
import { setAuthCookie, signAuthToken } from "@/lib/auth/jwt";
import { uploadUserAvatar } from "@/lib/media/cloudinary";

const SignupFieldsSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(50),
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters.")
    .max(72, "Password is too long."),
});

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const rawName = formData.get("name");
    const rawEmail = formData.get("email");
    const rawPassword = formData.get("password");
    const avatarFile = formData.get("avatar");

    const parsed = SignupFieldsSchema.safeParse({
      name: typeof rawName === "string" ? rawName : "",
      email: typeof rawEmail === "string" ? rawEmail : "",
      password: typeof rawPassword === "string" ? rawPassword : "",
    });

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Invalid signup fields.";
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    if (!(avatarFile instanceof File) || avatarFile.size === 0) {
      return NextResponse.json(
        { error: "Profile photo is required to create an account." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const existing = await db
      .collection("users")
      .findOne({ email: parsed.data.email });

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    // Upload mandatory profile photo to Cloudinary
    const avatarUrl = await uploadUserAvatar(avatarFile);
    const passwordHash = await hashPassword(parsed.data.password);
    const now = new Date();

    const insertResult = await db.collection("users").insertOne({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      avatarUrl,
      role: "member",
      createdAt: now,
    });

    const userId = insertResult.insertedId.toString();
    const token = await signAuthToken({
      sub: userId,
      email: parsed.data.email,
      name: parsed.data.name,
      avatarUrl,
      role: "member",
    });

    await setAuthCookie(token);

    return NextResponse.json(
      {
        user: {
          _id: userId,
          name: parsed.data.name,
          email: parsed.data.email,
          avatarUrl,
          role: "member",
          createdAt: now.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Signup error:", err);
    const message =
      err instanceof Error ? err.message : "Could not complete registration.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
