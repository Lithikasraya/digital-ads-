"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { AlertCircle, CheckCircle2, KeyRound, Loader2, Lock, User } from "lucide-react";
import { DataI2ILogo } from "@/components/brand/DataI2ILogo";
import { FloatingField } from "@/components/auth/FloatingField";

function SetupPasswordInner() {
  const router = useRouter();
  const params = useSearchParams();
  const initialToken = params.get("token") ?? "";
  const [token, setToken] = useState(initialToken);
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setSuccess(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/setup-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: token.trim(),
          password,
          fullName: fullName.trim() || undefined,
        }),
      });
      const data = (await res.json()) as { redirectTo?: string; error?: string };
      if (!res.ok || !data.redirectTo) {
        setError(data.error || "Could not complete invitation setup.");
        setLoading(false);
        return;
      }
      setSuccess("Password updated! Redirecting to your portal...");
      router.replace(data.redirectTo);
      router.refresh();
    } catch {
      setError("Network error while activating account.");
      setLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 26, scale: 0.98 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-[420px]"
    >
      <div className="circuit-border">
        <div className="circuit-border-inner p-7 sm:p-8">
          <div className="mb-6 space-y-4">
            <DataI2ILogo />
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#EEF3FB]">
                Set Your Password
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-[#96ABC9]">
                Activate your invitation or complete your Supabase password reset link to enter
                your DATAI2I workspace.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <FloatingField
              id="setup-token"
              label="Invitation Token (if applicable)"
              value={token}
              onChange={setToken}
              disabled={loading}
              icon={<KeyRound className="h-4 w-4" />}
            />

            <FloatingField
              id="setup-name"
              label="Display Name (Optional)"
              value={fullName}
              onChange={setFullName}
              disabled={loading}
              icon={<User className="h-4 w-4" />}
            />

            <FloatingField
              id="setup-password"
              label="New Password (min 8 chars)"
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              disabled={loading}
              required
              minLength={8}
              allowPasswordToggle
              icon={<Lock className="h-4 w-4" />}
            />

            <FloatingField
              id="setup-confirm"
              label="Confirm Password"
              value={confirm}
              onChange={setConfirm}
              autoComplete="new-password"
              disabled={loading}
              required
              minLength={8}
              allowPasswordToggle
              icon={<Lock className="h-4 w-4" />}
            />

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-400/40 bg-rose-950/55 px-3.5 py-2.5 text-xs text-rose-100"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-emerald-400/40 bg-emerald-950/50 px-3.5 py-2.5 text-xs text-emerald-100"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                <span>{success}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2D6FB8] via-[#4978B6] to-[#5DA5E5] px-4 text-sm font-semibold text-white shadow-[0_10px_28px_-10px_rgba(93,165,229,0.65)] ring-1 ring-inset ring-white/25 transition-all hover:shadow-[0_14px_34px_-8px_rgba(93,165,229,0.85)] hover:brightness-110 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>{loading ? "Saving..." : "Set Password & Enter Portal"}</span>
            </button>

            <p className="pt-1 text-center text-[11px] text-[#96ABC9]">
              <Link
                href="/login"
                className="font-medium text-[#8AC4FF] transition-colors hover:text-white hover:underline"
              >
                Back to Sign In
              </Link>
            </p>
          </form>
        </div>
      </div>
    </motion.div>
  );
}

export default function SetupPasswordPage() {
  return (
    <main className="relative flex min-h-screen w-full items-center justify-center px-4 py-10 sm:px-8 lg:px-14">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 lg:grid-cols-12">
        <div className="hidden lg:col-span-7 lg:flex lg:min-h-[70vh] lg:flex-col lg:justify-end">
          <div className="max-w-md space-y-2 rounded-2xl border border-[#5DA5E5]/20 bg-[#050D1B]/45 p-5 backdrop-blur-md">
            <p className="font-display text-2xl font-bold text-[#EEF3FB]">
              Secure credential activation.
            </p>
            <p className="text-xs leading-relaxed text-[#CDD5E3]/85">
              Set a strong password (8+ characters) to activate your account or complete recovery.
            </p>
          </div>
        </div>

        <div className="flex w-full justify-center lg:col-span-5 lg:justify-end">
          <Suspense
            fallback={
              <div className="rounded-2xl border border-[#5DA5E5]/25 bg-[#0C1A30]/80 px-6 py-4 text-sm text-[#CDD5E3] backdrop-blur-md">
                Loading...
              </div>
            }
          >
            <SetupPasswordInner />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
