import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const schema = z.object({
  amount: z.number().positive().optional(),
  currency: z.string().optional(),
  dueDate: z.string().datetime({ offset: true }).or(z.string().date()).optional(),
  paidAt: z.string().datetime({ offset: true }).or(z.string().date()).nullable().optional(),
  status: z.enum(["pending", "paid", "overdue"]).optional(),
  notes: z.string().nullable().optional(),
});

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { data } = parsed;

  // Retrieve current payment state with project configuration
  const existingPayment = await prisma.payment.findUnique({
    where: { id },
    include: { project: true },
  });

  if (!existingPayment) {
    return NextResponse.json({ error: "Pagamento não encontrado" }, { status: 404 });
  }

  const payment = await prisma.payment.update({
    where: { id },
    data: {
      ...(data.amount !== undefined && { amount: data.amount }),
      ...(data.currency !== undefined && { currency: data.currency }),
      ...(data.dueDate !== undefined && { dueDate: new Date(data.dueDate) }),
      ...(data.paidAt !== undefined && { paidAt: data.paidAt ? new Date(data.paidAt) : null }),
      ...(data.status !== undefined && { status: data.status }),
      ...(data.notes !== undefined && { notes: data.notes }),
    },
    include: { project: { select: { id: true, name: true, color: true } } },
  });

  // Generate next payment if marked as paid now
  if (data.status === "paid" && existingPayment.status !== "paid") {
    // Vincular e pagar automaticamente as horas em aberto mais antigas
    const pendingLogs = await prisma.timeLog.findMany({
      where: {
        projectId: existingPayment.projectId,
        status: "pending",
        endTime: { not: null },
      },
      orderBy: { startTime: "asc" },
    });

    let remainingPaid = payment.amount;
    for (const log of pendingLogs) {
      const logValue = ((log.durationSec || 0) / 3600) * (log.hourlyRate || 0);
      if (remainingPaid >= logValue - 1.0) {
        await prisma.timeLog.update({
          where: { id: log.id },
          data: { status: "billed" },
        });
        remainingPaid -= logValue;
      } else {
        if (remainingPaid > 0 && remainingPaid >= logValue * 0.5) {
          await prisma.timeLog.update({
            where: { id: log.id },
            data: { status: "billed" },
          });
        }
        break;
      }
    }

    const project = existingPayment.project;
    const freq = project.paymentFreq; // 'mensal', 'quinzenal', 'semanal', 'pontual'
    
    if (freq && freq !== "pontual" && project.paymentAmt) {
      const nextDueDate = new Date(existingPayment.dueDate);
      
      if (freq === "mensal") {
        nextDueDate.setMonth(nextDueDate.getMonth() + 1);
        if (project.paymentDay) {
          nextDueDate.setDate(project.paymentDay);
        }
      } else if (freq === "anual") {
        nextDueDate.setFullYear(nextDueDate.getFullYear() + 1);
        if (project.paymentDay) {
          nextDueDate.setDate(project.paymentDay);
        }
      } else if (freq === "quinzenal") {
        nextDueDate.setDate(nextDueDate.getDate() + 15);
      } else if (freq === "semanal") {
        nextDueDate.setDate(nextDueDate.getDate() + 7);
      }


      // Check if a payment for this project and due date already exists to prevent duplicate runs
      const nextExists = await prisma.payment.findFirst({
        where: {
          projectId: project.id,
          dueDate: nextDueDate,
        },
      });

      if (!nextExists) {
        // Create next recurring payment
        await prisma.payment.create({
          data: {
            projectId: project.id,
            amount: project.paymentAmt,
            currency: existingPayment.currency,
            dueDate: nextDueDate,
            status: "pending",
            notes: `Parcela seguinte gerada automaticamente (${freq})`,
          },
        });

        // Update project nextPayment
        await prisma.project.update({
          where: { id: project.id },
          data: { nextPayment: nextDueDate },
        });
      }
    }
  }

  return NextResponse.json(payment);
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.payment.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
}
