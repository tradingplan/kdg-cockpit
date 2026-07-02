export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { decrypt } from "@/lib/crypto";
import { getObsidianPrompts } from "@/lib/obsidian";
import { ProjectTabs } from "@/components/projects/project-tabs";
import { ProjectFormDialog } from "@/components/projects/project-form-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Pencil } from "lucide-react";

const STATUS_LABEL: Record<string, string> = { active: "Ativo", inactive: "Inativo", archived: "Arquivado" };

export default async function ProjectDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const project = await prisma.project.findUnique({
    where: { slug },
    include: {
      clientRef: true,
      members: { include: { person: true } },
      credentials: { orderBy: { label: "asc" } },
      links: { orderBy: { category: "asc" } },
      prompts: {
        include: {
          prompt: {
            include: {
              projects: {
                include: {
                  project: {
                    select: { id: true, name: true, color: true },
                  },
                },
              },
            },
          },
        },
      },
      events: {
        orderBy: { scheduledAt: "asc" },
        include: { project: { select: { id: true, name: true, color: true } } },
      },
      payments: {
        orderBy: { dueDate: "asc" },
      },
    },
  });

  if (!project) notFound();

  const [people, obsidianPrompts] = await Promise.all([
    prisma.person.findMany({ orderBy: { name: "asc" } }),
    getObsidianPrompts(project.clientRef?.slug || undefined),
  ]);

  const credentials = project.credentials.map((c) => ({
    ...c,
    password: decrypt(c.passwordEnc),
    passwordEnc: undefined as unknown as string,
  }));

  let prompts: any[] = [];
  let allPrompts: any[] = [];

  if (obsidianPrompts.length === 0 && !process.env.OBSIDIAN_VAULT_PATH) {
    const allRawPrompts = await prisma.prompt.findMany({
      orderBy: { title: "asc" },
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

    allPrompts = allRawPrompts.map((p) => ({
      ...p,
      tags: JSON.parse(p.tags) as string[],
      projects: p.projects.map((proj) => proj.project),
    }));

    prompts = allPrompts.filter((p) =>
      project.prompts.some((pp) => pp.promptId === p.id)
    );
  } else {
    const promptIds = obsidianPrompts.map((p) => p.id);
    const relations = await prisma.projectPrompt.findMany({
      where: { promptId: { in: promptIds } },
      include: {
        project: {
          select: { id: true, name: true, color: true },
        },
      },
    });

    const relationsByPromptId: Record<string, any[]> = {};
    relations.forEach((rel) => {
      if (!relationsByPromptId[rel.promptId]) {
        relationsByPromptId[rel.promptId] = [];
      }
      relationsByPromptId[rel.promptId].push(rel.project);
    });

    allPrompts = obsidianPrompts.map((p) => ({
      id: p.id,
      title: p.title,
      body: p.body,
      tags: p.tags,
      model: p.model,
      updatedAt: p.updatedAt.toISOString(),
      projects: (relationsByPromptId[p.id] || []) as { id: string; name: string; color: string }[],
    }));

    prompts = allPrompts.filter((p) =>
      p.projects.some((proj: { id: string }) => proj.id === project.id)
    );
  }

  const events = project.events.map((e) => ({
    ...e,
    scheduledAt: e.scheduledAt ? e.scheduledAt.toISOString() : null,
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
  }));

  const payments = project.payments.map((p) => ({
    ...p,
    dueDate: p.dueDate.toISOString(),
    paidAt: p.paidAt ? p.paidAt.toISOString() : null,
    createdAt: p.createdAt.toISOString(),
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-4 h-4 rounded-full shrink-0" style={{ background: project.color }} />
          <div className="min-w-0">
            <h1 className="text-2xl font-bold truncate">{project.name}</h1>
            {project.clientRef?.name && (
              <p className="text-sm text-muted-foreground">
                <Link href={`/dashboard/clients/${project.clientRef.slug}`} className="hover:underline font-medium hover:text-foreground">
                  {project.clientRef.name}
                </Link>
              </p>
            )}
          </div>
          <Badge variant={project.status === "active" ? "default" : "secondary"}>
            {STATUS_LABEL[project.status] ?? project.status}
          </Badge>
        </div>
        <ProjectFormDialog
          project={{
            ...project,
            description: project.description ?? undefined,
            clientId: project.clientId ?? undefined,
            paymentFreq: project.paymentFreq ?? undefined,
            paymentAmt: project.paymentAmt ?? undefined,
            paymentDay: project.paymentDay ?? undefined,
            gcalId: project.gcalId ?? undefined
          }}
          trigger={
            <Button variant="outline" size="sm">
              <Pencil className="h-4 w-4 mr-1" /> Editar
            </Button>
          }
        />
      </div>

      {project.description && (
        <p className="text-sm text-muted-foreground">{project.description}</p>
      )}

      <ProjectTabs
        project={project}
        credentials={credentials}
        links={project.links}
        members={project.members}
        people={people}
        prompts={prompts}
        allPrompts={allPrompts}
        events={events}
        payments={payments}
      />
    </div>
  );
}
