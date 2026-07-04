import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const active = await prisma.timeLog.findFirst({
      where: { endTime: null },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            color: true,
            hourlyRate: true,
          },
        },
      },
    });

    if (!active) {
      return new NextResponse(null, { status: 204 });
    }

    return NextResponse.json(active);
  } catch (error) {
    console.error("Erro ao buscar timer ativo:", error);
    return NextResponse.json(
      { error: "Erro ao buscar timer ativo" },
      { status: 500 }
    );
  }
}
