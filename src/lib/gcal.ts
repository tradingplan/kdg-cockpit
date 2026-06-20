import { google } from "googleapis";
import { prisma } from "./db";

export async function getGoogleAuthClient(userId: string) {
  const account = await prisma.account.findFirst({
    where: { userId, provider: "google" },
  });

  if (!account || !account.access_token) {
    throw new Error("Conta Google não conectada ou sem token.");
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );

  oauth2Client.setCredentials({
    access_token: account.access_token,
    refresh_token: account.refresh_token ?? undefined,
    expiry_date: account.expires_at ? account.expires_at * 1000 : undefined,
  });

  oauth2Client.on("tokens", async (tokens) => {
    if (tokens.access_token) {
      await prisma.account.update({
        where: {
          provider_providerAccountId: {
            provider: "google",
            providerAccountId: account.providerAccountId,
          },
        },
        data: {
          access_token: tokens.access_token,
          expires_at: tokens.expiry_date ? Math.floor(tokens.expiry_date / 1000) : undefined,
          ...(tokens.refresh_token && { refresh_token: tokens.refresh_token }),
        },
      });
    }
  });

  return oauth2Client;
}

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
