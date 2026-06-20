import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const schema = z.object({
  projectId: z.string().min(1),
  amount: z.number().positive(),
  currency: z.string().default("BRL"),
  dueDate: z.string().datetime({ offset: true }).or(z.string().date()),
  notes: z.string().optional(),
});

export async function GET() {
  const payments = await prisma.payment.findMany({
    orderBy: { dueDate: "asc" },
    include: { project: { select: { id: true, name: true, color: true } } },
  });
  return NextResponse.json(payments);
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { data } = parsed;
  const payment = await prisma.payment.create({
    data: {
      projectId: data.projectId,
      amount: data.amount,
      currency: data.currency,
      dueDate: new Date(data.dueDate),
      notes: data.notes || null,
      status: "pending",
    },
    include: { project: { select: { id: true, name: true, color: true } } },
  });
  return NextResponse.json(payment, { status: 201 });
}
