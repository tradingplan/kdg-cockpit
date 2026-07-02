export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";
import { PromptsClient } from "@/components/prompts/prompts-client";

export default async function PromptsPage() {
  const [dbPrompts, activeProjects, clients] = await Promise.all([
    prisma.prompt.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        client: { select: { slug: true } },
        projects: {
          include: {
            project: { select: { id: true, name: true, color: true, clientRef: { select: { slug: true } } } },
          },
        },
      },
    }),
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

  const prompts = dbPrompts.map((p) => ({
    ...p,
    tags: JSON.parse(p.tags) as string[],
    projects: p.projects.map((pp) => ({ id: pp.project.id, name: pp.project.name, color: pp.project.color })),
    clientSlug: p.client?.slug ?? p.projects[0]?.project.clientRef?.slug ?? null,
  }));

  return <PromptsClient prompts={prompts} projects={activeProjects} clients={clients} />;
}
