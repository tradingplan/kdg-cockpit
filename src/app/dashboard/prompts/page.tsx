export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";

import { PromptsClient } from "@/components/prompts/prompts-client";

export default async function PromptsPage() {
  const [rawPrompts, projects] = await Promise.all([
    prisma.prompt.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        projects: {
          include: {
            project: {
              select: { id: true, name: true, color: true },
            },
          },
        },
      },
    }),
    prisma.project.findMany({
      where: { status: "active" },
      orderBy: { name: "asc" },
      select: { id: true, name: true, color: true },
    }),
  ]);

  const prompts = rawPrompts.map((p) => ({
    ...p,
    tags: JSON.parse(p.tags) as string[],
    projects: p.projects.map((pp) => pp.project),
  }));

  return <PromptsClient prompts={prompts} projects={projects} />;
}
