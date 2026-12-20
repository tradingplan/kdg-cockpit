export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { InvoiceView, type InvoiceLog } from "@/components/projects/invoice-view";

type SearchParams = {
  scope?: string;
  from?: string;
  to?: string;
};

export default async function ProjectInvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { slug } = await params;
  const query = await searchParams;

  const scope: "pending" | "all" | "billed" =
    query.scope === "all" || query.scope === "billed" ? query.scope : "pending";
  const from = query.from || "";
  const to = query.to || "";

  const [project, companyNameSetting, companyLogoSetting] = await Promise.all([
    prisma.project.findUnique({
      where: { slug },
      include: {
        clientRef: true,
        timeLogs: {
          where: {
            endTime: { not: null },
            ...(scope !== "all" ? { status: scope } : {}),
            ...(from || to
              ? {
                  startTime: {
                    ...(from ? { gte: new Date(`${from}T00:00:00`) } : {}),
                    ...(to ? { lte: new Date(`${to}T23:59:59.999`) } : {}),
                  },
                }
              : {}),
          },
          orderBy: { startTime: "asc" },
        },
      },
    }),
    prisma.systemSetting.findUnique({ where: { key: "companyName" } }),
    prisma.systemSetting.findUnique({ where: { key: "companyLogo" } }),
  ]);

  if (!project) notFound();

  const companyName = companyNameSetting?.value || "KDG Labs";
  const companyLogo = companyLogoSetting?.value || undefined;

  const logs: InvoiceLog[] = project.timeLogs.map((l) => ({
    id: l.id,
    description: l.description,
    startTime: l.startTime.toISOString(),
    endTime: l.endTime!.toISOString(),
    durationSec: l.durationSec ?? 0,
    hourlyRate: l.hourlyRate ?? project.hourlyRate ?? 0,
    status: l.status,
  }));

  return (
    <InvoiceView
      companyName={companyName}
      companyLogo={companyLogo}
      project={{
        name: project.name,
        slug: project.slug,
        description: project.description,
        hourlyRate: project.hourlyRate,
      }}
      client={
        project.clientRef
          ? {
              name: project.clientRef.name,
              document: project.clientRef.document,
              email: project.clientRef.email,
              phone: project.clientRef.phone,
              address: project.clientRef.address,
            }
          : null
      }
      logs={logs}
      initialScope={scope}
      initialFrom={from}
      initialTo={to}
    />
  );
}
