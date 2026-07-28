import { google } from "googleapis";
import { StorageFile, StorageProvider } from "./types";

export class GoogleDriveStorageProvider implements StorageProvider {
  private drive: any;

  constructor(
    accessToken: string,
    refreshToken?: string,
    expiresAt?: number,
    onTokenRefresh?: (tokens: any) => Promise<void>
  ) {
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID || process.env.AUTH_GOOGLE_ID,
      process.env.GOOGLE_CLIENT_SECRET || process.env.AUTH_GOOGLE_SECRET
    );
    
    oauth2Client.setCredentials({
      access_token: accessToken,
      refresh_token: refreshToken ?? undefined,
      expiry_date: expiresAt ? expiresAt * 1000 : undefined,
    });

    if (onTokenRefresh) {
      oauth2Client.on("tokens", (tokens) => {
        const mappedTokens: any = {};
        if (tokens.access_token) mappedTokens.access_token = tokens.access_token;
        if (tokens.refresh_token) mappedTokens.refresh_token = tokens.refresh_token;
        if (tokens.expiry_date) mappedTokens.expires_at = Math.floor(tokens.expiry_date / 1000);
        onTokenRefresh(mappedTokens).catch(console.error);
      });
    }

    this.drive = google.drive({ version: "v3", auth: oauth2Client });
  }

  async createFolder(parentPath: string, folderName: string): Promise<string> {
    const parentId = parentPath && parentPath !== "root" ? parentPath : "root";
    
    // Check if the folder already exists
    const existing = await this.drive.files.list({
      q: `'${parentId}' in parents and name = '${folderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
      fields: "files(id)",
    });

    if (existing.data.files && existing.data.files.length > 0) {
      return existing.data.files[0].id;
    }

    const res = await this.drive.files.create({
      requestBody: {
        name: folderName,
        mimeType: "application/vnd.google-apps.folder",
        parents: [parentId],
      },
      fields: "id",
    });

    if (!res.data.id) {
      throw new Error(`Falha ao criar pasta "${folderName}" no Google Drive`);
    }

    return res.data.id;
  }

  async listFiles(folderId: string): Promise<StorageFile[]> {
    const parentId = folderId && folderId !== "root" ? folderId : "root";
    const res = await this.drive.files.list({
      q: `'${parentId}' in parents and trashed = false`,
      fields: "files(id, name, mimeType, size, modifiedTime, webViewLink)",
      pageSize: 1000,
    });

    return (res.data.files ?? []).map((f: any) => ({
      id: f.id,
      name: f.name,
      isFolder: f.mimeType === "application/vnd.google-apps.folder",
      mimeType: f.mimeType,
      size: f.size ? parseInt(f.size, 10) : undefined,
      updatedAt: f.modifiedTime ? new Date(f.modifiedTime) : new Date(),
      webViewLink: f.webViewLink || null,
    }));
  }

  async uploadFile(folderId: string, file: Buffer, name: string): Promise<string> {
    const parentId = folderId && folderId !== "root" ? folderId : "root";
    
    // Check if file already exists to overwrite
    const existing = await this.drive.files.list({
      q: `'${parentId}' in parents and name = '${name}' and trashed = false`,
      fields: "files(id)",
    });

    const fileMetadata = {
      name,
      parents: [parentId],
    };

    const media = {
      mimeType: "application/octet-stream",
      body: new (require("stream").Readable)({
        read() {
          this.push(file);
          this.push(null);
        },
      }),
    };

    if (existing.data.files && existing.data.files.length > 0) {
      const fileId = existing.data.files[0].id;
      await this.drive.files.update({
        fileId,
        media,
      });
      return fileId;
    } else {
      const res = await this.drive.files.create({
        requestBody: fileMetadata,
        media,
        fields: "id",
      });
      if (!res.data.id) {
        throw new Error(`Falha ao fazer upload de "${name}" no Google Drive`);
      }
      return res.data.id;
    }
  }

  async deleteFile(fileId: string): Promise<void> {
    await this.drive.files.delete({ fileId });
  }

  async getShareableLink(fileId: string): Promise<string> {
    const res = await this.drive.files.get({
      fileId,
      fields: "webViewLink",
    });
    return res.data.webViewLink || "";
  }
}
