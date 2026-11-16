import "server-only";
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function uploadUserAvatar(file: File): Promise<string> {
  if (!file || file.size === 0) {
    throw new Error("Profile image is required.");
  }
  if (!ALLOWED_MIME.has(file.type)) {
    throw new Error("Please upload a valid JPG, PNG, WebP, or AVIF image.");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("Profile image must be 5 MB or smaller.");
  }

  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    throw new Error("Cloudinary environment credentials are missing.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  const dataUri = `data:${file.type};base64,${base64}`;

  const result = await cloudinary.uploader.upload(dataUri, {
    folder: "cineverse_avatars",
    resource_type: "image",
    transformation: [
      { width: 320, height: 320, crop: "fill", gravity: "face" },
      { quality: "auto", fetch_format: "auto" },
    ],
  });

  if (!result.secure_url) {
    throw new Error("Image upload failed to return a secure URL.");
  }

  return result.secure_url;
}
