import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const schema = z.object({
  label: z.string().min(1),
  url: z.preprocess(
    (val) => {
      if (typeof val !== "string") return val;
      const trimmed = val.trim();
      if (trimmed === "") return "";
      if (/^https?:\/\//i.test(trimmed)) return trimmed;
      return `https://${trimmed}`;
    },
    z.string().url()
  ),
  category: z.string().default("other"),
  icon: z.string().optional(),
  description: z.string().optional().nullable(),
  tags: z.array(z.string()).default([]),
  screenshot: z.string().optional().nullable(),
});

export async function PUT(req: Request, { params }: { params: Promise<{ linkId: string }> }) {
  const { linkId } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { tags, description, screenshot, ...rest } = parsed.data;
  const link = await prisma.projectLink.update({
    where: { id: linkId },
    data: {
      ...rest,
      description: description || null,
      screenshot: screenshot || null,
      tags: JSON.stringify(tags),
    },
  });
  return NextResponse.json({
    ...link,
    tags: JSON.parse(link.tags) as string[],
  });
}

export async function DELETE(_: Request, { params }: { params: Promise<{ linkId: string }> }) {
  const { linkId } = await params;
  await prisma.projectLink.delete({ where: { id: linkId } });
  return new NextResponse(null, { status: 204 });
}
