import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { saveObsidianPrompt, deleteObsidianPrompt } from "@/lib/obsidian";

const schema = z.object({
  title: z.string().min(1, "Obrigatório"),
  body: z.string().min(1, "Obrigatório"),
  tags: z.array(z.string()).default([]),
  model: z.string().optional(),
  projectIds: z.array(z.string()).optional(),
});

// When `projectIds` isn't provided the caller isn't changing the prompt's
// project links, so we look up whichever project it's currently linked to
// instead of clearing the client association.
async function resolveClientLink(
  id: string,
  projectIds?: string[]
): Promise<{ clientId: string | null; clientSlug: string | null }> {
  const proj =
    projectIds && projectIds.length > 0
      ? await prisma.project.findFirst({ where: { id: { in: projectIds } }, include: { clientRef: true } })
      : await prisma.project.findFirst({ where: { prompts: { some: { promptId: id } } }, include: { clientRef: true } });
  return { clientId: proj?.clientId ?? null, clientSlug: proj?.clientRef?.slug ?? null };
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { data } = parsed;

  if (data.projectIds !== undefined) {
    await prisma.projectPrompt.deleteMany({ where: { promptId: id } });
  }

  const { clientId, clientSlug } = await resolveClientLink(id, data.projectIds);

  const prompt = await prisma.prompt.upsert({
    where: { id },
    create: {
      id,
      title: data.title,
      body: data.body,
      tags: JSON.stringify(data.tags),
      model: data.model || null,
      clientId,
      projects: data.projectIds
        ? { create: data.projectIds.map((projectId) => ({ projectId })) }
        : undefined,
    },
    update: {
      title: data.title,
      body: data.body,
      tags: JSON.stringify(data.tags),
      model: data.model || null,
      clientId: data.projectIds !== undefined ? clientId : undefined,
      projects: data.projectIds
        ? { create: data.projectIds.map((projectId) => ({ projectId })) }
        : undefined,
    },
    include: {
      projects: {
        include: { project: { select: { id: true, name: true, color: true } } },
      },
    },
  });

  const vaultFolderId = process.env.GOOGLE_DRIVE_VAULT_FOLDER_ID;
  const session = await auth();
  const userId = session?.user?.id;
  if (vaultFolderId && userId) {
    try {
      await saveObsidianPrompt(userId, clientSlug, id, data.title, data.body, data.tags, data.model || null);
    } catch (err) {
      console.error("Failed to mirror prompt to Google Drive:", err);
    }
  }

  return NextResponse.json({
    id: prompt.id,
    title: prompt.title,
    body: prompt.body,
    tags: JSON.parse(prompt.tags) as string[],
    model: prompt.model,
    updatedAt: prompt.updatedAt,
    projects: prompt.projects.map((pp) => pp.project),
  });
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const vaultFolderId = process.env.GOOGLE_DRIVE_VAULT_FOLDER_ID;
  const session = await auth();
  const userId = session?.user?.id;
  if (vaultFolderId && userId) {
    try {
      const { clientSlug } = await resolveClientLink(id);
      await deleteObsidianPrompt(userId, clientSlug, id);
    } catch (err) {
      console.error("Failed to remove prompt from Google Drive:", err);
    }
  }

  await prisma.prompt.delete({ where: { id } }).catch(() => {});
  return new NextResponse(null, { status: 204 });
}
