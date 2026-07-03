import fs from "fs/promises";
import path from "path";
import { prisma } from "./db";
import {
  type DriveClient,
  FOLDER_MIME,
  getDriveClient,
  findChildByName,
  findChildFolder,
  createFolder,
} from "./google-drive";

export interface SyncStats {
  foldersCreated: number;
  filesCreated: number;
  filesUpdated: number;
  filesSkipped: number;
  promptsUpserted: number;
  errors: string[];
}

function mimeTypeFor(filename: string): string {
  return filename.endsWith(".md") ? "text/markdown" : "application/octet-stream";
}

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// Simple YAML Frontmatter parser to avoid external dependencies
function parseFrontmatter(content: string): { data: Record<string, any>; body: string } {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/);
  if (!match) {
    return { data: {}, body: content };
  }
  const yamlStr = match[1];
  const body = content.slice(match[0].length);
  const data: Record<string, any> = {};

  yamlStr.split(/\r?\n/).forEach((line) => {
    const partMatch = line.match(/^([^:]+):\s*(.*)$/);
    if (partMatch) {
      const key = partMatch[1].trim();
      let val: any = partMatch[2].trim();

      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }

      if (val.startsWith("[") && val.endsWith("]")) {
        val = val
          .slice(1, -1)
          .split(",")
          .map((s: string) => s.trim().replace(/^['"]|['"]$/g, ""))
          .filter(Boolean);
      }

      data[key] = val;
    }
  });

  return { data, body };
}

// Keeps the Prompt shown in the Cockpit in sync with a prompt file edited
// directly in Obsidian (bypassing the Cockpit's own editor). `clientSlug` is
// the name of the top-level vault folder the file was found under, matched
// against Client.slug so it shows up under the right client tab even though
// it was never linked to a project.
async function upsertPromptFromLocalFile(
  localPath: string,
  filename: string,
  stats: SyncStats,
  clientSlug: string | null,
  isGlobal: boolean = false,
  folder: string | null = null
): Promise<void> {
  try {
    const content = await fs.readFile(localPath, "utf-8");
    const { data, body } = parseFrontmatter(content);
    const title = data.title || filename.slice(0, -3).replace(/-/g, " ");
    const id = toSlug(title);
    const tags = JSON.stringify(data.tags || []);
    const model = data.model || null;
    const client = clientSlug ? await prisma.client.findUnique({ where: { slug: clientSlug } }) : null;
    const clientId = client?.id ?? null;

    await prisma.prompt.upsert({
      where: { id },
      create: { id, title, body: body.trim(), tags, model, clientId, isGlobal, folder },
      update: { title, body: body.trim(), tags, model, clientId, isGlobal, folder },
    });
    stats.promptsUpserted++;
  } catch (err) {
    stats.errors.push(`${localPath} (prompt no banco): ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function syncFolder(
  drive: DriveClient,
  localDir: string,
  driveFolderId: string,
  stats: SyncStats,
  isPromptsFolder: boolean = false,
  clientSlug: string | null = null,
  isGlobalPrompts: boolean = false,
  globalSubfolder: string | null = null
): Promise<void> {
  const entries = await fs.readdir(localDir, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const localPath = path.join(localDir, entry.name);

    if (entry.isDirectory()) {
      try {
        let driveFolder = await findChildFolder(drive, driveFolderId, (name) => name === entry.name);
        if (!driveFolder) {
          const id = await createFolder(drive, driveFolderId, entry.name);
          driveFolder = { id, name: entry.name, mimeType: FOLDER_MIME, modifiedTime: "", webViewLink: null };
          stats.foldersCreated++;
        }
        const isGlobalPromptsFolder = clientSlug === null && entry.name.toLowerCase() === "global-prompts";
        const childIsGlobalPrompts = isGlobalPrompts || isGlobalPromptsFolder;
        
        let childGlobalSubfolder = globalSubfolder;
        if (isGlobalPromptsFolder) {
          childGlobalSubfolder = null;
        } else if (isGlobalPrompts && globalSubfolder === null) {
          childGlobalSubfolder = entry.name;
        }

        const isGlobalArea = entry.name.toLowerCase().startsWith("global-");
        const childClientSlug = clientSlug === null 
          ? (isGlobalArea ? null : entry.name) 
          : clientSlug;

        await syncFolder(
          drive,
          localPath,
          driveFolder.id,
          stats,
          childIsGlobalPrompts,
          childClientSlug,
          childIsGlobalPrompts,
          childGlobalSubfolder
        );
      } catch (err) {
        stats.errors.push(`${localPath}: ${err instanceof Error ? err.message : String(err)}`);
      }
      continue;
    }

    const isMarkdown = entry.name.endsWith(".md");
    if (isPromptsFolder && isMarkdown) {
      await upsertPromptFromLocalFile(localPath, entry.name, stats, clientSlug, isGlobalPrompts, globalSubfolder);
    }

    try {
      const stat = await fs.stat(localPath);
      const existing = await findChildByName(drive, driveFolderId, entry.name);

      if (!existing) {
        const content = await fs.readFile(localPath);
        await drive.files.create({
          requestBody: { name: entry.name, parents: [driveFolderId] },
          media: { mimeType: mimeTypeFor(entry.name), body: content },
        });
        stats.filesCreated++;
        continue;
      }

      const driveModified = new Date(existing.modifiedTime).getTime();
      if (stat.mtimeMs <= driveModified) {
        stats.filesSkipped++;
        continue;
      }

      const content = await fs.readFile(localPath);
      await drive.files.update({
        fileId: existing.id,
        media: { mimeType: mimeTypeFor(entry.name), body: content },
      });
      stats.filesUpdated++;
    } catch (err) {
      stats.errors.push(`${localPath}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}

// One-way push: mirrors the local vault into the Drive vault folder,
// creating/updating what changed locally. Never deletes from Drive, and
// never overwrites a Drive file that is newer than its local counterpart
// (protects edits made directly through the Cockpit's prompt editor).
// Files inside a "Prompts*" folder are also upserted into the Prompt table
// so prompts authored directly in Obsidian show up in the Cockpit.
export async function syncVaultToDrive(
  userId: string,
  localVaultPath: string,
  driveVaultFolderId: string
): Promise<SyncStats> {
  const stats: SyncStats = {
    foldersCreated: 0,
    filesCreated: 0,
    filesUpdated: 0,
    filesSkipped: 0,
    promptsUpserted: 0,
    errors: [],
  };
  const drive = await getDriveClient(userId);
  await syncFolder(drive, localVaultPath, driveVaultFolderId, stats);
  return stats;
}
