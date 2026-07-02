export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";
import { getObsidianPrompts } from "@/lib/obsidian";
import { PromptsClient } from "@/components/prompts/prompts-client";

export default async function PromptsPage() {
  const [obsidianPrompts, activeProjects, clients] = await Promise.all([
    getObsidianPrompts(),
    prisma.project.findMany({
      where: { status: "active" },
      orderBy: { name: "asc" },
      select: { id: true, name: true, color: true },
    }),
    prisma.client.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]);

  // Fallback to database prompts if Obsidian path is not configured
  if (obsidianPrompts.length === 0 && !process.env.OBSIDIAN_VAULT_PATH) {
    const dbPrompts = await prisma.prompt.findMany({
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
    });

    const prompts = dbPrompts.map((p) => ({
      ...p,
      tags: JSON.parse(p.tags) as string[],
      projects: p.projects.map((pp) => pp.project),
      clientSlug: null,
    }));

    return <PromptsClient prompts={prompts} projects={activeProjects} clients={clients} />;
  }

  // Get project relations for all Obsidian prompts
  const promptIds = obsidianPrompts.map((p) => p.id);
  const relations = await prisma.projectPrompt.findMany({
    where: { promptId: { in: promptIds } },
    include: {
      project: {
        select: { id: true, name: true, color: true },
      },
    },
  });

  // Group relations by promptId
  const relationsByPromptId: Record<string, any[]> = {};
  relations.forEach((rel) => {
    if (!relationsByPromptId[rel.promptId]) {
      relationsByPromptId[rel.promptId] = [];
    }
    relationsByPromptId[rel.promptId].push(rel.project);
  });

  // Map Obsidian prompts to the expected format
  const prompts = obsidianPrompts.map((p) => ({
    id: p.id,
    title: p.title,
    body: p.body,
    tags: p.tags,
    model: p.model,
    updatedAt: p.updatedAt.toISOString(),
    projects: relationsByPromptId[p.id] || [],
    clientSlug: p.clientSlug,
  }));

  return <PromptsClient prompts={prompts} projects={activeProjects} clients={clients} />;
}
