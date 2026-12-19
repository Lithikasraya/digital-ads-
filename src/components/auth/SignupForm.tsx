"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { DataI2ILogo } from "@/components/brand/DataI2ILogo";
import { FloatingField } from "@/components/auth/FloatingField";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface SignupFormProps {
  supabaseReady: boolean;
}

export function SignupForm({ supabaseReady }: SignupFormProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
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

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();

    if (!cleanName) {
      setError("Please enter your full name.");
      return;
    }
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Please enter a valid work email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    if (!supabaseReady) {
      setError(
        "Supabase Auth is not configured in .env.local. Ask your Art Director for a preview account."
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setError("Supabase client is unavailable.");
        setLoading(false);
        return;
      }

      const { data, error: signUpErr } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: cleanName,
          },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });

      if (signUpErr) {
        setError(signUpErr.message || "Could not create your account.");
        setLoading(false);
        return;
      }

      if (data.user && !data.session) {
        setSuccess(
          "Account created! Please check your email to confirm your address. Once confirmed, an Art Director must approve and assign your workspace profile before you can sign in."
        );
      } else {
        setSuccess(
          "Account registered. Because DATAI2I is an invite-controlled workspace, an Art Director must approve and provision your role before you can enter the portal."
        );
      }
      setPassword("");
      setConfirm("");
    } catch {
      setError("Network error while creating your account.");
    } finally {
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
                Request Workspace Access
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-[#96ABC9]">
                Register your DATAI2I credentials. Your Art Director administrator will approve
                and assign your department access.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.08 }}
            >
              <FloatingField
                id="signup-name"
                label="Full Name"
                autoComplete="name"
                value={fullName}
                onChange={setFullName}
                disabled={loading}
                required
                icon={<User className="h-4 w-4" />}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.14 }}
            >
              <FloatingField
                id="signup-email"
                label="Work Email"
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
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.2 }}
            >
              <FloatingField
                id="signup-password"
                label="Password (min 8 chars)"
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
                disabled={loading}
                required
                minLength={8}
                allowPasswordToggle
                icon={<Lock className="h-4 w-4" />}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.25 }}
            >
              <FloatingField
                id="signup-confirm"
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

            <button
              type="submit"
              disabled={loading}
              className="group flex h-12 w-full items-center justify-between rounded-xl bg-gradient-to-r from-[#2D6FB8] via-[#4978B6] to-[#5DA5E5] px-4 text-sm font-semibold text-white shadow-[0_10px_28px_-10px_rgba(93,165,229,0.65)] ring-1 ring-inset ring-white/25 transition-all hover:shadow-[0_14px_34px_-8px_rgba(93,165,229,0.85)] hover:brightness-110 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              <span>{loading ? "Creating account..." : "Create Account"}</span>
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              )}
            </button>

            <p className="pt-1 text-center text-[11px] text-[#96ABC9]">
              Already approved?{" "}
              <Link
                href="/login"
                className="font-medium text-[#8AC4FF] transition-colors hover:text-white hover:underline"
              >
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </motion.div>
  );
}
