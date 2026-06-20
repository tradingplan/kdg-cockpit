import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string; personId: string }> }) {
  const { id, personId } = await params;
  await prisma.projectMember.delete({ where: { projectId_personId: { projectId: id, personId } } });
  return new NextResponse(null, { status: 204 });
}
