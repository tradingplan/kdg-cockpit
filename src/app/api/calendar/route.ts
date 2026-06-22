import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { createGCalEvent } from "@/lib/gcal";

const schema = z.object({
  projectId: z.string().min(1),
  title: z.string().min(1, "Obrigatório"),
  description: z.string().optional(),
  platform: z.string().optional(),
  status: z.enum(["idea", "draft", "scheduled", "published"]).default("idea"),
  scheduledAt: z.string().datetime({ offset: true }).or(z.string().date()).nullable().optional(),
  contentUrl: z.string().optional().nullable(),
});

export async function GET() {
  const events = await prisma.calendarEvent.findMany({
    orderBy: { scheduledAt: "asc" },
    include: { project: { select: { id: true, name: true, color: true } } },
  });
  return NextResponse.json(events);
}

export async function POST(req: Request) {
  const session = await auth();
  const userId = session?.user?.id;

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { data } = parsed;

  const project = await prisma.project.findUnique({
    where: { id: data.projectId },
    select: { gcalId: true },
  });

  const scheduledDate = data.scheduledAt ? new Date(data.scheduledAt) : null;
  let gcalEventId: string | null = null;

  if (userId && project?.gcalId && scheduledDate) {
    try {
      const id = await createGCalEvent(userId, project.gcalId, {
        title: data.title,
        description: data.description || undefined,
        scheduledAt: scheduledDate,
      });
      if (id) gcalEventId = id;
    } catch (err) {
      console.error("Falha ao sincronizar criação de evento com Google Calendar:", err);
    }
  }

  const event = await prisma.calendarEvent.create({
    data: {
      projectId: data.projectId,
      title: data.title,
      description: data.description || null,
      platform: data.platform || null,
      status: data.status,
      scheduledAt: scheduledDate,
      contentUrl: data.contentUrl || null,
      gcalEventId,
    },
    include: { project: { select: { id: true, name: true, color: true } } },
  });

  return NextResponse.json(event, { status: 201 });
}
