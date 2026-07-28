export interface StorageFile {
  id: string; // ID or path (depending on the provider)
  name: string;
  isFolder: boolean;
  mimeType?: string;
  size?: number;
  updatedAt: Date;
  webViewLink?: string | null;
}

export interface StorageProvider {
  createFolder(parentPath: string, folderName: string): Promise<string>;
  listFiles(folderId: string): Promise<StorageFile[]>;
  uploadFile(folderId: string, file: Buffer, name: string): Promise<string>;
  deleteFile(fileId: string): Promise<void>;
  getShareableLink(fileId: string): Promise<string>;
}
