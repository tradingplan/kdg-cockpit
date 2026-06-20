import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const schema = z.object({
  promptId: z.string().min(1),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: projectId } = await params;
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const { promptId } = parsed.data;

    // Check if project exists
    const projectExists = await prisma.project.findUnique({
      where: { id: projectId },
    });
    if (!projectExists) {
      return NextResponse.json({ error: "Projeto não encontrado" }, { status: 404 });
    }

    // Check if prompt exists
    const promptExists = await prisma.prompt.findUnique({
      where: { id: promptId },
    });
    if (!promptExists) {
      return NextResponse.json({ error: "Prompt não encontrado" }, { status: 404 });
    }

    // Create or find association
    const relation = await prisma.projectPrompt.upsert({
      where: {
        projectId_promptId: { projectId, promptId },
      },
      create: { projectId, promptId },
      update: {},
      include: {
        prompt: true,
      },
    });

    return NextResponse.json({
      ...relation.prompt,
      tags: JSON.parse(relation.prompt.tags) as string[],
    }, { status: 201 });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Erro desconhecido";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
