import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const createSchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/),
  description: z.string().optional(),
  status: z.string().default("active"),
  color: z.string().default("#6366f1"),
  clientId: z.string().min(1, "Obrigatório"),
  paymentFreq: z.string().optional(),
  paymentAmt: z.number().optional(),
  paymentDay: z.number().int().optional(),
  gcalId: z.string().optional().nullable(),
  hourlyRate: z.number().optional().nullable(),
});

export async function GET() {
  const projects = await prisma.project.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      members: { include: { person: true } },
      clientRef: { select: { id: true, name: true, slug: true } },
      _count: { select: { credentials: true, links: true } },
    },
  });

  return NextResponse.json(
    projects.map((p) => ({
      ...p,
      client: p.clientRef, // Map clientRef to client for backward compatibility in list views
    }))
  );
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const existing = await prisma.project.findUnique({ where: { slug: parsed.data.slug } });
  if (existing) return NextResponse.json({ error: "Slug já em uso" }, { status: 409 });

  const project = await prisma.project.create({ data: parsed.data });
  return NextResponse.json(project, { status: 201 });
}

export async function DELETE(req: Request) {
  try {
    const body = await req.json();
    const { ids } = z.object({ ids: z.array(z.string()) }).parse(body);

    await prisma.project.deleteMany({
      where: {
        id: { in: ids },
      },
    });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Erro na exclusão em massa de projetos:", error);
    return NextResponse.json({ error: "Erro ao apagar projetos selecionados" }, { status: 500 });
  }
}
