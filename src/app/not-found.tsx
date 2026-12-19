import Link from "next/link";
import { DataI2ILogo } from "@/components/brand/DataI2ILogo";

export default function NotFoundPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center px-4 py-12">
      <div className="circuit-border w-full max-w-md">
        <div className="circuit-border-inner space-y-5 p-8 text-center">
          <div className="flex justify-center">
            <DataI2ILogo />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8AC4FF]">
              404 · Signal Lost
            </p>
            <h1 className="font-display text-2xl font-bold text-[#EEF3FB]">
              This workspace isn&apos;t available
            </h1>
            <p className="text-xs text-[#96ABC9]">
              The requested workspace or project could not be found or is no longer active.
            </p>
          </div>
          <div className="pt-1">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-[#2D6FB8] via-[#4978B6] to-[#5DA5E5] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_8px_22px_-8px_rgba(93,165,229,0.65)] ring-1 ring-inset ring-white/25 transition-all hover:brightness-110"
            >
              Return to Workspace
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
