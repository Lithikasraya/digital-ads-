import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { getPortalPathForRole } from "@/lib/auth/guards";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { checkSupabaseReadiness } from "@/lib/supabase/readiness";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Login — Digital Ads",
};

export default async function LoginPage() {
  const session = await getAuthenticatedSession();
  if (session) {
    redirect(getPortalPathForRole(session.user.roleKey));
  }

  const supabaseReady = isSupabaseConfigured();
  const readiness = supabaseReady ? await checkSupabaseReadiness() : null;

  return (
    <main className="flex min-h-screen w-full items-center justify-center px-5 py-10 md:justify-end md:px-10 lg:px-16 xl:px-24">
      <LoginForm previewMode={!supabaseReady} readiness={readiness} />
    </main>
  );
}
