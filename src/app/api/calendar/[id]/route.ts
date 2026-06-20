import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { createGCalEvent, updateGCalEvent, deleteGCalEvent } from "@/lib/gcal";

const schema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  platform: z.string().nullable().optional(),
  status: z.enum(["idea", "draft", "scheduled", "published"]).optional(),
  scheduledAt: z.string().nullable().optional(),
  contentUrl: z.string().nullable().optional(),
});

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const userId = session?.user?.id;
  
  const { id } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { data } = parsed;

  // Retrieve current event state and project gcalId
  const currentEvent = await prisma.calendarEvent.findUnique({
    where: { id },
    include: { project: { select: { gcalId: true } } },
  });

  if (!currentEvent) {
    return NextResponse.json({ error: "Evento não encontrado" }, { status: 404 });
  }

  const gcalId = currentEvent.project.gcalId;
  let gcalEventId = currentEvent.gcalEventId;

  // Determine updated date
  let newDate: Date | null = currentEvent.scheduledAt;
  if (data.scheduledAt !== undefined) {
    newDate = data.scheduledAt ? new Date(data.scheduledAt) : null;
  }

  const newTitle = data.title !== undefined ? data.title : currentEvent.title;
  const newDesc = data.description !== undefined ? (data.description || "") : (currentEvent.description || "");

  if (userId && gcalId) {
    try {
      if (gcalEventId) {
        if (newDate === null) {
          // Date removed, delete event on google calendar
          await deleteGCalEvent(userId, gcalId, gcalEventId);
          gcalEventId = null;
        } else {
          // Date modified or details modified, patch event
          await updateGCalEvent(userId, gcalId, gcalEventId, {
            title: newTitle,
            description: newDesc,
            scheduledAt: newDate,
          });
        }
      } else if (newDate !== null) {
        // Event previously had no date, create it on google calendar now
        const createdId = await createGCalEvent(userId, gcalId, {
          title: newTitle,
          description: newDesc,
          scheduledAt: newDate,
        });
        if (createdId) gcalEventId = createdId;
      }
    } catch (err) {
      console.error("Falha ao sincronizar atualização de evento com Google Calendar:", err);
    }
  }

  const event = await prisma.calendarEvent.update({
    where: { id },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.platform !== undefined && { platform: data.platform }),
      ...(data.status !== undefined && { status: data.status }),
      ...(data.scheduledAt !== undefined && { scheduledAt: newDate }),
      ...(data.contentUrl !== undefined && { contentUrl: data.contentUrl }),
      ...(data.status === "published" && { publishedAt: new Date() }),
      gcalEventId,
    },
    include: { project: { select: { id: true, name: true, color: true } } },
  });
  return NextResponse.json(event);
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const userId = session?.user?.id;

  const { id } = await params;

  // Retrieve current event state for deleting in Google Calendar
  const currentEvent = await prisma.calendarEvent.findUnique({
    where: { id },
    include: { project: { select: { gcalId: true } } },
  });

  if (userId && currentEvent?.gcalEventId && currentEvent?.project?.gcalId) {
    try {
      await deleteGCalEvent(userId, currentEvent.project.gcalId, currentEvent.gcalEventId);
    } catch (err) {
      console.error("Falha ao sincronizar exclusão de evento com Google Calendar:", err);
    }
  }

  await prisma.calendarEvent.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
}
