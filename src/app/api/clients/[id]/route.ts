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
  representativeIds: z.array(z.string()).optional(), // IDs from Person table
});

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const { data } = parsed;

    // Check if client exists
    const existing = await prisma.client.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 });
    }

    // Generate new slug if name changed
    let slug = existing.slug;
    if (data.name !== existing.name) {
      slug = toSlug(data.name);
      let duplicate = await prisma.client.findFirst({
        where: { slug, id: { not: id } },
      });
      let count = 1;
      while (duplicate) {
        slug = `${toSlug(data.name)}-${count}`;
        duplicate = await prisma.client.findFirst({
          where: { slug, id: { not: id } },
        });
        count++;
      }
    }

    // Update representatives
    if (data.representativeIds !== undefined) {
      await prisma.clientRepresentative.deleteMany({
        where: { clientId: id },
      });
    }

    const client = await prisma.client.update({
      where: { id },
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
      include: {
        projects: true,
        representatives: {
          include: {
            person: true,
          },
        },
      },
    });

    return NextResponse.json(client);
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : "Erro desconhecido";
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const existing = await prisma.client.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 });
    }

    await prisma.client.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : "Erro desconhecido";
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
