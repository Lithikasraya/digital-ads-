import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "./globals.css";
import { AppProviders } from "@/components/providers/AppProviders";
import { BackgroundScene } from "@/components/layout/BackgroundScene";

export const metadata: Metadata = {
  title: "DATAI2I — Ad Intelligence & Agency Operating System",
  description:
    "Connected, real-time digital ads platform for creative production, holographic analytics, approvals, and campaign execution.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className="dark h-full antialiased">
      <body className="relative min-h-full text-foreground selection:bg-[#5DA5E5]/30 selection:text-white">
        <BackgroundScene />
        <div className="relative z-10 min-h-screen">
          <AppProviders>{children}</AppProviders>
        </div>
      </body>
    </html>
  );
}
