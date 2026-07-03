import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ id: string; promptId: string }> }
) {
  const { id: projectId, promptId } = await params;
  try {
    await prisma.projectPrompt.delete({
      where: {
        projectId_promptId: { projectId, promptId },
      },
    });

    const prompt = await prisma.prompt.findUnique({ where: { id: promptId } });
    if (prompt && !prompt.isGlobal) {
      await prisma.prompt.delete({ where: { id: promptId } }).catch(() => {});
    }

    return new NextResponse(null, { status: 204 });
  } catch {
    return new NextResponse(null, { status: 204 });
  }
}
