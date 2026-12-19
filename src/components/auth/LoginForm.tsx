"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import { DataI2ILogo } from "@/components/brand/DataI2ILogo";
import { FloatingField } from "@/components/auth/FloatingField";
import { MagneticButton } from "@/components/motion/MotionPrimitives";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { SupabaseReadinessReport } from "@/lib/supabase/readiness";

interface LoginFormProps {
  previewMode: boolean;
  readiness?: SupabaseReadinessReport | null;
}

export function LoginForm({ previewMode, readiness = null }: LoginFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "forgot">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setSuccess(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = (await res.json()) as { redirectTo?: string; error?: string };
      if (!res.ok || !data.redirectTo) {
        setError(data.error || "Unable to sign in. Please check your credentials.");
        setLoading(false);
        return;
      }
      setSuccess("Signed in. Redirecting...");
      router.replace(data.redirectTo);
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
      setLoading(false);
    }
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setSuccess(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Please enter your email address.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setError("Password reset is available when Supabase Auth is configured.");
        setLoading(false);
        return;
      }
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/auth/setup-password`,
      });
      if (resetErr) {
        setError(resetErr.message || "Could not send password reset email.");
      } else {
        setSuccess("If an account exists for that email, a reset link has been sent.");
      }
    } catch {
      setError("Network error while requesting password reset.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 24, scale: 0.985 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-[420px] space-y-4"
    >
      <div className="circuit-border">
        <div className="circuit-border-inner p-7 sm:p-8">
          {/* Logo & Short Heading Only */}
          <div className="mb-6 space-y-4">
            <DataI2ILogo />
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#E6EEF9]">
              {mode === "signin" ? "Sign in" : "Reset password"}
            </h1>
          </div>

          {mode === "signin" ? (
            <form onSubmit={handleSignIn} className="space-y-4">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: 0.08 }}
              >
                <FloatingField
                  id="login-email"
                  label="Email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={setEmail}
                  disabled={loading}
                  required
                  icon={<Mail className="h-4 w-4" />}
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: 0.14 }}
              >
                <FloatingField
                  id="login-password"
                  label="Password"
                  value={password}
                  onChange={setPassword}
                  autoComplete="current-password"
                  disabled={loading}
                  required
                  minLength={6}
                  allowPasswordToggle
                  icon={<Lock className="h-4 w-4" />}
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, delay: 0.18 }}
                className="flex items-center justify-between gap-4 pt-0.5 text-xs font-medium leading-none"
              >
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setSuccess(null);
                    setMode("forgot");
                  }}
                  className="text-[#8AC4FF] underline-offset-4 transition-colors hover:text-white hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
                <Link
                  href="/auth/setup-password"
                  className="text-[#CDD5E3] underline-offset-4 transition-colors hover:text-white hover:underline"
                >
                  Activate invite
                </Link>
              </motion.div>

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

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: 0.22 }}
              >
                <MagneticButton
                  type="submit"
                  disabled={loading}
                  strength={0.12}
                  className="group flex h-12 w-full items-center justify-between rounded-xl bg-gradient-to-r from-[#4978B6] to-[#5DA5E5] px-4 text-sm font-semibold text-white shadow-[0_8px_26px_-8px_rgba(93,165,229,0.6)] ring-1 ring-inset ring-white/20 transition-all duration-200 hover:shadow-[0_12px_34px_-6px_rgba(93,165,229,0.85)] hover:brightness-110 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  <span>{loading ? "Signing in..." : "Sign In"}</span>
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  )}
                </MagneticButton>
              </motion.div>

              <p className="pt-1 text-center text-xs text-[#8FA3BF]">
                Don&apos;t have an account?{" "}
                <Link
                  href="/signup"
                  className="font-medium text-[#8AC4FF] underline-offset-4 transition-colors hover:text-white hover:underline"
                >
                  Create account
                </Link>
              </p>
            </form>
          ) : (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <FloatingField
                id="forgot-email"
                label="Email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={setEmail}
                disabled={loading}
                required
                icon={<Mail className="h-4 w-4" />}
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
                className="flex h-12 w-full items-center justify-between rounded-xl bg-gradient-to-r from-[#4978B6] to-[#5DA5E5] px-4 text-sm font-semibold text-white shadow-[0_8px_26px_-8px_rgba(93,165,229,0.6)] ring-1 ring-inset ring-white/20 transition-all hover:shadow-[0_12px_34px_-6px_rgba(93,165,229,0.85)] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                <span>{loading ? "Sending..." : "Send Reset Link"}</span>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <KeyRound className="h-4 w-4" />
                )}
              </button>

              <p className="pt-1 text-center text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setSuccess(null);
                    setMode("signin");
                  }}
                  className="font-medium text-[#8FA3BF] transition-colors hover:text-[#E6EEF9] cursor-pointer"
                >
                  Back to sign in
                </button>
              </p>
            </form>
          )}
        </div>
      </div>

      {/* Preserved Supabase Schema Readiness Banner (only shown when schema/perms incomplete) */}
      {readiness && readiness.status !== "ready" && readiness.status !== "not_configured" && (
        <div className="rounded-2xl border border-amber-400/40 bg-[#1A160B]/88 p-4 text-xs text-amber-100 shadow-lg backdrop-blur-xl">
          <p className="font-semibold text-amber-200">
            {readiness.status === "permission_denied"
              ? "Supabase Connected — Permissions & Schema Update Required"
              : readiness.status === "partial_schema"
              ? "Supabase Connected — Partial Schema Detected"
              : readiness.status === "error"
              ? "Supabase Connected — Schema Check Error"
              : "Supabase Connected — Database Setup Required"}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-amber-100/85">
            {readiness.summaryMessage}
          </p>
          {readiness.errorMessage && (
            <p className="mt-1.5 font-mono text-[10px] opacity-80">{readiness.errorMessage}</p>
          )}
          {readiness.permissionErrors.length > 0 && (
            <div className="mt-2 rounded-xl border border-amber-400/20 bg-[#050D1B]/75 p-2.5 text-[11px]">
              <p className="font-medium text-amber-200">Permission errors:</p>
              <p className="mt-0.5 font-mono text-[10px] leading-relaxed">
                {readiness.permissionErrors
                  .map((e) => `${e.table} (${e.code})`)
                  .join(", ")}
              </p>
            </div>
          )}
          {readiness.missingColumns.length > 0 && (
            <div className="mt-2 rounded-xl border border-amber-400/20 bg-[#050D1B]/75 p-2.5 text-[11px]">
              <p className="font-medium text-amber-200">Missing columns on existing tables:</p>
              <ul className="mt-0.5 space-y-0.5 font-mono text-[10px] leading-relaxed">
                {readiness.missingColumns.map((item) => (
                  <li key={item.table}>
                    {item.table}: {item.columns.join(", ")}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {readiness.missingTables.length > 0 && (
            <div className="mt-2 max-h-24 overflow-y-auto rounded-xl border border-amber-400/20 bg-[#050D1B]/75 p-2.5 text-[11px]">
              <p className="font-medium text-amber-200">
                Missing tables ({readiness.missingTables.length}):
              </p>
              <p className="mt-0.5 font-mono text-[10px] leading-relaxed">
                {readiness.missingTables.join(", ")}
              </p>
            </div>
          )}
          {readiness.existingTables.length > 0 && (
            <p className="mt-2 text-[10px] text-amber-100/75">
              Existing tables preserved: <code>{readiness.existingTables.join(", ")}</code>
            </p>
          )}
        </div>
      )}

      {/* Preserved Development Preview Mode Banner */}
      {previewMode && (
        <div className="rounded-2xl border border-[#5DA5E5]/35 bg-[#0B1830]/88 p-4 text-xs text-[#CDD5E3] shadow-lg backdrop-blur-xl">
          <p className="font-semibold text-[#8AC4FF]">Development Preview Mode</p>
          <div className="mt-2 grid grid-cols-1 gap-1 rounded-xl border border-[#5DA5E5]/20 bg-[#050D1B]/80 p-2.5 font-mono text-[11px] text-[#CDD5E3]">
            <div>Art Director: director@gmail.com</div>
            <div>Team (Content): arjun@datai2i.com</div>
            <div>Team (Web Dev): meera@datai2i.com</div>
            <div>Team (Marketing): kabir@datai2i.com</div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
