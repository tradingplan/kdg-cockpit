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

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string; linkId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id: clientId, linkId } = await params;

  try {
    const body = await req.json();
    const parsed = linkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
    }

    const link = await prisma.clientLink.findUnique({
      where: { id: linkId },
    });
    if (!link || link.clientId !== clientId) {
      return NextResponse.json({ error: "Link não encontrado" }, { status: 404 });
    }

    const updatedLink = await prisma.clientLink.update({
      where: { id: linkId },
      data: {
        label: parsed.data.label,
        url: parsed.data.url,
        category: parsed.data.category,
        description: parsed.data.description || null,
        screenshot: parsed.data.screenshot || null,
        tags: JSON.stringify(parsed.data.tags),
      },
    });

    return NextResponse.json({
      ...updatedLink,
      tags: JSON.parse(updatedLink.tags) as string[],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string; linkId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id: clientId, linkId } = await params;

  try {
    const link = await prisma.clientLink.findUnique({
      where: { id: linkId },
    });
    if (!link || link.clientId !== clientId) {
      return NextResponse.json({ error: "Link não encontrado" }, { status: 404 });
    }

    await prisma.clientLink.delete({
      where: { id: linkId },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
