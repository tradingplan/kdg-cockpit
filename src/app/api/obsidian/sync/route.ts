import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { syncVaultToDrive } from "@/lib/vault-sync";

export async function POST() {
  const localVaultPath = process.env.OBSIDIAN_VAULT_PATH;
  const driveVaultFolderId = process.env.GOOGLE_DRIVE_VAULT_FOLDER_ID;

  if (!localVaultPath) {
    return NextResponse.json(
      { error: "OBSIDIAN_VAULT_PATH não configurado — a sincronização só funciona rodando localmente." },
      { status: 400 }
    );
  }
  if (!driveVaultFolderId) {
    return NextResponse.json({ error: "GOOGLE_DRIVE_VAULT_FOLDER_ID não configurado." }, { status: 400 });
  }

  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  try {
    const stats = await syncVaultToDrive(userId, localVaultPath, driveVaultFolderId);
    return NextResponse.json(stats);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro ao sincronizar o vault.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
