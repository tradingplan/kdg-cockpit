import { NextResponse } from "next/server";
import path from "path";
import open from "open";
import { z } from "zod";

const schema = z.object({ path: z.string().min(1) });

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Caminho inválido" }, { status: 400 });
  }

  const vaultPath = process.env.OBSIDIAN_VAULT_PATH || path.join(process.cwd(), "vault-kdg-cockpit");
  if (!vaultPath) {
    return NextResponse.json({ error: "Vault local não configurado" }, { status: 400 });
  }

  const resolvedVaultPath = path.resolve(vaultPath);
  const requestedPath = path.resolve(parsed.data.path);

  // Only allow opening paths that live inside the configured vault.
  if (requestedPath !== resolvedVaultPath && !requestedPath.startsWith(resolvedVaultPath + path.sep)) {
    return NextResponse.json({ error: "Caminho fora do vault" }, { status: 403 });
  }

  try {
    await open(requestedPath);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro ao abrir arquivo";
    return NextResponse.json({ error: `Erro ao abrir: ${message}` }, { status: 500 });
  }
}
