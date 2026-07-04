import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";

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
