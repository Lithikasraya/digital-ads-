import { redirect } from "next/navigation";
import { getAuthenticatedSession } from "@/lib/auth/session";
import { getPortalPathForRole } from "@/lib/auth/guards";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SignupForm } from "@/components/auth/SignupForm";

export default async function SignupPage() {
  const session = await getAuthenticatedSession();
  if (session) {
    redirect(getPortalPathForRole(session.user.roleKey));
  }

  return (
    <main className="flex min-h-screen w-full items-center justify-center px-5 py-10 md:justify-end md:px-10 lg:px-16 xl:px-24">
      <SignupForm supabaseReady={isSupabaseConfigured()} />
    </main>
  );
}
