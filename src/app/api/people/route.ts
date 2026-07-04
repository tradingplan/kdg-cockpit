import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const schema = z.object({
  name: z.string().min(1, "Obrigatório"),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  phone: z.string().optional(),
  role: z.string().optional(),
  notes: z.string().optional(),
  avatarUrl: z.string().optional().nullable(),
});

export async function GET() {
  const people = await prisma.person.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { projects: true } } },
  });
  return NextResponse.json(people);
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { data } = parsed;
  const person = await prisma.person.create({
    data: {
      name: data.name,
      email: data.email || null,
      phone: data.phone || null,
      role: data.role || null,
      notes: data.notes || null,
      avatarUrl: data.avatarUrl || null,
    },
  });
  return NextResponse.json(person, { status: 201 });
}

export async function DELETE(req: Request) {
  try {
    const body = await req.json();
    const { ids } = z.object({ ids: z.array(z.string()) }).parse(body);

    await prisma.person.deleteMany({
      where: {
        id: { in: ids },
      },
    });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Erro na exclusão em massa de pessoas:", error);
    return NextResponse.json({ error: "Erro ao apagar pessoas selecionadas" }, { status: 500 });
  }
}

