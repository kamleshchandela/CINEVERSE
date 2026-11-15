import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db/mongodb";
import type { UserPublic } from "@/types";

export const AUTH_COOKIE_NAME = "cineverse_token";
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getEncodedSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET || "cineverse_fallback_dev_secret_change_in_prod";
  return new TextEncoder().encode(secret);
}

export interface JwtPayload {
  sub: string;
  email: string;
  name: string;
  avatarUrl: string;
  role: "member" | "critic";
}

export async function signAuthToken(payload: JwtPayload): Promise<string> {
  return new SignJWT({
    email: payload.email,
    name: payload.name,
    avatarUrl: payload.avatarUrl,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${TOKEN_TTL_SECONDS}s`)
    .sign(getEncodedSecret());
}

export async function verifyAuthToken(
  token: string | undefined
): Promise<JwtPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getEncodedSecret(), {
      algorithms: ["HS256"],
    });
    if (!payload.sub || typeof payload.email !== "string") {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      name: String(payload.name || ""),
      avatarUrl: String(payload.avatarUrl || ""),
      role: payload.role === "critic" ? "critic" : "member",
    };
  } catch {
    return null;
  }
}

export async function setAuthCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: TOKEN_TTL_SECONDS,
    path: "/",
  });
}

export async function clearAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<UserPublic | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
    const decoded = await verifyAuthToken(token);
    if (!decoded) return null;

    const db = await getDb();
    const userDoc = await db
      .collection("users")
      .findOne({ _id: new ObjectId(decoded.sub) });

    if (!userDoc) return null;

    return {
      _id: userDoc._id.toString(),
      name: String(userDoc.name),
      email: String(userDoc.email),
      avatarUrl: String(userDoc.avatarUrl),
      role: userDoc.role === "critic" ? "critic" : "member",
      createdAt:
        userDoc.createdAt instanceof Date
          ? userDoc.createdAt.toISOString()
          : String(userDoc.createdAt || new Date().toISOString()),
    };
  } catch {
    return null;
  }
}
