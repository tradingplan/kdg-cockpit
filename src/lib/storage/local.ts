import fs from "fs/promises";
import path from "path";
import { StorageFile, StorageProvider } from "./types";

export class LocalStorageProvider implements StorageProvider {
  private rootPath: string;

  constructor(rootPath: string) {
    this.rootPath = rootPath;
  }

  private resolvePath(folderOrFileId: string): string {
    if (!folderOrFileId || folderOrFileId === "/" || folderOrFileId === "root") {
      return this.rootPath;
    }
    // Prevent path traversal
    const resolved = path.resolve(path.join(this.rootPath, folderOrFileId));
    if (!resolved.startsWith(path.resolve(this.rootPath))) {
      throw new Error("Acesso negado: Caminho fora da raiz.");
    }
    return resolved;
  }

  private getRelativeId(absolutePath: string): string {
    const relative = path.relative(this.rootPath, absolutePath);
    return relative.replace(/\\/g, "/"); // normalize separator
  }

  async createFolder(parentPath: string, folderName: string): Promise<string> {
    const fullParent = this.resolvePath(parentPath);
    const fullPath = path.join(fullParent, folderName);
    await fs.mkdir(fullPath, { recursive: true });
    return this.getRelativeId(fullPath);
  }

  async listFiles(folderId: string): Promise<StorageFile[]> {
    const fullPath = this.resolvePath(folderId);
    try {
      const entries = await fs.readdir(fullPath, { withFileTypes: true });
      const files: StorageFile[] = [];
      for (const entry of entries) {
        if (entry.name.startsWith(".")) continue;
        const entryPath = path.join(fullPath, entry.name);
        try {
          const stat = await fs.stat(entryPath);
          files.push({
            id: this.getRelativeId(entryPath),
            name: entry.name,
            isFolder: entry.isDirectory(),
            size: entry.isFile() ? stat.size : undefined,
            updatedAt: stat.mtime,
            webViewLink: `/api/storage/local-view?path=${encodeURIComponent(this.getRelativeId(entryPath))}`
          });
        } catch (e) {
          console.error(`Error reading stat for ${entryPath}:`, e);
        }
      }
      return files;
    } catch (err: any) {
      if (err.code === "ENOENT") return [];
      throw err;
    }
  }

  async uploadFile(folderId: string, file: Buffer, name: string): Promise<string> {
    const fullParent = this.resolvePath(folderId);
    const fullPath = path.join(fullParent, name);
    await fs.writeFile(fullPath, file);
    return this.getRelativeId(fullPath);
  }

  async deleteFile(fileId: string): Promise<void> {
    const fullPath = this.resolvePath(fileId);
    const stat = await fs.stat(fullPath);
    if (stat.isDirectory()) {
      await fs.rm(fullPath, { recursive: true, force: true });
    } else {
      await fs.unlink(fullPath);
    }
  }

  async getShareableLink(fileId: string): Promise<string> {
    return `/api/storage/local-view?path=${encodeURIComponent(fileId)}`;
  }
}
