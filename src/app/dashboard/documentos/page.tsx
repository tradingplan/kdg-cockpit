export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";
import { getObsidianDocuments } from "@/lib/obsidian";
import { DocumentosClient } from "@/components/documentos/documentos-client";

export default async function DocumentosPage() {
  const [documents, clients] = await Promise.all([
    getObsidianDocuments(),
    prisma.client.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]);

  return <DocumentosClient initialDocuments={documents} clients={clients} />;
}
