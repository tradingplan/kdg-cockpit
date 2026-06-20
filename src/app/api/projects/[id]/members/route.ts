import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const schema = z.object({
  personId: z.string().min(1),
  role: z.string().default("member"),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const member = await prisma.projectMember.create({
    data: { projectId: id, ...parsed.data },
    include: { person: true },
  });
  return NextResponse.json(member, { status: 201 });
}
