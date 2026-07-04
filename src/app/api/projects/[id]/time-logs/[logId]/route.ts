import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const putSchema = z.object({
  startTime: z.string().datetime().optional(),
  endTime: z.string().datetime().optional().nullable(),
  description: z.string().optional().nullable(),
  hourlyRate: z.number().optional().nullable(),
  status: z.string().optional(),
});

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string; logId: string }> }
) {
  const { id: projectId, logId } = await params;

  try {
    const body = await req.json();
    const parsed = putSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { startTime, endTime, description, hourlyRate, status } = parsed.data;

    // Busca o log existente
    const existing = await prisma.timeLog.findFirst({
      where: { id: logId, projectId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Log de tempo não encontrado" }, { status: 404 });
    }

    const data: Record<string, any> = {};

    if (description !== undefined) data.description = description;
    if (status !== undefined) data.status = status;
    if (hourlyRate !== undefined) data.hourlyRate = hourlyRate;

    const finalStart = startTime ? new Date(startTime) : existing.startTime;
    const finalEnd = endTime !== undefined ? (endTime ? new Date(endTime) : null) : existing.endTime;

    if (startTime !== undefined) {
      data.startTime = finalStart;
    }

    if (endTime !== undefined) {
      data.endTime = finalEnd;
    }

    // Se finalEnd for definido, calcula a duração
    if (finalEnd) {
      data.durationSec = Math.max(0, Math.floor((finalEnd.getTime() - finalStart.getTime()) / 1000));
      
      // Se não foi informada uma taxa horária na edição, e o log original não tinha taxa
      if (hourlyRate === undefined && !existing.hourlyRate) {
        const project = await prisma.project.findUnique({
          where: { id: projectId },
          select: { hourlyRate: true },
        });
        data.hourlyRate = project?.hourlyRate || 0;
      }
    } else {
      // Se o end time ficou nulo por algum motivo, reseta duração
      data.durationSec = null;
    }

    const updated = await prisma.timeLog.update({
      where: { id: logId },
      data,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Erro ao atualizar log de tempo:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar log de tempo" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string; logId: string }> }
) {
  const { id: projectId, logId } = await params;

  try {
    const existing = await prisma.timeLog.findFirst({
      where: { id: logId, projectId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Log de tempo não encontrado" }, { status: 404 });
    }

    await prisma.timeLog.delete({
      where: { id: logId },
    });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Erro ao apagar log de tempo:", error);
    return NextResponse.json(
      { error: "Erro ao apagar log de tempo" },
      { status: 500 }
    );
  }
}
