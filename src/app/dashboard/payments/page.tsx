export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";

import { PaymentsClient } from "@/components/payments/payments-client";

export default async function PaymentsPage() {
  const [payments, projects] = await Promise.all([
    prisma.payment.findMany({
      orderBy: { dueDate: "asc" },
      include: { project: { select: { id: true, name: true, color: true } } },
    }),
    prisma.project.findMany({
      where: { status: "active" },
      orderBy: { name: "asc" },
      select: { id: true, name: true, color: true, paymentAmt: true, paymentFreq: true },
    }),
  ]);

  return <PaymentsClient payments={payments} projects={projects} />;
}
