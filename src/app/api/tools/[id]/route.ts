import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  url: z.preprocess(
    (val) => {
      if (typeof val !== "string") return val;
      const trimmed = val.trim();
      if (trimmed === "") return "";
      if (/^https?:\/\//i.test(trimmed)) return trimmed;
      return `https://${trimmed}`;
    },
    z.string().url().optional()
  ),
  description: z.string().optional().nullable(),
  tags: z.array(z.string()).optional(),
  screenshot: z.string().optional().nullable(),
});

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { name, url, description, tags, screenshot } = parsed.data;

  const data: Record<string, unknown> = {};
  if (name !== undefined) data.name = name;
  if (url !== undefined) data.url = url;
  if (description !== undefined) data.description = description;
  if (tags !== undefined) data.tags = JSON.stringify(tags);
  if (screenshot !== undefined) data.screenshot = screenshot;

  const tool = await prisma.tool.update({
    where: { id },
    data,
  });

  return NextResponse.json({
    ...tool,
    tags: JSON.parse(tool.tags) as string[],
  });
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.tool.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
}
