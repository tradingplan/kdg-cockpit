import { StorageFile, StorageProvider } from "./types";

export class OneDriveStorageProvider implements StorageProvider {
  private accessToken: string;
  private refreshToken?: string;
  private expiresAt?: number;
  private onTokenRefresh?: (tokens: any) => Promise<void>;

  constructor(
    accessToken: string,
    refreshToken?: string,
    expiresAt?: number,
    onTokenRefresh?: (tokens: any) => Promise<void>
  ) {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    this.expiresAt = expiresAt;
    this.onTokenRefresh = onTokenRefresh;
  }

  private async getValidToken(): Promise<string> {
    if (this.refreshToken && this.expiresAt && Date.now() >= this.expiresAt * 1000 - 60000) {
      const clientId = process.env.STORAGE_ONEDRIVE_CLIENT_ID;
      const clientSecret = process.env.STORAGE_ONEDRIVE_CLIENT_SECRET;

      const res = await fetch("https://login.microsoftonline.com/common/oauth2/v2.0/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: this.refreshToken,
          client_id: clientId || "",
          client_secret: clientSecret || "",
        }),
      });

      if (!res.ok) {
        throw new Error("Falha ao atualizar token do OneDrive: " + (await res.text()));
      }

      const data = await res.json();
      this.accessToken = data.access_token;
      this.expiresAt = Math.floor(Date.now() / 1000) + data.expires_in;

      if (this.onTokenRefresh) {
        await this.onTokenRefresh({
          access_token: this.accessToken,
          refresh_token: this.refreshToken,
          expires_at: this.expiresAt,
        });
      }
    }
    return this.accessToken;
  }

  async createFolder(parentPath: string, folderName: string): Promise<string> {
    const token = await this.getValidToken();
    const parentId = parentPath && parentPath !== "root" ? parentPath : "root";

    const res = await fetch(`https://graph.microsoft.com/v1.0/me/drive/items/${parentId}/children`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: folderName,
        folder: {},
        "@microsoft.graph.conflictBehavior": "fail",
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      if (errData.error?.code === "nameAlreadyExists") {
        // Folder already exists, find and return its ID
        const listRes = await fetch(
          `https://graph.microsoft.com/v1.0/me/drive/items/${parentId}/children?$filter=name eq '${encodeURIComponent(
            folderName
          )}'`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (listRes.ok) {
          const listData = await listRes.json();
          if (listData.value && listData.value.length > 0) {
            return listData.value[0].id;
          }
        }
      }
      throw new Error(`Erro ao criar pasta no OneDrive: ${JSON.stringify(errData)}`);
    }

    const data = await res.json();
    return data.id;
  }

  async listFiles(folderId: string): Promise<StorageFile[]> {
    const token = await this.getValidToken();
    const parentId = folderId && folderId !== "root" ? folderId : "root";

    const res = await fetch(`https://graph.microsoft.com/v1.0/me/drive/items/${parentId}/children`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Erro ao listar arquivos no OneDrive: ${errText}`);
    }

    const data = await res.json();
    return (data.value ?? []).map((e: any) => ({
      id: e.id,
      name: e.name,
      isFolder: !!e.folder,
      size: e.size,
      updatedAt: e.lastModifiedDateTime ? new Date(e.lastModifiedDateTime) : new Date(),
      webViewLink: e.webUrl,
    }));
  }

  async uploadFile(folderId: string, file: Buffer, name: string): Promise<string> {
    const token = await this.getValidToken();
    const parentId = folderId && folderId !== "root" ? folderId : "root";

    const res = await fetch(
      `https://graph.microsoft.com/v1.0/me/drive/items/${parentId}:/${encodeURIComponent(name)}:/content`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/octet-stream",
        },
        body: file as any,
      }
    );

    if (!res.ok) {
      throw new Error(`Erro ao enviar arquivo para o OneDrive: ${await res.text()}`);
    }

    const data = await res.json();
    return data.id;
  }

  async deleteFile(fileId: string): Promise<void> {
    const token = await this.getValidToken();
    const res = await fetch(`https://graph.microsoft.com/v1.0/me/drive/items/${fileId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok && res.status !== 404) {
      throw new Error(`Erro ao excluir arquivo no OneDrive: ${await res.text()}`);
    }
  }

  async getShareableLink(fileId: string): Promise<string> {
    const token = await this.getValidToken();
    const res = await fetch(`https://graph.microsoft.com/v1.0/me/drive/items/${fileId}/createLink`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type: "view",
        scope: "anonymous",
      }),
    });

    if (!res.ok) {
      // Fallback: request the file metadata and return webUrl directly
      const itemRes = await fetch(`https://graph.microsoft.com/v1.0/me/drive/items/${fileId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (itemRes.ok) {
        const itemData = await itemRes.json();
        return itemData.webUrl || "";
      }
      throw new Error(`Erro ao obter link compartilhado do OneDrive: ${await res.text()}`);
    }

    const data = await res.json();
    return data.link.webUrl;
  }
}
