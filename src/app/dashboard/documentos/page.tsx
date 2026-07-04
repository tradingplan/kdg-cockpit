export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";
import { CloudDriveClient } from "@/components/documentos/cloud-drive-client";

export default async function DocumentosPage() {
  const vaultFolderId = process.env.GOOGLE_DRIVE_VAULT_FOLDER_ID || null;
  const links = await prisma.systemLink.findMany({
    orderBy: { createdAt: "asc" },
  });

  const serializedLinks = links.map((l) => ({
    ...l,
    createdAt: l.createdAt.toISOString(),
  }));

  return (
    <CloudDriveClient
      initialLinks={serializedLinks}
      driveVaultFolderId={vaultFolderId}
    />
  );
}
