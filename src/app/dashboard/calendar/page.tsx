export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";

import { CalendarClient } from "@/components/calendar/calendar-client";

export default async function CalendarPage() {
  const [events, projects] = await Promise.all([
    prisma.calendarEvent.findMany({
      orderBy: { scheduledAt: "asc" },
      include: { project: { select: { id: true, name: true, color: true } } },
    }),
    prisma.project.findMany({
      where: { status: "active" },
      orderBy: { name: "asc" },
      select: { id: true, name: true, color: true },
    }),
  ]);
  return <CalendarClient events={events} projects={projects} />;
}
