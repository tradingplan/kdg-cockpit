import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const schema = z.object({
  promptId: z.string().min(1),
});

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: projectId } = await params;
  try {
    const relations = await prisma.projectPrompt.findMany({
      where: { projectId },
      include: { prompt: true },
    });
    return NextResponse.json(
      relations.map((r) => ({
        ...r.prompt,
        tags: JSON.parse(r.prompt.tags) as string[],
        projects: [],
      }))
    );
  } catch (error) {
    return NextResponse.json({ error: "Erro ao buscar prompts do projeto" }, { status: 500 });
  }
}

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

    // Find global prompt
    const globalPrompt = await prisma.prompt.findUnique({
      where: { id: promptId },
    });
    if (!globalPrompt) {
      return NextResponse.json({ error: "Prompt original não encontrado" }, { status: 404 });
    }

    // Generate unique ID for the project copy
    const copyId = `${globalPrompt.id}-${projectId}`;

    // Create copy in DB, associated with client of the project
    const copyPrompt = await prisma.prompt.upsert({
      where: { id: copyId },
      create: {
        id: copyId,
        title: globalPrompt.title,
        body: globalPrompt.body,
        tags: globalPrompt.tags,
        model: globalPrompt.model,
        clientId: projectExists.clientId,
        isGlobal: false,
      },
      update: {
        title: globalPrompt.title,
        body: globalPrompt.body,
        tags: globalPrompt.tags,
        model: globalPrompt.model,
        clientId: projectExists.clientId,
        isGlobal: false,
      },
    });

    // Create association
    await prisma.projectPrompt.upsert({
      where: {
        projectId_promptId: { projectId, promptId: copyId },
      },
      create: { projectId, promptId: copyId },
      update: {},
    });

    return NextResponse.json({
      ...copyPrompt,
      tags: JSON.parse(copyPrompt.tags) as string[],
    }, { status: 201 });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Erro desconhecido";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
