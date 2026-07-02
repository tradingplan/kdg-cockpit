import { google } from "googleapis";
import { getGoogleAuthClient } from "./google-auth";

export async function listUserCalendars(userId: string) {
  const auth = await getGoogleAuthClient(userId);
  const calendar = google.calendar({ version: "v3", auth });
  const res = await calendar.calendarList.list({
    minAccessRole: "writer",
  });
  return res.data.items ?? [];
}

export async function createGCalEvent(
  userId: string,
  gcalId: string,
  eventDetails: {
    title: string;
    description?: string;
    scheduledAt: Date;
  }
) {
  const auth = await getGoogleAuthClient(userId);
  const calendar = google.calendar({ version: "v3", auth });

  const res = await calendar.events.insert({
    calendarId: gcalId,
    requestBody: {
      summary: eventDetails.title,
      description: eventDetails.description,
      start: {
        dateTime: eventDetails.scheduledAt.toISOString(),
      },
      end: {
        dateTime: new Date(eventDetails.scheduledAt.getTime() + 60 * 60 * 1000).toISOString(),
      },
    },
  });

  return res.data.id;
}

export async function updateGCalEvent(
  userId: string,
  gcalId: string,
  gcalEventId: string,
  eventDetails: {
    title?: string;
    description?: string;
    scheduledAt?: Date;
  }
) {
  const auth = await getGoogleAuthClient(userId);
  const calendar = google.calendar({ version: "v3", auth });

  const updateData: {
    summary?: string;
    description?: string;
    start?: { dateTime: string };
    end?: { dateTime: string };
  } = {};
  if (eventDetails.title !== undefined) updateData.summary = eventDetails.title;
  if (eventDetails.description !== undefined) updateData.description = eventDetails.description;
  if (eventDetails.scheduledAt !== undefined) {
    updateData.start = {
      dateTime: eventDetails.scheduledAt.toISOString(),
    };
    updateData.end = {
      dateTime: new Date(eventDetails.scheduledAt.getTime() + 60 * 60 * 1000).toISOString(),
    };
  }

  await calendar.events.patch({
    calendarId: gcalId,
    eventId: gcalEventId,
    requestBody: updateData,
  });
}

export async function deleteGCalEvent(userId: string, gcalId: string, gcalEventId: string) {
  const auth = await getGoogleAuthClient(userId);
  const calendar = google.calendar({ version: "v3", auth });

  try {
    await calendar.events.delete({
      calendarId: gcalId,
      eventId: gcalEventId,
    });
  } catch (err) {
    if (err && typeof err === "object" && "status" in err) {
      const status = (err as { status?: number }).status;
      if (status !== 404 && status !== 410) {
        throw err;
      }
    } else {
      throw err;
    }
  }
}
