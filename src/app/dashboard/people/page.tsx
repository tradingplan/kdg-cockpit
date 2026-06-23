export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";
import { PersonFormDialog } from "@/components/people/person-form-dialog";
import { CSVImportDialog } from "@/components/people/csv-import-dialog";
import { PeopleList } from "@/components/people/people-list";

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

      {people.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma pessoa ainda. Adiciona a primeira!</p>
      ) : (
        <PeopleList people={people} />
      )}
    </div>
  );
}

