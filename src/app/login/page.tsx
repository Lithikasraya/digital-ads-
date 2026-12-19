import { redirect } from "next/navigation";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { getPortalPathForRole } from "@/lib/auth/guards";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { checkSupabaseReadiness } from "@/lib/supabase/readiness";
import { LoginForm } from "@/components/auth/LoginForm";

export default async function LoginPage() {
  const session = await getAuthenticatedSession();
  if (session) {
    redirect(getPortalPathForRole(session.user.roleKey));
  }

  const supabaseReady = isSupabaseConfigured();
  const readiness = supabaseReady ? await checkSupabaseReadiness() : null;

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center px-4 py-10 sm:px-8 lg:px-14">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 lg:grid-cols-12">
        {/* Left side leaves the glowing holographic hub completely unobstructed on desktop */}
        <div className="hidden lg:col-span-7 lg:flex lg:min-h-[70vh] lg:flex-col lg:justify-between">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#5DA5E5]/30 bg-[#050D1B]/55 px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#CDD5E3] backdrop-blur-md">
            <span className="animate-neon-pulse h-1.5 w-1.5 rounded-full bg-[#5DA5E5]" />
            Connected Omnichannel Ad Network
          </div>

          <div className="max-w-lg space-y-3 rounded-2xl border border-[#5DA5E5]/20 bg-[#050D1B]/45 p-5 backdrop-blur-md">
            <p className="font-display text-3xl font-bold leading-tight tracking-tight text-[#EEF3FB]">
              Real-time creative &amp; campaign intelligence.
            </p>
            <p className="text-sm leading-relaxed text-[#CDD5E3]/85">
              Unify AI visuals, web deployments, and paid acquisition funnels inside a single
              Role-Isolated Agency OS built for Art Directors and production teams.
            </p>
          </div>
        </div>

        {/* Right side: glassmorphic circuit-border login card */}
        <div className="flex w-full justify-center lg:col-span-5 lg:justify-end">
          <LoginForm previewMode={!supabaseReady} readiness={readiness} />
        </div>
      </div>
    </main>
  );
}
