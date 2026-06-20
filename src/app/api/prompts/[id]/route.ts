import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const schema = z.object({
  title: z.string().min(1, "Obrigatório"),
  body: z.string().min(1, "Obrigatório"),
  tags: z.array(z.string()).default([]),
  model: z.string().optional(),
  projectIds: z.array(z.string()).optional(),
});

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { data } = parsed;

  // Handle project relations update
  if (data.projectIds !== undefined) {
    await prisma.projectPrompt.deleteMany({
      where: { promptId: id },
    });
  }

  const prompt = await prisma.prompt.update({
    where: { id },
    data: {
      title: data.title,
      body: data.body,
      tags: JSON.stringify(data.tags),
      model: data.model || null,
      projects: data.projectIds ? {
        create: data.projectIds.map((projectId) => ({
          projectId,
        })),
      } : undefined,
    },
    include: {
      projects: {
        include: {
          project: {
            select: { id: true, name: true, color: true },
          },
        },
      },
    },
  });

  return NextResponse.json({
    ...prompt,
    tags: JSON.parse(prompt.tags) as string[],
    projects: prompt.projects.map((pp) => pp.project),
  });
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.prompt.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
}
