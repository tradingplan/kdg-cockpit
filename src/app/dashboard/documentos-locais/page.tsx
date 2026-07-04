export const dynamic = "force-dynamic";

import path from "path";
import { HardDrive } from "lucide-react";
import { prisma } from "@/lib/db";
import { getLocalVaultDocuments } from "@/lib/local-vault";
import { LocalDocumentsClient } from "@/components/documentos/local-documents-client";

export default async function DocumentosLocaisPage() {
  const vaultPath = process.env.OBSIDIAN_VAULT_PATH || path.join(process.cwd(), "vault-kdg-cockpit");

  if (!vaultPath) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <HardDrive className="h-6 w-6 text-primary" /> Documentos Locais
        </h1>
        <div className="rounded-xl border border-border/60 bg-card p-10 flex flex-col items-center justify-center text-center gap-3 min-h-[40vh]">
          <HardDrive className="h-10 w-10 text-muted-foreground/50" />
          <div>
            <p className="font-medium text-foreground">Nenhum vault local configurado</p>
            <p className="text-sm text-muted-foreground mt-1 max-w-md">
              Essa visualização lê os documentos direto do seu disco e só funciona rodando o Cockpit localmente
              (<code className="text-xs bg-muted px-1 py-0.5 rounded">npm run dev</code>). Configure a variável{" "}
              <code className="text-xs bg-muted px-1 py-0.5 rounded">OBSIDIAN_VAULT_PATH</code> no seu <code className="text-xs bg-muted px-1 py-0.5 rounded">.env</code>{" "}
              apontando para a pasta do vault e reinicie o servidor.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const [documents, clients] = await Promise.all([
    getLocalVaultDocuments(),
    prisma.client.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]);

  const docs = documents.map((d) => ({
    ...d,
    updatedAt: d.updatedAt.toISOString(),
  }));

  return <LocalDocumentsClient initialDocuments={docs} clients={clients} />;
}
