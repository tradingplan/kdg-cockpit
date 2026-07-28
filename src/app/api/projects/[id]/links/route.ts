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

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const links = await prisma.projectLink.findMany({ where: { projectId: id }, orderBy: { position: "asc" } });
  return NextResponse.json(
    links.map((l) => ({
      ...l,
      tags: JSON.parse(l.tags) as string[],
    }))
  );
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { tags, description, screenshot, ...rest } = parsed.data;
  const link = await prisma.projectLink.create({
    data: {
      ...rest,
      projectId: id,
      description: description || null,
      screenshot: screenshot || null,
      tags: JSON.stringify(tags),
    },
  });
  return NextResponse.json(
    {
      ...link,
      tags: JSON.parse(link.tags) as string[],
    },
    { status: 201 }
  );
}
