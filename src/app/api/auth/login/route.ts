import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPreviewDb, emitPreviewChange } from "@/lib/data/preview-store";
import { signSessionToken, verifyPassword } from "@/lib/auth/crypto";
import { PREVIEW_COOKIE_NAME } from "@/lib/auth/session";
import { getPortalPathForRole } from "@/lib/auth/guards";
import { RoleKey } from "@/types/domain";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json({ error: "Supabase client unavailable." }, { status: 500 });
      }

      const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authErr || !authData.user) {
        const msg = authErr?.message?.toLowerCase() ?? "";
        const errorText = msg.includes("email not confirmed")
          ? "Your email address has not been confirmed yet. Please confirm it in Supabase Auth."
          : msg.includes("invalid login credentials")
          ? "Invalid email or password."
          : authErr?.message || "Invalid email or password.";
        return NextResponse.json({ error: errorText }, { status: 401 });
      }

      const { data: profile, error: profileErr } = await supabase
        .from("profiles")
        .select("id, email, full_name, role_key, department_key, is_approved, is_active")
        .eq("id", authData.user.id)
        .maybeSingle();

      if (profileErr) {
        console.error("[auth/login] Profile lookup error:", {
          code: profileErr.code,
          message: profileErr.message,
          userId: authData.user.id,
        });
        await supabase.auth.signOut();
        if (profileErr.code === "42501") {
          return NextResponse.json(
            {
              error:
                "Database permission denied while reading your profile (42501). Run supabase/migrations/0007_incremental_safe_setup.sql in the Supabase SQL Editor to apply GRANTs and RLS policies.",
            },
            { status: 500 }
          );
        }
        if (profileErr.code === "PGRST205") {
          return NextResponse.json(
            {
              error:
                "The profiles table is missing in Supabase (PGRST205). Run supabase/migrations/0007_incremental_safe_setup.sql in the Supabase SQL Editor.",
            },
            { status: 500 }
          );
        }
        if (profileErr.code === "42703") {
          return NextResponse.json(
            {
              error: `The profiles table is missing a required column (${profileErr.message}). Run supabase/migrations/0007_incremental_safe_setup.sql.`,
            },
            { status: 500 }
          );
        }
        return NextResponse.json(
          {
            error: `Profile lookup failed (${profileErr.code || "error"}): ${profileErr.message}`,
          },
          { status: 500 }
        );
      }

      if (!profile) {
        await supabase.auth.signOut();
        return NextResponse.json(
          { error: "Account profile not provisioned. Contact your Art Director administrator." },
          { status: 403 }
        );
      }

      if (!profile.is_approved) {
        await supabase.auth.signOut();
        return NextResponse.json(
          { error: "Your email has not been approved by the Art Director." },
          { status: 403 }
        );
      }

      if (!profile.is_active) {
        await supabase.auth.signOut();
        return NextResponse.json(
          { error: "Your account has been deactivated. Contact your Art Director." },
          { status: 403 }
        );
      }

      const normalizedRole: RoleKey | null =
        profile.role_key === "art_director" || profile.role_key === "sme"
          ? "art_director"
          : profile.role_key === "team_member"
          ? "team_member"
          : null;

      if (!normalizedRole) {
        await supabase.auth.signOut();
        return NextResponse.json(
          { error: "This portal is restricted to Art Directors and Team Members." },
          { status: 403 }
        );
      }

      // Optional audit timestamp update — do not block login if column isn't added yet
      const { error: loginStampErr } = await supabase
        .from("profiles")
        .update({ last_login_at: new Date().toISOString() })
        .eq("id", profile.id);
      if (
        loginStampErr &&
        loginStampErr.code !== "42703" &&
        loginStampErr.code !== "PGRST204"
      ) {
        console.warn("[auth/login] Could not update last_login_at:", loginStampErr.message);
      }

      const redirectTo = getPortalPathForRole(normalizedRole);
      return NextResponse.json({
        redirectTo,
        roleKey: normalizedRole,
        departmentKey: profile.department_key ?? null,
      });
    }

    // Development Preview Mode (server-validated against preview database)
    const db = getPreviewDb();
    const profile = db.profiles.find((p) => p.email.toLowerCase() === email);
    if (!profile) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const storedHash = db.passwords[profile.id];
    if (!storedHash || !verifyPassword(password, storedHash)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (!profile.isApproved) {
      return NextResponse.json(
        { error: "Your account is awaiting SME approval." },
        { status: 403 }
      );
    }

    if (!profile.isActive) {
      return NextResponse.json(
        { error: "Your account has been deactivated by the SME administrator." },
        { status: 403 }
      );
    }

    profile.lastLoginAt = new Date().toISOString();
    profile.updatedAt = profile.lastLoginAt;
    emitPreviewChange("user_login");

    const token = signSessionToken({
      userId: profile.id,
      email: profile.email,
      roleKey: profile.roleKey,
      exp: Date.now() + 7 * 86_400_000,
    });

    const redirectTo = getPortalPathForRole(profile.roleKey);
    const response = NextResponse.json({ redirectTo, roleKey: profile.roleKey });
    response.cookies.set(PREVIEW_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 86_400,
    });
    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Authentication failed" },
      { status: 500 }
    );
  }
}

