export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";
import { PromptsClient } from "@/components/prompts/prompts-client";

export default async function PromptsPage() {
  const dbPrompts = await prisma.prompt.findMany({
    where: { isGlobal: true },
    orderBy: { updatedAt: "desc" },
  });

  const prompts = dbPrompts.map((p) => ({
    id: p.id,
    title: p.title,
    body: p.body,
    tags: JSON.parse(p.tags) as string[],
    model: p.model,
    folder: p.folder,
    updatedAt: p.updatedAt,
  }));

  return <PromptsClient prompts={prompts} />;
}
