import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { z } from "zod";

const linkSchema = z.object({
  label: z.string().min(1),
  url: z.string().url(),
  category: z.enum(["cloud", "repository"]).default("cloud"),
});

export async function GET() {
  try {
    const links = await prisma.systemLink.findMany({
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json(links);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = linkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
    }

    const newLink = await prisma.systemLink.create({
      data: {
        label: parsed.data.label,
        url: parsed.data.url,
        category: parsed.data.category,
      },
    });

    return NextResponse.json(newLink, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
