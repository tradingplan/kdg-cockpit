import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { saveObsidianPrompt } from "@/lib/obsidian";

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

const projectSelect = {
  select: { id: true, name: true, color: true, clientRef: { select: { slug: true } } },
};

export async function GET() {
  const dbPrompts = await prisma.prompt.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      client: { select: { slug: true } },
      projects: {
        include: {
          project: projectSelect,
        },
      },
    },
  });

  return NextResponse.json(
    dbPrompts.map((p) => ({
      ...p,
      tags: JSON.parse(p.tags) as string[],
      projects: p.projects.map((pp) => ({ id: pp.project.id, name: pp.project.name, color: pp.project.color })),
      clientSlug: p.client?.slug ?? p.projects[0]?.project.clientRef?.slug ?? null,
    }))
  );
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { data } = parsed;

  const id = toSlug(data.title);

  let clientId: string | null = null;
  let clientSlug: string | null = null;
  if (data.projectIds && data.projectIds.length > 0) {
    const proj = await prisma.project.findFirst({
      where: { id: { in: data.projectIds } },
      include: { clientRef: true },
    });
    clientId = proj?.clientId ?? null;
    clientSlug = proj?.clientRef?.slug ?? null;
  }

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
      clientId: data.projectIds ? clientId : undefined,
      projects: data.projectIds
        ? { deleteMany: {}, create: data.projectIds.map((projectId) => ({ projectId })) }
        : undefined,
    },
    include: {
      projects: { include: { project: projectSelect } },
    },
  });

  // Best-effort mirror to the Drive vault; failures (e.g. expired Google
  // token) must not block saving the prompt, since the DB is authoritative.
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

  return NextResponse.json(
    {
      id: prompt.id,
      title: prompt.title,
      body: prompt.body,
      tags: JSON.parse(prompt.tags) as string[],
      model: prompt.model,
      updatedAt: prompt.updatedAt,
      projects: prompt.projects.map((pp) => ({ id: pp.project.id, name: pp.project.name, color: pp.project.color })),
    },
    { status: 201 }
  );
}
