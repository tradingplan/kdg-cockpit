import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const postSchema = z.object({
  startTime: z.string().datetime(),
  endTime: z.string().datetime().optional().nullable(),
  description: z.string().optional().nullable(),
});

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const logs = await prisma.timeLog.findMany({
      where: { projectId: id },
      orderBy: { startTime: "desc" },
    });

    return NextResponse.json(logs);
  } catch (error) {
    console.error("Erro ao carregar logs de tempo:", error);
    return NextResponse.json(
      { error: "Erro ao buscar logs de tempo" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { startTime, endTime, description } = parsed.data;

    // Busca a taxa horária atual do projeto
    const project = await prisma.project.findUnique({
      where: { id },
      select: { hourlyRate: true },
    });

    if (!project) {
      return NextResponse.json({ error: "Projeto não encontrado" }, { status: 404 });
    }

    const now = new Date();

    // 1. Se for o início de um timer ao vivo (endTime é nulo)
    if (!endTime) {
      // Finaliza automaticamente qualquer outro timer ativo no sistema para evitar duplicados
      const activeTimers = await prisma.timeLog.findMany({
        where: { endTime: null },
        include: { project: { select: { hourlyRate: true } } },
      });

      for (const timer of activeTimers) {
        const timerStart = new Date(timer.startTime);
        const durationSec = Math.max(0, Math.floor((now.getTime() - timerStart.getTime()) / 1000));
        
        await prisma.timeLog.update({
          where: { id: timer.id },
          data: {
            endTime: now,
            durationSec,
            hourlyRate: timer.hourlyRate ?? timer.project.hourlyRate ?? 0,
          },
        });
      }

      // Cria o novo timer ativo
      const newLog = await prisma.timeLog.create({
        data: {
          projectId: id,
          startTime: new Date(startTime),
          endTime: null,
          description: description || null,
          hourlyRate: project.hourlyRate || 0,
          status: "pending",
        },
        include: {
          project: {
            select: { id: true, name: true, color: true, hourlyRate: true }
          }
        }
      });

      return NextResponse.json(newLog, { status: 201 });
    }

    // 2. Se for lançamento manual (endTime está definido)
    const start = new Date(startTime);
    const end = new Date(endTime);
    const durationSec = Math.max(0, Math.floor((end.getTime() - start.getTime()) / 1000));

    const newLog = await prisma.timeLog.create({
      data: {
        projectId: id,
        startTime: start,
        endTime: end,
        durationSec,
        description: description || null,
        hourlyRate: project.hourlyRate || 0,
        status: "pending",
      },
      include: {
        project: {
          select: { id: true, name: true, color: true, hourlyRate: true }
        }
      }
    });

    return NextResponse.json(newLog, { status: 201 });
  } catch (error) {
    console.error("Erro ao criar log de tempo:", error);
    return NextResponse.json(
      { error: "Erro ao salvar log de tempo" },
      { status: 500 }
    );
  }
}
