import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const schema = z.object({
  name: z.string().min(1, "Obrigatório"),
  type: z.enum(["company", "individual"]),
  document: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  website: z.string().optional().nullable(),
  logoUrl: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  status: z.string().default("active"),
  representativeIds: z.array(z.string()).optional(),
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
  try {
    const clients = await prisma.client.findMany({
      orderBy: { name: "asc" },
      include: {
        projects: {
          select: { id: true, name: true, status: true },
        },
        representatives: {
          include: {
            person: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });

    return NextResponse.json(clients);
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : "Erro desconhecido";
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const { data } = parsed;

    let slug = toSlug(data.name);

    // Ensure slug uniqueness
    let duplicate = await prisma.client.findUnique({ where: { slug } });
    let count = 1;
    while (duplicate) {
      slug = `${toSlug(data.name)}-${count}`;
      duplicate = await prisma.client.findUnique({ where: { slug } });
      count++;
    }

    const client = await prisma.client.create({
      data: {
        name: data.name,
        slug,
        type: data.type,
        document: data.document || null,
        email: data.email || null,
        phone: data.phone || null,
        address: data.address || null,
        website: data.website || null,
        logoUrl: data.logoUrl || null,
        notes: data.notes || null,
        status: data.status,
        representatives: data.representativeIds
          ? {
              create: data.representativeIds.map((personId) => ({
                personId,
                role: "contact",
              })),
            }
          : undefined,
      },
    });

    return NextResponse.json(client, { status: 201 });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : "Erro desconhecido";
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
