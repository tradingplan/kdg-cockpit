import fs from "fs/promises";
import path from "path";

// Reads the Obsidian vault directly from local disk (no Google API, no
// OAuth). Only ever works when running locally with OBSIDIAN_VAULT_PATH set
// — on Vercel that env var is never configured, so this always returns an
// empty list there instead of failing.

export interface LocalDocument {
  id: string; // Relative path from the client folder (without extension for markdown)
  title: string;
  body: string; // Parsed markdown content; empty for non-markdown files
  updatedAt: Date;
  clientSlug: string | null;
  folder: string | null; // Subfolder relative to the client folder, e.g. "Contratos"
  isMarkdown: boolean;
  extension: string; // "md", "pdf", "docx", etc.
  path: string | null; // Absolute filesystem path; used to open non-markdown files via /api/obsidian/open. Null for markdown.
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

function getExtension(name: string): string {
  const idx = name.lastIndexOf(".");
  if (idx <= 0) return "arquivo";
  return name.slice(idx + 1).toLowerCase();
}

function getVaultPath(): string | null {
  return process.env.OBSIDIAN_VAULT_PATH || null;
}

export function getClientFolderPath(clientSlug: string): string | null {
  const vaultPath = getVaultPath();
  if (!vaultPath) return null;
  return path.join(vaultPath, clientSlug);
}

async function safeReaddir(dirPath: string): Promise<string[]> {
  try {
    return await fs.readdir(dirPath);
  } catch (err: any) {
    if (err.code !== "ENOENT") {
      console.error(`Error reading directory at ${dirPath}:`, err);
    }
    return [];
  }
}

async function isDirectory(targetPath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(targetPath);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

// Recursively scans documents in a client folder and its subfolders
// (e.g. Contratos/, Chats/, Anexos/). Skips "Prompts*" folders since those
// are managed separately (DB-backed Prompts feature).
async function scanDocumentsInDirectory(
  dirPath: string,
  clientSlug: string | null,
  relativeFolder: string = ""
): Promise<LocalDocument[]> {
  let entries: import("fs").Dirent[];
  try {
    entries = await fs.readdir(dirPath, { withFileTypes: true });
  } catch (err: any) {
    if (err.code !== "ENOENT") {
      console.error(`Error reading directory at ${dirPath}:`, err);
    }
    return [];
  }

  const documents: LocalDocument[] = [];

  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const entryPath = path.join(dirPath, entry.name);

    if (entry.isDirectory()) {
      if (entry.name.toLowerCase().startsWith("prompts")) continue;
      const nestedFolder = relativeFolder ? `${relativeFolder}/${entry.name}` : entry.name;
      const nestedDocs = await scanDocumentsInDirectory(entryPath, clientSlug, nestedFolder);
      documents.push(...nestedDocs);
      continue;
    }

    const isMarkdown = entry.name.endsWith(".md");

    if (!isMarkdown) {
      try {
        const stat = await fs.stat(entryPath);
        const fileId = relativeFolder ? `${relativeFolder}/${entry.name}` : entry.name;
        documents.push({
          id: fileId,
          title: entry.name,
          body: "",
          updatedAt: stat.mtime,
          clientSlug,
          folder: relativeFolder || null,
          isMarkdown: false,
          extension: getExtension(entry.name),
          path: entryPath,
        });
      } catch (err) {
        console.error(`Error reading file stats ${entryPath}:`, err);
      }
      continue;
    }

    try {
      const stat = await fs.stat(entryPath);
      const content = await fs.readFile(entryPath, "utf-8");
      const { data, body } = parseFrontmatter(content);

      const baseId = path.basename(entry.name, ".md");
      const id = relativeFolder ? `${relativeFolder}/${baseId}` : baseId;
      documents.push({
        id,
        title: data.title || baseId.replace(/-/g, " "),
        body: body.trim(),
        updatedAt: stat.mtime,
        clientSlug,
        folder: relativeFolder || null,
        isMarkdown: true,
        extension: "md",
        path: null,
      });
    } catch (err) {
      console.error(`Error reading document file ${entryPath}:`, err);
    }
  }

  return documents;
}

// Flat (non-recursive) scan used only for loose files sitting at the vault
// root, outside any client folder.
async function scanRootDocuments(vaultPath: string): Promise<LocalDocument[]> {
  const files = await safeReaddir(vaultPath);
  const documents: LocalDocument[] = [];

  for (const file of files) {
    const filePath = path.join(vaultPath, file);
    const isMarkdown = file.endsWith(".md");

    if (!isMarkdown) {
      try {
        const stat = await fs.stat(filePath);
        if (stat.isDirectory()) continue;
        documents.push({
          id: file,
          title: file,
          body: "",
          updatedAt: stat.mtime,
          clientSlug: null,
          folder: null,
          isMarkdown: false,
          extension: getExtension(file),
          path: filePath,
        });
      } catch (err) {
        console.error(`Error reading file stats ${filePath}:`, err);
      }
      continue;
    }

    try {
      const stat = await fs.stat(filePath);
      const content = await fs.readFile(filePath, "utf-8");
      const { data, body } = parseFrontmatter(content);

      const id = path.basename(file, ".md");
      documents.push({
        id,
        title: data.title || id.replace(/-/g, " "),
        body: body.trim(),
        updatedAt: stat.mtime,
        clientSlug: null,
        folder: null,
        isMarkdown: true,
        extension: "md",
        path: null,
      });
    } catch (err) {
      console.error(`Error reading document file ${filePath}:`, err);
    }
  }

  return documents;
}

export async function getLocalVaultDocuments(clientSlug?: string): Promise<LocalDocument[]> {
  const vaultPath = getVaultPath();
  if (!vaultPath) return [];

  if (clientSlug) {
    const clientDir = path.join(vaultPath, clientSlug);
    return scanDocumentsInDirectory(clientDir, clientSlug);
  }

  try {
    const entries = await safeReaddir(vaultPath);
    let allDocuments: LocalDocument[] = [];

    for (const entryName of entries) {
      const entryPath = path.join(vaultPath, entryName);
      if (!(await isDirectory(entryPath))) continue;
      if (entryName.startsWith(".")) continue;
      if (entryName === "Prompts" || entryName === "Documentos" || entryName.toLowerCase().startsWith("global-")) continue;

      const clientDocs = await scanDocumentsInDirectory(entryPath, entryName);
      allDocuments = allDocuments.concat(clientDocs);
    }

    const rootDocs = await scanRootDocuments(vaultPath);
    allDocuments = allDocuments.concat(rootDocs);

    return allDocuments.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  } catch (err) {
    console.error("Error reading local vault documents:", err);
    return [];
  }
}
