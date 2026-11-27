import { Suspense } from "react";
import type { Metadata } from "next";
import SignupForm from "@/components/auth/SignupForm";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Join Cineverse with a verified profile photo to review films, reply to critics, and explore the Cinema Galaxy.",
};

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="auth-shell">
          <div className="auth-card">
            <p className="empty-text">Loading registration...</p>
          </div>
        </div>
      }
    >
      <SignupForm />
    </Suspense>
  );
}
