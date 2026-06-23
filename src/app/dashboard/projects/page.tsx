export const dynamic = "force-dynamic";

import Link from "next/link";
import { prisma } from "@/lib/db";

import { Badge } from "@/components/ui/badge";
import { ProjectFormDialog } from "@/components/projects/project-form-dialog";

const STATUS_LABEL: Record<string, string> = { active: "Ativo", inactive: "Inativo", archived: "Arquivado" };
const STATUS_VARIANT: Record<string, "default" | "secondary" | "outline"> = {
  active: "default",
  inactive: "secondary",
  archived: "outline",
};

export default async function ProjectsPage() {
  const projects = await prisma.project.findMany({
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { members: true, credentials: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Projetos</h1>
        <ProjectFormDialog />
      </div>

      {projects.length === 0 && (
        <p className="text-sm text-muted-foreground">Nenhum projeto ainda. Cria o primeiro!</p>
      )}

      <div className="grid gap-3">
        {projects.map((p) => (
          <Link
            key={p.id}
            href={`/dashboard/projects/${p.slug}`}
            className="flex items-center gap-4 rounded-lg border p-4 hover:bg-accent transition-colors"
          >
            <span className="w-3 h-3 rounded-full shrink-0" style={{ background: p.color }} />
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{p.name}</p>
              {p.clientName && (
                <p className="text-xs text-muted-foreground truncate">{p.clientName}</p>
              )}
            </div>
            <div className="flex items-center gap-3 shrink-0 text-xs text-muted-foreground">
              <span>{p._count.members} membros</span>
              <span>{p._count.credentials} creds</span>
              <Badge variant={STATUS_VARIANT[p.status] ?? "outline"}>
                {STATUS_LABEL[p.status] ?? p.status}
              </Badge>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
