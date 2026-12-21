"use client";

import React, { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Briefcase, FolderKanban, Search } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { GlowCard } from "@/components/ui/glow-card";
import { CountUpStat, ScrollReveal } from "@/components/motion/MotionPrimitives";
import { ProjectTileCard } from "@/components/projects/ProjectTileCard";
import {
  LIVING_SPRING,
  TILE_STAGGER_CONTAINER,
  TILE_STAGGER_ITEM,
  VerticalTile,
} from "@/components/tiles/VerticalTile";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useWorkspaceSnapshot } from "@/lib/hooks/useWorkspaceSnapshot";
import { WorkspaceSnapshot } from "@/types/domain";

type TeamViewMode = "home" | "all" | "assigned";

export function TeamProjectsClient({
  initial,
  initialView = "home",
}: {
  initial: WorkspaceSnapshot;
  initialView?: TeamViewMode;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { snapshot, refresh } = useWorkspaceSnapshot(initial);
  const { currentUser, mode, projects, notifications } = snapshot;

  const viewParam = searchParams.get("view");
  const activeView: TeamViewMode =
    viewParam === "assigned"
      ? "assigned"
      : viewParam === "all" || viewParam === "projects"
      ? "all"
      : searchParams.toString() === ""
      ? "home"
      : initialView;

  function navigateView(next: TeamViewMode) {
    const url = next === "home" ? "/team" : `/team?view=${next}`;
    router.push(url, { scroll: false });
  }

  const [search, setSearch] = useState("");

  const assignedProjects = useMemo(
    () =>
      projects.filter(
        (p) =>
          p.ownerId === currentUser.id ||
          p.collaboratorIds.includes(currentUser.id)
      ),
    [projects, currentUser.id]
  );

  const displayedProjects = useMemo(() => {
    const source = activeView === "assigned" ? assignedProjects : projects;
    const q = search.trim().toLowerCase();
    if (!q) return source;
    return source.filter((p) => {
      const brand = (p.client?.businessName || p.title).toLowerCase();
      const owner = (p.owner?.fullName || "").toLowerCase();
      return brand.includes(q) || owner.includes(q) || p.title.toLowerCase().includes(q);
    });
  }, [activeView, assignedProjects, projects, search]);

  const isAssignedView = activeView === "assigned";
  const viewTitle = isAssignedView ? "Assigned Projects" : "All Projects";
  const viewSubtitle = isAssignedView
    ? "Projects where you hold production responsibility or collaborate."
    : "All published studio projects ready to monitor or take responsibility for.";

  return (
    <AppShell
      user={currentUser}
      mode={mode}
      initialNotifications={notifications}
      onRealtimeRefresh={refresh}
      onBack={activeView !== "home" ? () => navigateView("home") : undefined}
      backLabel="Home"
    >
      <AnimatePresence mode="wait">
        {activeView === "home" ? (
          <motion.div
            key="team-home"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.25 }}
            className="flex flex-1 flex-col items-center justify-center py-6"
          >
            <div className="mb-8 text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#5DA5E5]/35 bg-[#0B1830]/75 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#CDD5E3] shadow-[0_0_24px_rgba(93,165,229,0.22),inset_0_1px_0_rgba(205,213,227,0.18)] backdrop-blur-xl">
                <span className="animate-neon-pulse h-1.5 w-1.5 rounded-full bg-[#8AC4FF] shadow-[0_0_10px_rgba(138,196,255,0.9)]" />
                Team Studio
              </span>
              <h1 className="mt-3 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Choose a Workspace
              </h1>
              <p className="mt-1.5 text-xs text-muted-foreground sm:text-sm">
                Pick up available client briefs or jump right back into your active builds.
              </p>
            </div>

            <ScrollReveal className="mb-7 grid w-full max-w-xl grid-cols-3 gap-3">
              <GlowCard className="px-4 pb-0 pt-3.5 text-center">
                <p className="inline-flex items-center justify-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#8FA3BF]">
                  <span className="animate-neon-pulse h-1.5 w-1.5 rounded-full bg-[#CDD5E3]" />
                  Published
                </p>
                <p className="mt-1 pb-3 font-display text-2xl font-bold text-[#E6EEF9] drop-shadow-[0_0_12px_rgba(93,165,229,0.45)]">
                  <CountUpStat value={projects.length} />
                </p>
                <div className="stat-glow-line" />
              </GlowCard>
              <GlowCard className="px-4 pb-0 pt-3.5 text-center">
                <p className="inline-flex items-center justify-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#8FA3BF]">
                  <span className="animate-neon-pulse h-1.5 w-1.5 rounded-full bg-[#5DA5E5]" />
                  Assigned
                </p>
                <p className="mt-1 pb-3 font-display text-2xl font-bold text-[#8AC4FF] drop-shadow-[0_0_14px_rgba(93,165,229,0.65)]">
                  <CountUpStat value={assignedProjects.length} />
                </p>
                <div className="stat-glow-line" />
              </GlowCard>
              <GlowCard className="px-4 pb-0 pt-3.5 text-center">
                <p className="inline-flex items-center justify-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#8FA3BF]">
                  <span className="animate-neon-pulse h-1.5 w-1.5 rounded-full bg-[#795ACE]" />
                  Available
                </p>
                <p className="mt-1 pb-3 font-display text-2xl font-bold text-[#CBB8FF] drop-shadow-[0_0_14px_rgba(121,90,206,0.55)]">
                  <CountUpStat
                    value={projects.filter((p) => p.status === "available" && !p.ownerId).length}
                  />
                </p>
                <div className="stat-glow-line" />
              </GlowCard>
            </ScrollReveal>

            <motion.div
              variants={TILE_STAGGER_CONTAINER}
              initial="hidden"
              animate="show"
              className="grid w-full max-w-xl grid-cols-1 gap-6 sm:grid-cols-2"
            >
              <motion.div variants={TILE_STAGGER_ITEM}>
                <VerticalTile
                  layoutId="living-team-all"
                  onClick={() => navigateView("all")}
                  accent="indigo"
                  ariaLabel="Open All Projects"
                  topRight={<Badge variant="indigo">{projects.length} Total</Badge>}
                  visual={
                    <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-[#5DA5E5]/40 bg-surface/80 text-[#5DA5E5] shadow-md backdrop-blur-md dark:bg-[#050D1B]/70 dark:text-[#CDD5E3]">
                      <FolderKanban className="h-9 w-9" />
                    </div>
                  }
                  footer={
                    <div>
                      <h2 className="font-heading text-xl font-bold text-foreground">
                        All Projects
                      </h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Browse published briefs &amp; claim available work
                      </p>
                    </div>
                  }
                />
              </motion.div>

              <motion.div variants={TILE_STAGGER_ITEM}>
                <VerticalTile
                  layoutId="living-team-assigned"
                  onClick={() => navigateView("assigned")}
                  accent="lime"
                  ariaLabel="Open Assigned Projects"
                  topRight={<Badge variant="lime">{assignedProjects.length} Active</Badge>}
                  visual={
                    <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-[#8AC4FF]/60 bg-surface/80 text-[#050D1B] shadow-md backdrop-blur-md dark:bg-[#050D1B]/70 dark:text-[#8AC4FF]">
                      <Briefcase className="h-9 w-9" />
                    </div>
                  }
                  footer={
                    <div>
                      <h2 className="font-heading text-xl font-bold text-foreground">
                        Assigned Projects
                      </h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Your claimed production workspaces &amp; active tasks
                      </p>
                    </div>
                  }
                />
              </motion.div>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key={`team-${activeView}`}
            layoutId={isAssignedView ? "living-team-assigned" : "living-team-all"}
            transition={LIVING_SPRING}
            className="space-y-6"
          >
            {/* Header & Search */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
                    {viewTitle}
                  </h1>
                  <Badge variant={isAssignedView ? "lime" : "indigo"}>
                    {displayedProjects.length}
                  </Badge>
                </div>
                <p className="mt-0.5 text-sm text-muted-foreground">{viewSubtitle}</p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search brand or owner..."
                  className="h-9 rounded-full pl-9"
                />
              </div>
            </div>

            {displayedProjects.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-surface/50 p-10 text-center">
                <p className="font-heading text-base font-semibold text-foreground">
                  {search.trim()
                    ? "No matching projects"
                    : isAssignedView
                    ? "No assigned projects yet"
                    : "No published projects yet"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {search.trim()
                    ? "Clear your search query to see projects in this view."
                    : isAssignedView
                    ? "Open All Projects from Home and click Take Responsibility on an available brief."
                    : "Published projects created by the Art Director will appear here automatically."}
                </p>
              </div>
            ) : (
              <motion.div
                variants={TILE_STAGGER_CONTAINER}
                initial="hidden"
                animate="show"
                className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              >
                {displayedProjects.map((project) => (
                  <ProjectTileCard
                    key={`${activeView}-${project.id}`}
                    project={project}
                    layoutPrefix={activeView}
                  />
                ))}
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
