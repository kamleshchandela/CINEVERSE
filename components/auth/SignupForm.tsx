"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
  Lock,
  Mail,
  User,
  UserPlus,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useAuth();

  const nextUrl = searchParams.get("next") || "/";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!previewUrl) return;
    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setError("");
    if (!file) {
      setAvatarFile(null);
      setPreviewUrl("");
      return;
    }
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (JPG, PNG, or WebP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Profile photo must be 5 MB or smaller.");
      return;
    }
    setAvatarFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!avatarFile) {
      setError("Please upload a profile photo to create your account.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("email", email.trim());
      formData.append("password", password);
      formData.append("avatar", avatarFile);

      const res = await fetch("/api/auth/signup", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create account.");
        setSubmitting(false);
        return;
      }

      setUser(data.user);
      router.push(nextUrl.startsWith("/") ? nextUrl : "/");
      router.refresh();
    } catch {
      setError("Network error during registration. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card auth-card-wide">
        <div className="auth-header">
          <div className="auth-badge">
            <UserPlus size={20} strokeWidth={1.7} />
          </div>
          <h1 className="auth-title">Join Cineverse</h1>
          <p className="auth-subtitle">
            Create your film critic profile. Your photo appears alongside your ratings and discussions.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {/* Mandatory Profile Image Uploader */}
          <div className="avatar-upload-box">
            <label htmlFor="signup-avatar" className="avatar-upload-trigger">
              <div className={`avatar-preview-ring ${previewUrl ? "has-image" : ""}`}>
                {previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt="Profile preview"
                    className="avatar-preview-img"
                  />
                ) : (
                  <div className="avatar-placeholder">
                    <Camera size={24} strokeWidth={1.6} aria-hidden="true" />
                  </div>
                )}
                <span className="avatar-edit-pill" aria-hidden="true">
                  <ImagePlus size={13} />
                </span>
              </div>

              <div className="avatar-upload-copy">
                <span className="avatar-upload-title">
                  {avatarFile ? avatarFile.name : "Upload Profile Photo (Required)"}
                </span>
                <span className="avatar-upload-hint">
                  {avatarFile ? (
                    <span className="avatar-ready-badge">
                      <CheckCircle2 size={13} />
                      Ready for Cloudinary upload
                    </span>
                  ) : (
                    "JPG, PNG, or WebP up to 5 MB"
                  )}
                </span>
              </div>
            </label>
            <input
              id="signup-avatar"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleFileChange}
              className="sr-only"
            />
          </div>

          <div className="input-group">
            <label htmlFor="signup-name" className="input-label">
              Full Name
            </label>
            <div className="input-with-icon">
              <User size={16} className="input-icon" aria-hidden="true" />
              <input
                id="signup-name"
                type="text"
                className="styled-input soft-input"
                placeholder="e.g. Aarav Mehta"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
                maxLength={50}
                autoComplete="name"
              />
            </div>
          </div>

          <div className="input-group">
            <label htmlFor="signup-email" className="input-label">
              Email Address
            </label>
            <div className="input-with-icon">
              <Mail size={16} className="input-icon" aria-hidden="true" />
              <input
                id="signup-email"
                type="email"
                className="styled-input soft-input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
          </div>

          <div className="input-group">
            <label htmlFor="signup-password" className="input-label">
              Password
            </label>
            <div className="input-with-icon">
              <Lock size={16} className="input-icon" aria-hidden="true" />
              <input
                id="signup-password"
                type={showPass ? "text" : "password"}
                className="styled-input soft-input has-right-action"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="input-right-btn"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? "Hide password" : "Show password"}
              >
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="auth-error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-gold auth-submit"
            disabled={submitting}
          >
            <UserPlus size={16} aria-hidden="true" />
            <span>
              {submitting ? "Uploading photo & creating account..." : "Create Account"}
            </span>
          </button>
        </form>

        <div className="auth-footer">
          <span>Already have an account?</span>
          <Link
            href={`/auth/login${nextUrl !== "/" ? `?next=${encodeURIComponent(nextUrl)}` : ""}`}
            className="auth-link"
          >
            Sign in
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
