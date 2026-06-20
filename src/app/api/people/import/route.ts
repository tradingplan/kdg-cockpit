import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const personImportItemSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  email: z.string().email("Email inválido").optional().or(z.literal("")).nullable(),
  phone: z.string().optional().nullable(),
  role: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

const importPayloadSchema = z.array(personImportItemSchema);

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

    // Insert people in a single bulk transaction
    const created = await prisma.person.createMany({
      data: data.map((item) => ({
        name: item.name,
        email: item.email || null,
        phone: item.phone || null,
        role: item.role || null,
        notes: item.notes || null,
      })),
    });

    return NextResponse.json({ count: created.count }, { status: 201 });
  } catch (error) {
    console.error("Erro na importação de pessoas:", error);
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
