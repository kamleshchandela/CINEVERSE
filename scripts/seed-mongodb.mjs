import fs from "node:fs";
import path from "node:path";
import { MongoClient } from "mongodb";
import { v2 as cloudinary } from "cloudinary";

// Load .env.local manually for standalone script execution
const envPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const value = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME || "cineverse_vault_2026_k9m";

async function main() {
  if (!uri) throw new Error("Missing MONGODB_URI");

  console.log("Connecting to MongoDB Atlas database:", dbName);
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  await client.connect();
  const db = client.db(dbName);
  await db.command({ ping: 1 });
  console.log("MongoDB ping succeeded.");

  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("reviews").createIndex({ contentId: 1, date: -1 }),
    db.collection("reviews").createIndex({ userId: 1 }),
    db.collection("watchlist").createIndex({ userId: 1, contentId: 1 }, { unique: true }),
  ]);

  const existingCount = await db.collection("reviews").countDocuments();
  console.log("Existing reviews in MongoDB:", existingCount);

  if (existingCount === 0) {
    const reviewsFile = path.join(process.cwd(), "data", "reviews.json");
    if (fs.existsSync(reviewsFile)) {
      const seedReviews = JSON.parse(fs.readFileSync(reviewsFile, "utf8"));
      const docs = seedReviews.map((r) => ({
        contentId: r.contentId,
        contentType: r.contentType,
        author: r.author,
        avatarUrl: r.avatarUrl || "/images/avatars/review_001.jpg",
        rating: r.rating,
        title: r.title,
        body: r.body,
        date: new Date(r.date),
        likes: r.likes || 0,
        likedBy: [],
        replies: [],
        isSeeded: true,
      }));
      if (docs.length > 0) {
        await db.collection("reviews").insertMany(docs);
        console.log(`Seeded ${docs.length} initial reviews into MongoDB (${dbName}).`);
      }
    }
  }

  // Verify Cloudinary API ping
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  const cloudPing = await cloudinary.api.ping();
  console.log("Cloudinary ping status:", cloudPing.status);

  await client.close();
}

main().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
