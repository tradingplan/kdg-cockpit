import { google } from "googleapis";
import { getGoogleAuthClient } from "./google-auth";

export type DriveClient = ReturnType<typeof google.drive>;

export const FOLDER_MIME = "application/vnd.google-apps.folder";

export interface DriveEntry {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime: string;
  webViewLink: string | null;
}

export async function getDriveClient(userId: string): Promise<DriveClient> {
  const auth = await getGoogleAuthClient(userId);
  return google.drive({ version: "v3", auth });
}

export async function listChildren(drive: DriveClient, folderId: string): Promise<DriveEntry[]> {
  const entries: DriveEntry[] = [];
  let pageToken: string | undefined;

  do {
    const res = await drive.files.list({
      q: `'${folderId}' in parents and trashed = false`,
      fields: "nextPageToken, files(id, name, mimeType, modifiedTime, webViewLink)",
      pageToken,
      pageSize: 1000,
    });

    for (const f of res.data.files ?? []) {
      if (f.id && f.name && f.mimeType && f.modifiedTime) {
        entries.push({
          id: f.id,
          name: f.name,
          mimeType: f.mimeType,
          modifiedTime: f.modifiedTime,
          webViewLink: f.webViewLink ?? null,
        });
      }
    }

    pageToken = res.data.nextPageToken ?? undefined;
  } while (pageToken);

  return entries;
}

export async function findChildByName(drive: DriveClient, parentId: string, name: string): Promise<DriveEntry | null> {
  const children = await listChildren(drive, parentId);
  return children.find((f) => f.name === name) ?? null;
}

export async function findChildFolder(
  drive: DriveClient,
  parentId: string,
  predicate: (name: string) => boolean
): Promise<DriveEntry | null> {
  const children = await listChildren(drive, parentId);
  return children.find((f) => f.mimeType === FOLDER_MIME && predicate(f.name)) ?? null;
}

export async function createFolder(drive: DriveClient, parentId: string, name: string): Promise<string> {
  const created = await drive.files.create({
    requestBody: { name, mimeType: FOLDER_MIME, parents: [parentId] },
    fields: "id",
  });
  if (!created.data.id) throw new Error(`Falha ao criar pasta "${name}" no Drive`);
  return created.data.id;
}
