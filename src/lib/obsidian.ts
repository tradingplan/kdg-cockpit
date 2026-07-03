import {
  type DriveClient,
  getDriveClient,
  findChildByName,
  findChildFolder,
  createFolder,
} from "./google-drive";

function getVaultFolderId(): string | null {
  return process.env.GOOGLE_DRIVE_VAULT_FOLDER_ID || null;
}

async function getOrCreatePromptsFolder(
  drive: DriveClient,
  vaultFolderId: string,
  clientSlug: string | null,
  folder: string | null = null
): Promise<string> {
  const parentId = clientSlug ? (await findChildByName(drive, vaultFolderId, clientSlug))?.id : vaultFolderId;
  if (!parentId) throw new Error(`Pasta do cliente "${clientSlug}" não encontrada no Drive`);

  const mainFolderName = clientSlug ? "Prompts" : "global-prompts";
  const existingMain = clientSlug
    ? await findChildFolder(drive, parentId, (name) => name.toLowerCase().startsWith("prompts"))
    : await findChildByName(drive, parentId, mainFolderName);
  
  let mainFolderId = "";
  if (existingMain) {
    mainFolderId = existingMain.id;
  } else {
    mainFolderId = await createFolder(drive, parentId, mainFolderName);
  }

  if (!clientSlug && folder) {
    const existingSub = await findChildByName(drive, mainFolderId, folder);
    if (existingSub) {
      return existingSub.id;
    }
    return createFolder(drive, mainFolderId, folder);
  }

  return mainFolderId;
}

// Mirrors a Prompt saved through the Cockpit into the matching .md file in
// the Drive vault (best-effort — callers should not let failures here block
// saving the prompt to the database, which is the source of truth).
export async function saveObsidianPrompt(
  userId: string,
  clientSlug: string | null,
  id: string,
  title: string,
  body: string,
  tags: string[],
  model: string | null,
  folder: string | null = null
): Promise<void> {
  const vaultFolderId = getVaultFolderId();
  if (!vaultFolderId) throw new Error("Google Drive vault não configurado");

  const drive = await getDriveClient(userId);
  const promptsFolderId = await getOrCreatePromptsFolder(drive, vaultFolderId, clientSlug, folder);

  const frontmatter = [
    "---",
    `title: "${title.replace(/"/g, '\\"')}"`,
    `tags: [${tags.map((t) => `"${t.replace(/"/g, '\\"')}"`).join(", ")}]`,
    model ? `model: "${model.replace(/"/g, '\\"')}"` : "model: null",
    "---",
    "",
    body.trim(),
  ].join("\n");

  const filename = `${id}.md`;
  const existingFile = await findChildByName(drive, promptsFolderId, filename);

  if (existingFile) {
    await drive.files.update({
      fileId: existingFile.id,
      media: { mimeType: "text/markdown", body: frontmatter },
    });
  } else {
    await drive.files.create({
      requestBody: { name: filename, parents: [promptsFolderId], mimeType: "text/markdown" },
      media: { mimeType: "text/markdown", body: frontmatter },
    });
  }
}

export async function deleteObsidianPrompt(
  userId: string,
  clientSlug: string | null,
  id: string,
  folder: string | null = null
): Promise<void> {
  const vaultFolderId = getVaultFolderId();
  if (!vaultFolderId) throw new Error("Google Drive vault não configurado");

  const drive = await getDriveClient(userId);

  const parentId = clientSlug ? (await findChildByName(drive, vaultFolderId, clientSlug))?.id : vaultFolderId;
  if (!parentId) return;

  let promptsFolderId = "";
  if (clientSlug) {
    const promptsFolder = await findChildFolder(drive, parentId, (name) => name.toLowerCase().startsWith("prompts"));
    if (!promptsFolder) return;
    promptsFolderId = promptsFolder.id;
  } else {
    try {
      promptsFolderId = await getOrCreatePromptsFolder(drive, vaultFolderId, null, folder);
    } catch {
      return;
    }
  }

  const file = await findChildByName(drive, promptsFolderId, `${id}.md`);
  if (file) {
    await drive.files.delete({ fileId: file.id });
  }
}
