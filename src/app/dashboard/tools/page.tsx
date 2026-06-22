import { prisma } from "@/lib/db";
import { ToolsClient } from "@/components/tools/tools-client";

export const dynamic = "force-dynamic";

export default async function ToolsPage() {
  const rawTools = await prisma.tool.findMany({
    orderBy: { updatedAt: "desc" },
  });

  const tools = rawTools.map((t) => ({
    ...t,
    tags: JSON.parse(t.tags) as string[],
  }));

  return <ToolsClient tools={tools} />;
}
