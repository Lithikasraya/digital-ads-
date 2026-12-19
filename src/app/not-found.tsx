import Link from "next/link";
import { DataI2ILogo } from "@/components/brand/DataI2ILogo";
import { GlowCard } from "@/components/ui/glow-card";

export default function NotFoundPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center px-4 py-12">
      <GlowCard className="w-full max-w-md rounded-3xl p-8 text-center">
        <div className="space-y-5">
          <div className="flex justify-center">
            <DataI2ILogo />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8AC4FF]">
              404 · Not Found
            </p>
            <h1 className="font-display text-2xl font-bold text-[#E6EEF9]">
              This workspace isn&apos;t available
            </h1>
            <p className="text-xs text-[#8FA3BF]">
              The requested workspace or project could not be found or is no longer active.
            </p>
          </div>
          <div className="pt-1">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-[#4978B6] to-[#5DA5E5] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_0_24px_-6px_rgba(93,165,229,0.65)] ring-1 ring-inset ring-white/20 transition-all hover:brightness-110"
            >
              Return to Workspace
            </Link>
          </div>
        </div>
      </GlowCard>
    </main>
  );
}
