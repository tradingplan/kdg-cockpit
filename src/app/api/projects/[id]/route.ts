import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  status: z.string().optional(),
  color: z.string().optional(),
  clientId: z.string().optional(), // Link to new client
  paymentFreq: z.string().optional().nullable(),
  paymentAmt: z.number().optional().nullable(),
  paymentDay: z.number().int().optional().nullable(),
  gcalId: z.string().optional().nullable(),
  hourlyRate: z.number().optional().nullable(),
});

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      members: { include: { person: true } },
      clientRef: { select: { id: true, name: true, slug: true } },
      credentials: true,
      links: true,
    },
  });
  if (!project) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  
  return NextResponse.json({
    ...project,
    client: project.clientRef, // Mapped for backward compatibility
  });
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const project = await prisma.project.update({
    where: { id },
    data: parsed.data,
    include: {
      clientRef: { select: { id: true, name: true, slug: true } },
    },
  });

  return NextResponse.json({
    ...project,
    client: project.clientRef,
  });
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.project.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
}
