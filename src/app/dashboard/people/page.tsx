export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";
import { PersonFormDialog } from "@/components/people/person-form-dialog";

import { CSVImportDialog } from "@/components/people/csv-import-dialog";
import { PersonActions } from "@/components/people/person-actions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

function initials(name: string) {
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

export default async function PeoplePage() {
  const people = await prisma.person.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { projects: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Pessoas</h1>
        <div className="flex items-center gap-2">
          <CSVImportDialog />
          <PersonFormDialog />
        </div>
      </div>

      {people.length === 0 && (
        <p className="text-sm text-muted-foreground">Nenhuma pessoa ainda. Adiciona a primeira!</p>
      )}

      <div className="grid gap-2">
        {people.map((p) => (
          <div key={p.id} className="flex items-center gap-4 rounded-lg border px-4 py-3">
            <Avatar className="h-9 w-9 shrink-0">
              <AvatarFallback className="text-xs font-medium">{initials(p.name)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm">{p.name}</p>
              <p className="text-xs text-muted-foreground truncate">
                {[p.email, p.phone].filter(Boolean).join(" · ")}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {p.role && <Badge variant="outline" className="text-xs">{p.role}</Badge>}
              <span className="text-xs text-muted-foreground">{p._count.projects} projeto{p._count.projects !== 1 ? "s" : ""}</span>
              <PersonActions person={p} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
