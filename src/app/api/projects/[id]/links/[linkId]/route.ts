import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function DELETE(_: Request, { params }: { params: Promise<{ linkId: string }> }) {
  const { linkId } = await params;
  await prisma.projectLink.delete({ where: { id: linkId } });
  return new NextResponse(null, { status: 204 });
}
