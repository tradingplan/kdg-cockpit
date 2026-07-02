import fs from "fs/promises";
import path from "path";

export interface ObsidianPrompt {
  id: string; // The file name without extension
  title: string;
  body: string;
  tags: string[];
  model: string | null;
  updatedAt: Date;
  clientSlug: string | null; // Indicates which client directory this prompt belongs to
}

export interface ObsidianDocument {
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

      // Clean string wrapping
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }

      // Parse simple brackets array like [tag1, tag2]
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

function getVaultPath(): string | null {
  return process.env.OBSIDIAN_VAULT_PATH || null;
}

// Absolute path to a client's folder inside the vault, or null if the
// vault is not configured. Used to link out to the folder from the UI.
export function getClientFolderPath(clientSlug: string): string | null {
  const vaultPath = getVaultPath();
  if (!vaultPath) return null;
  return path.join(vaultPath, clientSlug);
}

// Helper to list directory contents safely, returns empty if not found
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

// Helper to check if a path is a directory
async function isDirectory(targetPath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(targetPath);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

// Scans prompts in a specific directory
async function scanPromptsInDirectory(dirPath: string, clientSlug: string | null): Promise<ObsidianPrompt[]> {
  const files = await safeReaddir(dirPath);
  const prompts: ObsidianPrompt[] = [];

  for (const file of files) {
    if (!file.endsWith(".md")) continue;

    const filePath = path.join(dirPath, file);
    try {
      const stat = await fs.stat(filePath);
      const content = await fs.readFile(filePath, "utf-8");
      const { data, body } = parseFrontmatter(content);

      const id = path.basename(file, ".md");
      prompts.push({
        id,
        title: data.title || id.replace(/-/g, " "),
        body: body.trim(),
        tags: data.tags || [],
        model: data.model || null,
        updatedAt: stat.mtime,
        clientSlug,
      });
    } catch (err) {
      console.error(`Error reading prompt file ${filePath}:`, err);
    }
  }

  return prompts;
}

// Recursively scans documents in a client directory and its subfolders
// (e.g. Contratos/, Chats/, Anexos/). Skips "Prompts*" dirs since those
// are already covered by getObsidianPrompts.
async function scanDocumentsInDirectory(
  dirPath: string,
  clientSlug: string | null,
  relativeFolder: string = ""
): Promise<ObsidianDocument[]> {
  let entries: import("fs").Dirent[];
  try {
    entries = await fs.readdir(dirPath, { withFileTypes: true });
  } catch (err: any) {
    if (err.code !== "ENOENT") {
      console.error(`Error reading directory at ${dirPath}:`, err);
    }
    return [];
  }

  const documents: ObsidianDocument[] = [];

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
      // Non-markdown file (PDF, DOCX, image, etc.): list it, but it's
      // opened externally instead of parsed/rendered inline.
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
          extension: path.extname(entry.name).slice(1).toLowerCase() || "arquivo",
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

// Flat (non-recursive) scan used only for loose .md files sitting at the
// vault root, outside any client folder.
async function scanRootDocuments(vaultPath: string): Promise<ObsidianDocument[]> {
  const files = await safeReaddir(vaultPath);
  const documents: ObsidianDocument[] = [];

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
          extension: path.extname(file).slice(1).toLowerCase() || "arquivo",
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

export async function getObsidianPrompts(clientSlug?: string): Promise<ObsidianPrompt[]> {
  const vaultPath = getVaultPath();
  if (!vaultPath) {
    console.warn("OBSIDIAN_VAULT_PATH is not configured in .env");
    return [];
  }

  // Case A: Read specific client prompts
  if (clientSlug) {
    const clientDir = path.join(vaultPath, clientSlug);
    const subdirs = await safeReaddir(clientDir);
    const promptsDirName = subdirs.find((d) => d.toLowerCase().startsWith("prompts")) || "Prompts";
    const clientPromptsDir = path.join(clientDir, promptsDirName);
    return scanPromptsInDirectory(clientPromptsDir, clientSlug);
  }

  // Case B: Read global prompts (aggregate all clients)
  try {
    const clients = await safeReaddir(vaultPath);
    let allPrompts: ObsidianPrompt[] = [];

    for (const clientName of clients) {
      const clientPath = path.join(vaultPath, clientName);
      if (!(await isDirectory(clientPath))) continue;

      // We skip system/hidden directories of Obsidian like .obsidian
      if (clientName.startsWith(".")) continue;
      if (clientName === "Prompts" || clientName === "Documentos") continue;

      const subdirs = await safeReaddir(clientPath);
      const promptsDirName = subdirs.find((d) => d.toLowerCase().startsWith("prompts"));
      if (promptsDirName) {
        const clientPromptsDir = path.join(clientPath, promptsDirName);
        const clientPrompts = await scanPromptsInDirectory(clientPromptsDir, clientName);
        allPrompts = allPrompts.concat(clientPrompts);
      }
    }

    // Also look at the root Prompts directory if any (backward compatibility)
    const rootPrompts = await scanPromptsInDirectory(path.join(vaultPath, "Prompts"), null);
    allPrompts = allPrompts.concat(rootPrompts);

    return allPrompts.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  } catch (err) {
    console.error("Error reading global Obsidian prompts:", err);
    return [];
  }
}

export async function getObsidianDocuments(clientSlug?: string): Promise<ObsidianDocument[]> {
  const vaultPath = getVaultPath();
  if (!vaultPath) {
    console.warn("OBSIDIAN_VAULT_PATH is not configured in .env");
    return [];
  }

  // Case A: Read specific client documents (directly from client directory)
  if (clientSlug) {
    const clientDir = path.join(vaultPath, clientSlug);
    return scanDocumentsInDirectory(clientDir, clientSlug);
  }

  // Case B: Read global documents (aggregate all clients)
  try {
    const clients = await safeReaddir(vaultPath);
    let allDocuments: ObsidianDocument[] = [];

    for (const clientName of clients) {
      const clientPath = path.join(vaultPath, clientName);
      if (!(await isDirectory(clientPath))) continue;
      if (clientName.startsWith(".")) continue;
      if (clientName === "Prompts" || clientName === "Documentos") continue;

      const clientDocs = await scanDocumentsInDirectory(clientPath, clientName);
      allDocuments = allDocuments.concat(clientDocs);
    }

    // Also look at loose .md files sitting directly at the vault root
    const rootDocs = await scanRootDocuments(vaultPath);
    allDocuments = allDocuments.concat(rootDocs);

    return allDocuments.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  } catch (err) {
    console.error("Error reading global Obsidian documents:", err);
    return [];
  }
}

export async function saveObsidianPrompt(
  clientSlug: string | null,
  id: string,
  title: string,
  body: string,
  tags: string[],
  model: string | null
): Promise<void> {
  const vaultPath = getVaultPath();
  if (!vaultPath) throw new Error("Obsidian Vault path not configured");

  // Determine saving directory name under client folder
  let promptsDirName = "Prompts";
  if (clientSlug) {
    const clientDir = path.join(vaultPath, clientSlug);
    const subdirs = await safeReaddir(clientDir);
    const existingPromptsDir = subdirs.find((d) => d.toLowerCase().startsWith("prompts"));
    if (existingPromptsDir) {
      promptsDirName = existingPromptsDir;
    }
  }

  const promptsDir = clientSlug
    ? path.join(vaultPath, clientSlug, promptsDirName)
    : path.join(vaultPath, "Prompts");

  // Create folder recursively if it does not exist
  await fs.mkdir(promptsDir, { recursive: true });

  const filePath = path.join(promptsDir, `${id}.md`);

  const frontmatter = [
    "---",
    `title: "${title.replace(/"/g, '\\"')}"`,
    `tags: [${tags.map((t) => `"${t.replace(/"/g, '\\"')}"`).join(", ")}]`,
    model ? `model: "${model.replace(/"/g, '\\"')}"` : "model: null",
    "---",
    "",
    body.trim(),
  ].join("\n");

  await fs.writeFile(filePath, frontmatter, "utf-8");
}

export async function deleteObsidianPrompt(clientSlug: string | null, id: string): Promise<void> {
  const vaultPath = getVaultPath();
  if (!vaultPath) throw new Error("Obsidian Vault path not configured");

  let promptsDirName = "Prompts";
  if (clientSlug) {
    const clientDir = path.join(vaultPath, clientSlug);
    const subdirs = await safeReaddir(clientDir);
    const existingPromptsDir = subdirs.find((d) => d.toLowerCase().startsWith("prompts"));
    if (existingPromptsDir) {
      promptsDirName = existingPromptsDir;
    }
  }

  const promptsDir = clientSlug
    ? path.join(vaultPath, clientSlug, promptsDirName)
    : path.join(vaultPath, "Prompts");

  const filePath = path.join(promptsDir, `${id}.md`);
  await fs.unlink(filePath);
}
