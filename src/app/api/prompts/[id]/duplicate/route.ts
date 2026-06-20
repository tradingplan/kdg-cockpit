import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const original = await prisma.prompt.findUnique({
      where: { id },
    });

    if (!original) {
      return NextResponse.json({ error: "Prompt não encontrado" }, { status: 404 });
    }

    const duplicate = await prisma.prompt.create({
      data: {
        title: `${original.title} (Cópia)`,
        body: original.body,
        tags: original.tags,
        model: original.model,
      },
    });

    return NextResponse.json({
      ...duplicate,
      tags: JSON.parse(duplicate.tags) as string[],
    }, { status: 201 });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Erro desconhecido";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
