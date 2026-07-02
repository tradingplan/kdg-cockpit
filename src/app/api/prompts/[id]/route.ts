import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { saveObsidianPrompt, deleteObsidianPrompt } from "@/lib/obsidian";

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
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { data } = parsed;

  const vaultPath = process.env.OBSIDIAN_VAULT_PATH;

  if (vaultPath) {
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
      } else {
        // Look up projects currently linked to this prompt
        const proj = await prisma.project.findFirst({
          where: { prompts: { some: { promptId: id } } },
          include: { clientRef: true },
        });
        if (proj?.clientRef) {
          clientSlug = proj.clientRef.slug;
        }
      }

      // Save changes to Obsidian file
      await saveObsidianPrompt(clientSlug, id, data.title, data.body, data.tags, data.model || null);

      // Clean old project relations in DB
      if (data.projectIds !== undefined) {
        await prisma.projectPrompt.deleteMany({
          where: { promptId: id },
        });
      }

      // Upsert shadow DB entry
      const prompt = await prisma.prompt.upsert({
        where: { id },
        create: {
          id,
          title: data.title,
          body: "", // empty text in database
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

      return NextResponse.json({
        id: prompt.id,
        title: prompt.title,
        body: data.body,
        tags: JSON.parse(prompt.tags) as string[],
        model: prompt.model,
        updatedAt: prompt.updatedAt,
        projects: prompt.projects.map((pp) => pp.project),
      });
    } catch (err: any) {
      return NextResponse.json({ error: `Erro ao atualizar no Obsidian: ${err.message}` }, { status: 500 });
    }
  } else {
    // Fallback: standard database prompt update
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

    return NextResponse.json({
      ...prompt,
      tags: JSON.parse(prompt.tags) as string[],
      projects: prompt.projects.map((pp) => pp.project),
    });
  }
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const vaultPath = process.env.OBSIDIAN_VAULT_PATH;

  try {
    if (vaultPath) {
      // Find the clientSlug first
      const proj = await prisma.project.findFirst({
        where: { prompts: { some: { promptId: id } } },
        include: { clientRef: true },
      });
      const clientSlug = proj?.clientRef?.slug || null;

      // Delete Obsidian file
      await deleteObsidianPrompt(clientSlug, id);
    }

    // Delete database entries (shadow or fallback)
    await prisma.prompt.delete({ where: { id } }).catch(() => {});
    return new NextResponse(null, { status: 204 });
  } catch (err: any) {
    return NextResponse.json({ error: `Erro ao excluir: ${err.message}` }, { status: 500 });
  }
}
