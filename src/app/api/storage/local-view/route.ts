import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { decrypt } from "@/lib/crypto";
import { UserRole } from "@prisma/client";
import fs from "fs/promises";
import path from "path";

// Simple MIME mapper
function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case ".pdf": return "application/pdf";
    case ".png": return "image/png";
    case ".jpg":
    case ".jpeg": return "image/jpeg";
    case ".gif": return "image/gif";
    case ".webp": return "image/webp";
    case ".svg": return "image/svg+xml";
    case ".txt": return "text/plain";
    case ".html": return "text/html";
    case ".css": return "text/css";
    case ".js": return "application/javascript";
    case ".json": return "application/json";
    case ".md": return "text/markdown";
    default: return "application/octet-stream";
  }
}

export async function GET(req: Request) {
  const authResult = await authorizeRequest([UserRole.ADMIN, UserRole.MANAGER, UserRole.CLIENT]);
  if (!authResult.authorized) return authResult.response;

  const { searchParams } = new URL(req.url);
  const relativePath = searchParams.get("path");

  if (!relativePath) {
    return NextResponse.json({ error: "O parâmetro path é obrigatório." }, { status: 400 });
  }

  // Get active config path
  const activeConfig = await prisma.storageConfig.findFirst({
    where: { isActive: true, provider: "local" },
  });

  if (!activeConfig) {
    return NextResponse.json({ error: "Provedor local não está ativo." }, { status: 400 });
  }

  let localRoot = "";
  try {
    const config = JSON.parse(decrypt(activeConfig.configEnc));
    localRoot = config.localPath;
  } catch (e) {
    return NextResponse.json({ error: "Erro ao carregar configurações locais." }, { status: 500 });
  }

  if (!localRoot) {
    return NextResponse.json({ error: "Caminho raiz local não configurado." }, { status: 400 });
  }

  // Resolve absolute path and prevent traversal
  const absolutePath = path.resolve(path.join(localRoot, relativePath));
  if (!absolutePath.startsWith(path.resolve(localRoot))) {
    return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  }

  try {
    const fileBuffer = await fs.readFile(absolutePath);
    const mimeType = getMimeType(absolutePath);

    return new Response(fileBuffer, {
      headers: {
        "Content-Type": mimeType,
        "Content-Disposition": `inline; filename="${encodeURIComponent(path.basename(absolutePath))}"`,
      },
    });
  } catch (err: any) {
    if (err.code === "ENOENT") {
      return NextResponse.json({ error: "Arquivo não encontrado." }, { status: 404 });
    }
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
