export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { decrypt } from "@/lib/crypto";
import { ClientTabs } from "@/components/clients/client-tabs";
import { OpenLinkButton } from "@/components/obsidian/open-link-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { ChevronLeft, Building2, FolderOpen } from "lucide-react";
import { cn } from "@/lib/utils";

export default async function ClientDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const client = await prisma.client.findUnique({
    where: { slug },
    include: {
      credentials: { orderBy: { label: "asc" } },
      representatives: {
        include: {
          person: true,
        },
      },
      projects: {
        include: {
          credentials: { orderBy: { label: "asc" } },
          links: { orderBy: { category: "asc" } },
          events: { orderBy: { scheduledAt: "asc" } },
          payments: { orderBy: { dueDate: "asc" } },
        },
      },
      links: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!client) notFound();

  const [dbPrompts, people] = await Promise.all([
    prisma.prompt.findMany({
      where: {
        projects: {
          some: {
            project: {
              clientId: client.id,
            },
          },
        },
      },
      include: {
        projects: {
          include: {
            project: {
              select: {
                id: true,
                name: true,
                color: true,
              },
            },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.person.findMany({ orderBy: { name: "asc" } }),
  ]);


  // Decrypt passwords of all aggregated credentials
  const decryptedProjects = client.projects.map((proj) => ({
    ...proj,
    credentials: proj.credentials.map((c) => {
      let password = "";
      try {
        password = decrypt(c.passwordEnc);
      } catch (err) {
        console.error(`Failed to decrypt password for credential ${c.id}:`, err);
      }
      return {
        ...c,
        password,
      };
    }),
    links: proj.links.map((l) => ({ ...l, tags: JSON.parse(l.tags) as string[] })),
  }));

  // Decrypt passwords of all client-level credentials
  const decryptedCredentials = client.credentials.map((c) => {
    let password = "";
    try {
      password = decrypt(c.passwordEnc);
    } catch (err) {
      console.error(`Failed to decrypt password for client credential ${c.id}:`, err);
    }
    return {
      ...c,
      password,
    };
  });

  const mappedClient = {
    ...client,
    credentials: decryptedCredentials,
    projects: decryptedProjects,
    links: client.links.map((l) => ({ ...l, tags: JSON.parse(l.tags) as string[] })),
  };

  const prompts = dbPrompts.map((p) => ({
    id: p.id,
    title: p.title,
    body: p.body,
    tags: JSON.parse(p.tags) as string[],
    model: p.model,
    updatedAt: p.updatedAt.toISOString(),
    projects: p.projects.map((pp) => ({
      id: pp.project.id,
      name: pp.project.name,
      color: pp.project.color,
    })),
  }));


  const vaultFolderId = process.env.GOOGLE_DRIVE_VAULT_FOLDER_ID;
  const driveLink = vaultFolderId ? `https://drive.google.com/drive/folders/${vaultFolderId}` : null;

  return (
    <div className="space-y-6">
      {/* Breadcrumbs & Navigation */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/dashboard/clients" className="hover:text-foreground transition-colors flex items-center gap-1">
          <ChevronLeft className="h-4 w-4" /> Clientes
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium">{client.name}</span>
      </div>

      {/* Header Info */}
      <div className="flex items-center justify-between flex-wrap gap-4 border-b border-border/40 pb-5">
        <div className="flex items-center gap-3">
          {client.logoUrl ? (
            <div className="h-12 w-12 rounded-xl overflow-hidden border border-border/40 bg-background flex items-center justify-center shrink-0 shadow-sm">
              <img src={client.logoUrl} alt={client.name} className="h-full w-full object-cover" />
            </div>
          ) : (
            <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Building2 className="h-6 w-6" />
            </div>
          )}
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">{client.name}</h1>
              <Badge variant={client.status === "active" ? "default" : "secondary"}>
                {client.status === "active" ? "Ativo" : client.status === "inactive" ? "Inativo" : "Arquivado"}
              </Badge>
            </div>
            <p className="text-xs font-mono text-muted-foreground mt-1">Slug: {client.slug}</p>
          </div>
        </div>
        {driveLink && (
          <OpenLinkButton href={driveLink} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}>
            <FolderOpen className="h-4 w-4" /> Abrir vault no Drive
          </OpenLinkButton>
        )}
      </div>

      {/* Main Tabs Area */}
      <ClientTabs
        client={mappedClient}
        prompts={prompts}
        driveLink={driveLink}
        people={people}
      />
    </div>
  );
}
