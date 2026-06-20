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

export async function GET() {
  const prompts = await prisma.prompt.findMany({
    orderBy: { updatedAt: "desc" },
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
  return NextResponse.json(
    prompts.map((p) => ({
      ...p,
      tags: JSON.parse(p.tags) as string[],
      projects: p.projects.map((pp) => pp.project),
    }))
  );
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { data } = parsed;
  
  const prompt = await prisma.prompt.create({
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

  return NextResponse.json(
    {
      ...prompt,
      tags: JSON.parse(prompt.tags) as string[],
      projects: prompt.projects.map((pp) => pp.project),
    },
    { status: 201 }
  );
}
