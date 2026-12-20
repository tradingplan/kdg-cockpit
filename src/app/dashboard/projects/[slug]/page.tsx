export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { decrypt } from "@/lib/crypto";
import { ProjectTabs } from "@/components/projects/project-tabs";
import { ProjectFormDialog } from "@/components/projects/project-form-dialog";
import { PrintButton } from "@/components/projects/print-button";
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

  const links = project.links.map((l) => ({ ...l, tags: JSON.parse(l.tags) as string[] }));

  const people = await prisma.person.findMany({ orderBy: { name: "asc" } });

  const credentials = project.credentials.map((c) => {
    let password = "";
    try {
      password = decrypt(c.passwordEnc);
    } catch (err) {
      console.error(`Failed to decrypt password for credential ${c.id}:`, err);
    }
    return {
      ...c,
      password,
      passwordEnc: undefined as unknown as string,
    };
  });

  const allRawPrompts = await prisma.prompt.findMany({
    where: {
      OR: [
        { isGlobal: true },
        { clientId: project.clientId }
      ]
    },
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


  const allPrompts = allRawPrompts.map((p) => ({
    ...p,
    tags: JSON.parse(p.tags) as string[],
    projects: p.projects.map((proj) => proj.project),
  }));

  const prompts = project.prompts.map((pp) => ({
    id: pp.prompt.id,
    title: pp.prompt.title,
    body: pp.prompt.body,
    tags: JSON.parse(pp.prompt.tags) as string[],
    model: pp.prompt.model,
    updatedAt: pp.prompt.updatedAt.toISOString(),
    projects: pp.prompt.projects.map((proj) => proj.project),
  }));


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
        <div className="flex items-center gap-2 print:hidden">
          <PrintButton />
          <ProjectFormDialog
            project={{
              ...project,
              description: project.description ?? undefined,
              clientId: project.clientId ?? undefined,
              paymentFreq: project.paymentFreq ?? undefined,
              paymentAmt: project.paymentAmt ?? undefined,
              paymentDay: project.paymentDay ?? undefined,
              gcalId: project.gcalId ?? undefined,
              hourlyRate: project.hourlyRate ?? undefined
            }}
            trigger={
              <Button variant="outline" size="sm">
                <Pencil className="h-4 w-4 mr-1" /> Editar
              </Button>
            }
          />
        </div>
      </div>

      {project.description && (
        <p className="text-sm text-muted-foreground">{project.description}</p>
      )}

      <ProjectTabs
        project={project}
        credentials={credentials}
        links={links}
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
