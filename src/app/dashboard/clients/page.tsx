export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";
import { ClientsClient } from "@/components/clients/clients-client";

export default async function ClientsPage() {
  const [clients, people] = await Promise.all([
    prisma.client.findMany({
      orderBy: { name: "asc" },
      include: {
        projects: {
          select: { id: true, name: true, status: true },
        },
        representatives: {
          include: {
            person: {
              select: { id: true, name: true },
            },
          },
        },
      },
    }),
    prisma.person.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return <ClientsClient clients={clients} people={people} />;
}
