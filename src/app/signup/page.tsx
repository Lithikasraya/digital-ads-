import { redirect } from "next/navigation";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { getPortalPathForRole } from "@/lib/auth/guards";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AuthHeroBlock } from "@/components/auth/AuthHeroBlock";
import { SignupForm } from "@/components/auth/SignupForm";

export default async function SignupPage() {
  const session = await getAuthenticatedSession();
  if (session) {
    redirect(getPortalPathForRole(session.user.roleKey));
  }

  return (
    <main className="flex min-h-screen w-full items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col items-center justify-center gap-10 md:flex-row md:items-center md:justify-between md:gap-12">
        <section className="flex w-full justify-start md:flex-1">
          <AuthHeroBlock
            badgeText="DATAI2I Onboarding"
            lines={["Join your creative", "& performance", "command team."]}
            description="Accounts require email confirmation and Art Director role provisioning to keep client campaigns and deliverables isolated and secure."
          />
        </section>

        <section className="flex w-full justify-center md:w-auto md:shrink-0 md:justify-end">
          <SignupForm supabaseReady={isSupabaseConfigured()} />
        </section>
      </div>
    </main>
  );
}
