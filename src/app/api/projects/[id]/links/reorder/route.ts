import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { id: projectId } = await params;

  try {
    const body = await req.json();
    const { linkIds } = body;
    if (!Array.isArray(linkIds)) {
      return NextResponse.json({ error: "linkIds deve ser um array" }, { status: 400 });
    }

    // Verificar se o projeto existe
    const projectExists = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true },
    });
    if (!projectExists) {
      return NextResponse.json({ error: "Projeto não encontrado" }, { status: 404 });
    }

    // Atualizar as posições em transação
    await prisma.$transaction(
      linkIds.map((id, index) =>
        prisma.projectLink.update({
          where: { id },
          data: { position: index },
        })
      )
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
