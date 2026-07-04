import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  name: z.string().min(1),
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
  description: z.string().optional().nullable(),
  tags: z.array(z.string()).default([]),
  screenshot: z.string().optional().nullable(),
});

export async function GET() {
  const tools = await prisma.tool.findMany({
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json(
    tools.map((t) => ({
      ...t,
      tags: JSON.parse(t.tags) as string[],
    }))
  );
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { name, url, description, tags, screenshot } = parsed.data;

  const tool = await prisma.tool.create({
    data: {
      name,
      url,
      description: description || null,
      tags: JSON.stringify(tags),
      screenshot: screenshot || null,
    },
  });

  return NextResponse.json(
    {
      ...tool,
      tags: JSON.parse(tool.tags) as string[],
    },
    { status: 201 }
  );
}
