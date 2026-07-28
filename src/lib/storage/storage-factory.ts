import { prisma } from "../db";
import { decrypt, encrypt } from "../crypto";
import { StorageProvider } from "./types";
import { LocalStorageProvider } from "./local";
import { GoogleDriveStorageProvider } from "./google-drive";
import { DropboxStorageProvider } from "./dropbox";
import { OneDriveStorageProvider } from "./onedrive";

export async function getActiveStorageProvider(): Promise<StorageProvider | null> {
  const activeConfig = await prisma.storageConfig.findFirst({
    where: { isActive: true },
  });

  if (!activeConfig) {
    return null;
  }

  const { provider, configEnc } = activeConfig;

  let config: any = {};
  try {
    config = JSON.parse(decrypt(configEnc));
  } catch (e) {
    console.error("Falha ao descriptografar config do StorageProvider:", e);
    return null;
  }

  const updateConfigTokens = async (tokens: any) => {
    const updatedConfig = { ...config, ...tokens };
    await prisma.storageConfig.update({
      where: { id: activeConfig.id },
      data: {
        configEnc: encrypt(JSON.stringify(updatedConfig)),
      },
    });
  };

  switch (provider) {
    case "local":
      if (!config.localPath) {
        throw new Error("Caminho local não configurado.");
      }
      return new LocalStorageProvider(config.localPath);

    case "google-drive":
      if (!config.access_token) {
        throw new Error("Tokens do Google Drive não configurados.");
      }
      return new GoogleDriveStorageProvider(
        config.access_token,
        config.refresh_token,
        config.expires_at,
        updateConfigTokens
      );

    case "dropbox":
      if (!config.access_token) {
        throw new Error("Tokens do Dropbox não configurados.");
      }
      return new DropboxStorageProvider(
        config.access_token,
        config.refresh_token,
        config.expires_at,
        updateConfigTokens
      );

    case "onedrive":
      if (!config.access_token) {
        throw new Error("Tokens do OneDrive não configurados.");
      }
      return new OneDriveStorageProvider(
        config.access_token,
        config.refresh_token,
        config.expires_at,
        updateConfigTokens
      );

    default:
      throw new Error(`Provedor de armazenamento desconhecido: ${provider}`);
  }
}
