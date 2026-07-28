import { StorageProvider } from "./types";

export async function initializeClientFolders(
  provider: StorageProvider,
  clientName: string
): Promise<string> {
  // 1. Create /Clientes
  let clientesId = "root";
  try {
    clientesId = await provider.createFolder("root", "Clientes");
  } catch (e) {
    // Fallback: list root files and find "Clientes"
    const rootFiles = await provider.listFiles("root");
    const existing = rootFiles.find(
      (f) => f.name === "Clientes" && f.isFolder
    );
    if (existing) {
      clientesId = existing.id;
    } else {
      throw e;
    }
  }

  // 2. Create /Clientes/<Client Name>
  const clientFolderId = await provider.createFolder(clientesId, clientName);

  // 3. Create subfolders: Documentos and Links Úteis
  const documentosId = await provider.createFolder(clientFolderId, "Documentos");
  await provider.createFolder(clientFolderId, "Links Úteis");

  // 4. Create subfolders of Documentos: Propostas, Contratos, Reuniões, Notas
  await provider.createFolder(documentosId, "Propostas");
  await provider.createFolder(documentosId, "Contratos");
  await provider.createFolder(documentosId, "Reuniões");
  await provider.createFolder(documentosId, "Notas");

  return clientFolderId;
}

export async function initializeProjectFolders(
  provider: StorageProvider,
  clientFolderId: string,
  projectName: string
): Promise<string> {
  // 1. Create project folder inside the client's folder
  const projectFolderId = await provider.createFolder(clientFolderId, projectName);

  // 2. Create subfolders: Briefing, Documentação, Reuniões, Notas
  await provider.createFolder(projectFolderId, "Briefing");
  await provider.createFolder(projectFolderId, "Documentação");
  await provider.createFolder(projectFolderId, "Reuniões");
  await provider.createFolder(projectFolderId, "Notas");

  return projectFolderId;
}
