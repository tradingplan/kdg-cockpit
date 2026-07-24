import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { z } from "zod";

const linkSchema = z.object({
  label: z.string().min(1),
  url: z.string().url(),
  category: z.enum(["cloud", "repository", "other"]).default("cloud"),
  description: z.string().optional().nullable(),
  tags: z.array(z.string()).default([]),
  screenshot: z.string().optional().nullable(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id: clientId } = await params;

  try {
    const body = await req.json();
    const parsed = linkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
    }

    const client = await prisma.client.findUnique({
      where: { id: clientId },
    });
    if (!client) {
      return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 });
    }

    const newLink = await prisma.clientLink.create({
      data: {
        clientId,
        label: parsed.data.label,
        url: parsed.data.url,
        category: parsed.data.category,
        description: parsed.data.description || null,
        screenshot: parsed.data.screenshot || null,
        tags: JSON.stringify(parsed.data.tags),
      },
    });

    return NextResponse.json({
      ...newLink,
      tags: JSON.parse(newLink.tags) as string[],
    }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
