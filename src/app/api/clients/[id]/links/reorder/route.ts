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

  const { id: clientId } = await params;

  try {
    const body = await req.json();
    const { linkIds } = body;
    if (!Array.isArray(linkIds)) {
      return NextResponse.json({ error: "linkIds deve ser um array" }, { status: 400 });
    }

    // Verificar se o cliente existe
    const clientExists = await prisma.client.findUnique({
      where: { id: clientId },
      select: { id: true },
    });
    if (!clientExists) {
      return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 });
    }

    // Atualizar as posições em transação
    await prisma.$transaction(
      linkIds.map((id, index) =>
        prisma.clientLink.update({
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
