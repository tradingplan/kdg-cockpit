import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getObsidianPrompts, saveObsidianPrompt } from "@/lib/obsidian";

const schema = z.object({
  title: z.string().min(1, "Obrigatório"),
  body: z.string().min(1, "Obrigatório"),
  tags: z.array(z.string()).default([]),
  model: z.string().optional(),
  projectIds: z.array(z.string()).optional(),
});

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function GET() {
  const obsidianPrompts = await getObsidianPrompts();

  // If Obsidian path is not configured, fallback to DB prompts
  if (obsidianPrompts.length === 0 && !process.env.OBSIDIAN_VAULT_PATH) {
    const dbPrompts = await prisma.prompt.findMany({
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
      dbPrompts.map((p) => ({
        ...p,
        tags: JSON.parse(p.tags) as string[],
        projects: p.projects.map((pp) => pp.project),
        clientSlug: null,
      }))
    );
  }

  // Get project relations for all Obsidian prompts
  const promptIds = obsidianPrompts.map((p) => p.id);
  const relations = await prisma.projectPrompt.findMany({
    where: { promptId: { in: promptIds } },
    include: {
      project: {
        select: { id: true, name: true, color: true },
      },
    },
  });

  // Group relations by promptId
  const relationsByPromptId: Record<string, any[]> = {};
  relations.forEach((rel) => {
    if (!relationsByPromptId[rel.promptId]) {
      relationsByPromptId[rel.promptId] = [];
    }
    relationsByPromptId[rel.promptId].push(rel.project);
  });

  // Map Obsidian prompts to the expected format
  const mergedPrompts = obsidianPrompts.map((p) => ({
    id: p.id,
    title: p.title,
    body: p.body,
    tags: p.tags,
    model: p.model,
    updatedAt: p.updatedAt,
    projects: relationsByPromptId[p.id] || [],
    clientSlug: p.clientSlug,
  }));

  return NextResponse.json(mergedPrompts);
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { data } = parsed;

  const vaultPath = process.env.OBSIDIAN_VAULT_PATH;

  if (vaultPath) {
    // Obsidian integration is active: create file in Obsidian
    const id = toSlug(data.title);

    try {
      let clientSlug: string | null = null;
      if (data.projectIds && data.projectIds.length > 0) {
        const proj = await prisma.project.findFirst({
          where: { id: { in: data.projectIds } },
          include: { clientRef: true },
        });
        if (proj?.clientRef) {
          clientSlug = proj.clientRef.slug;
        }
      }

      await saveObsidianPrompt(clientSlug, id, data.title, data.body, data.tags, data.model || null);

      // Create shadow DB entry to handle project links and tags matching
      const prompt = await prisma.prompt.upsert({
        where: { id },
        create: {
          id,
          title: data.title,
          body: "", // empty text, content is stored inside markdown file
          tags: JSON.stringify(data.tags),
          model: data.model || null,
          projects: data.projectIds
            ? {
                create: data.projectIds.map((projectId) => ({
                  projectId,
                })),
              }
            : undefined,
        },
        update: {
          title: data.title,
          tags: JSON.stringify(data.tags),
          model: data.model || null,
          projects: data.projectIds
            ? {
                deleteMany: {},
                create: data.projectIds.map((projectId) => ({
                  projectId,
                })),
              }
            : undefined,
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
          id: prompt.id,
          title: prompt.title,
          body: data.body, // Return the actual body
          tags: JSON.parse(prompt.tags) as string[],
          model: prompt.model,
          updatedAt: prompt.updatedAt,
          projects: prompt.projects.map((pp) => pp.project),
        },
        { status: 201 }
      );
    } catch (err: any) {
      return NextResponse.json({ error: `Erro ao salvar no Obsidian: ${err.message}` }, { status: 500 });
    }
  } else {
    // Fallback: standard database prompt creation
    const prompt = await prisma.prompt.create({
      data: {
        title: data.title,
        body: data.body,
        tags: JSON.stringify(data.tags),
        model: data.model || null,
        projects: data.projectIds
          ? {
              create: data.projectIds.map((projectId) => ({
                projectId,
              })),
            }
          : undefined,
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
}
