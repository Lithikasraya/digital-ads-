import { redirect } from "next/navigation";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { getPortalPathForRole } from "@/lib/auth/guards";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { checkSupabaseReadiness } from "@/lib/supabase/readiness";
import { AuthHeroBlock } from "@/components/auth/AuthHeroBlock";
import { LoginForm } from "@/components/auth/LoginForm";

export default async function LoginPage() {
  const session = await getAuthenticatedSession();
  if (session) {
    redirect(getPortalPathForRole(session.user.roleKey));
  }

  const supabaseReady = isSupabaseConfigured();
  const readiness = supabaseReady ? await checkSupabaseReadiness() : null;

  return (
    <main className="flex min-h-screen w-full items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col items-center justify-center gap-10 md:flex-row md:items-center md:justify-between md:gap-12">
        {/* Left column: single compact brand block so the animated hub stays clearly visible beside it */}
        <section className="flex w-full justify-start md:flex-1">
          <AuthHeroBlock
            badgeText="Connected Omnichannel Ad Network"
            lines={["Real-time creative", "& campaign", "intelligence."]}
            description="Unify AI visuals, web deployments, and paid acquisition funnels inside a single Agency OS built for Art Directors and production teams."
          />
        </section>

        {/* Right column: vertically centered login card */}
        <section className="flex w-full justify-center md:w-auto md:shrink-0 md:justify-end">
          <LoginForm previewMode={!supabaseReady} readiness={readiness} />
        </section>
      </div>
    </main>
  );
}
