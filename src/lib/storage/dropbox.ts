import { StorageFile, StorageProvider } from "./types";

export class DropboxStorageProvider implements StorageProvider {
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
      const clientId = process.env.STORAGE_DROPBOX_CLIENT_ID;
      const clientSecret = process.env.STORAGE_DROPBOX_CLIENT_SECRET;

      const res = await fetch("https://api.dropboxapi.com/oauth2/token", {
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
        throw new Error("Falha ao atualizar token do Dropbox: " + (await res.text()));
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
    let cleanParent = parentPath || "";
    if (cleanParent === "root" || cleanParent === "/") {
      cleanParent = "";
    }
    
    // Normalize path to start with / for Dropbox
    let folderPath = `${cleanParent}/${folderName}`;
    if (!folderPath.startsWith("/")) {
      folderPath = "/" + folderPath;
    }

    const res = await fetch("https://api.dropboxapi.com/2/files/create_folder_v2", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        path: folderPath,
        autorename: false,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      if (errText.includes("path/conflict/folder") || errText.includes("path/conflict/file")) {
        return folderPath.toLowerCase();
      }
      throw new Error(`Erro ao criar pasta no Dropbox: ${errText}`);
    }

    const data = await res.json();
    return data.metadata.path_lower;
  }

  async listFiles(folderId: string): Promise<StorageFile[]> {
    const token = await this.getValidToken();
    let cleanPath = folderId || "";
    if (cleanPath === "root" || cleanPath === "/") {
      cleanPath = "";
    }

    // Dropbox requires paths to start with / (unless it's the root empty path)
    if (cleanPath && !cleanPath.startsWith("/")) {
      cleanPath = "/" + cleanPath;
    }

    const res = await fetch("https://api.dropboxapi.com/2/files/list_folder", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        path: cleanPath,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      if (errText.includes("path/not_found")) {
        return [];
      }
      throw new Error(`Erro ao listar arquivos no Dropbox: ${errText}`);
    }

    const data = await res.json();
    return (data.entries ?? []).map((e: any) => ({
      id: e.path_lower,
      name: e.name,
      isFolder: e[".tag"] === "folder",
      size: e.size,
      updatedAt: e.client_modified ? new Date(e.client_modified) : new Date(),
      webViewLink: `/api/storage/dropbox-view?path=${encodeURIComponent(e.path_lower)}`,
    }));
  }

  async uploadFile(folderId: string, file: Buffer, name: string): Promise<string> {
    const token = await this.getValidToken();
    let cleanPath = folderId || "";
    if (cleanPath === "root" || cleanPath === "/") {
      cleanPath = "";
    }

    let filePath = `${cleanPath}/${name}`;
    if (!filePath.startsWith("/")) {
      filePath = "/" + filePath;
    }

    const res = await fetch("https://content.dropboxapi.com/2/files/upload", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/octet-stream",
        "Dropbox-API-Arg": JSON.stringify({
          path: filePath,
          mode: "overwrite",
          autorename: false,
          mute: false,
        }),
      },
      body: file as any,
    });

    if (!res.ok) {
      throw new Error(`Erro ao enviar arquivo para o Dropbox: ${await res.text()}`);
    }

    const data = await res.json();
    return data.path_lower;
  }

  async deleteFile(fileId: string): Promise<void> {
    const token = await this.getValidToken();
    const res = await fetch("https://api.dropboxapi.com/2/files/delete_v2", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        path: fileId,
      }),
    });

    if (!res.ok) {
      throw new Error(`Erro ao excluir arquivo no Dropbox: ${await res.text()}`);
    }
  }

  async getShareableLink(fileId: string): Promise<string> {
    const token = await this.getValidToken();
    
    // Check if shared link already exists
    const listRes = await fetch("https://api.dropboxapi.com/2/sharing/list_shared_links", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        path: fileId,
        direct_only: true,
      }),
    });

    if (listRes.ok) {
      const listData = await listRes.json();
      if (listData.links && listData.links.length > 0) {
        return listData.links[0].url.replace("?dl=0", "?dl=1"); // Direct download link or view link
      }
    }

    // Create shared link if not exists
    const createRes = await fetch("https://api.dropboxapi.com/2/sharing/create_shared_link_with_settings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        path: fileId,
        settings: {
          requested_visibility: "public",
        },
      }),
    });

    if (!createRes.ok) {
      throw new Error(`Erro ao obter link compartilhado do Dropbox: ${await createRes.text()}`);
    }

    const createData = await createRes.json();
    return createData.url.replace("?dl=0", "?dl=1");
  }
}
