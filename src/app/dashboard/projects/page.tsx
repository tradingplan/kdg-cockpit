export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";
import { ProjectFormDialog } from "@/components/projects/project-form-dialog";
import { CSVImportDialog } from "@/components/projects/csv-import-dialog";
import { ProjectsList } from "@/components/projects/projects-list";

export default async function ProjectsPage() {
  const projects = await prisma.project.findMany({
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      color: true,
      status: true,
      clientPersonId: true,
      client: { select: { id: true, name: true } },
      paymentFreq: true,
      paymentAmt: true,
      _count: { select: { members: true, credentials: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Projetos</h1>
        <div className="flex items-center gap-2">
          <CSVImportDialog />
          <ProjectFormDialog />
        </div>
      </div>

      {projects.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum projeto ainda. Cria o primeiro!</p>
      ) : (
        <ProjectsList projects={projects} />
      )}
    </div>
  );
}

