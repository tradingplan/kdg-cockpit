import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const projectImportItemSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  slug: z.string().regex(/^[a-z0-9-]+$/, "Slug inválido").optional().nullable(),
  description: z.string().optional().nullable(),
  status: z.string().default("active"),
  color: z.string().default("#6366f1"),
  clientName: z.string().optional().nullable(),
  paymentFreq: z.string().optional().nullable(),
  paymentAmt: z.number().optional().nullable(),
  paymentDay: z.number().int().min(1).max(31).optional().nullable(),
});

const importPayloadSchema = z.array(projectImportItemSchema);

function toSlug(name: string) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = importPayloadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados de importação inválidos", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { data } = parsed;

    if (data.length === 0) {
      return NextResponse.json(
        { error: "Nenhum registo válido para importar" },
        { status: 400 }
      );
    }

    const projectsToCreate: {
      name: string;
      slug: string;
      description: string | null;
      status: string;
      color: string;
      clientId: string;
      paymentFreq: string | null;
      paymentAmt: number | null;
      paymentDay: number | null;
    }[] = [];


    for (const item of data) {
      let baseSlug = item.slug || toSlug(item.name);
      if (!baseSlug) baseSlug = "projeto";

      let finalSlug = baseSlug;
      let counter = 1;

      // Check both database and other items in the batch to avoid duplicates
      while (true) {
        const existing = await prisma.project.findUnique({
          where: { slug: finalSlug },
        });
        const isDuplicateInBatch = projectsToCreate.some((p) => p.slug === finalSlug);

        if (!existing && !isDuplicateInBatch) {
          break;
        }

        finalSlug = `${baseSlug}-${counter}`;
        counter++;
      }

      // Resolve client name to Client ID
      const cName = item.clientName ? item.clientName.trim() : "KDG Labs";
      const cSlug = toSlug(cName) || "kdg-labs";
      let client = await prisma.client.findUnique({ where: { slug: cSlug } });
      if (!client) {
        client = await prisma.client.create({
          data: {
            name: cName,
            slug: cSlug,
            type: "company",
            status: "active"
          }
        });
      }

      projectsToCreate.push({
        name: item.name,
        slug: finalSlug,
        description: item.description || null,
        status: item.status || "active",
        color: item.color || "#6366f1",
        clientId: client.id,
        paymentFreq: item.paymentFreq || null,
        paymentAmt: item.paymentAmt || null,
        paymentDay: item.paymentDay || null,
      });
    }

    // Insert all projects sequentially or using transaction to make sure they get cuids correctly
    const created = await prisma.$transaction(
      projectsToCreate.map((proj) => prisma.project.create({ data: proj }))
    );

    return NextResponse.json({ count: created.length }, { status: 201 });
  } catch (error) {
    console.error("Erro na importação de projetos:", error);
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
