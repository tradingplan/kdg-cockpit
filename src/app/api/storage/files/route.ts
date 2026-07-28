import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/auth-helpers";
import { getActiveStorageProvider } from "@/lib/storage/storage-factory";
import { prisma } from "@/lib/db";
import { UserRole } from "@prisma/client";

// Validate if the requested folderId is a child of the client's root folder
async function validateClientAccess(
  provider: any,
  providerType: string,
  folderId: string,
  clientFolderId: string
): Promise<boolean> {
  if (!folderId || folderId === "root") return false;
  if (folderId === clientFolderId) return true;

  if (providerType === "local" || providerType === "dropbox") {
    // Path-based hierarchy check
    return folderId.toLowerCase().startsWith(clientFolderId.toLowerCase());
  }

  if (providerType === "google-drive") {
    try {
      let currentId = folderId;
      const visited = new Set<string>();
      // Limit search depth to prevent infinite loops (max 5 levels)
      for (let i = 0; i < 5; i++) {
        if (currentId === clientFolderId) return true;
        if (visited.has(currentId)) return false;
        visited.add(currentId);

        const res = await provider.drive.files.get({
          fileId: currentId,
          fields: "parents",
        });
        const parents = res.data.parents;
        if (!parents || parents.length === 0) return false;
        currentId = parents[0];
      }
    } catch (e) {
      console.error("Error validating Google Drive client path:", e);
      return false;
    }
  }

  if (providerType === "onedrive") {
    try {
      const token = await provider.getValidToken();
      const res = await fetch(`https://graph.microsoft.com/v1.0/me/drive/items/${folderId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return false;
      const data = await res.json();
      const parentPath = data.parentReference?.path || "";

      const rootRes = await fetch(`https://graph.microsoft.com/v1.0/me/drive/items/${clientFolderId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!rootRes.ok) return false;
      const rootData = await rootRes.json();
      const clientPath = rootData.parentReference?.path 
        ? `${rootData.parentReference.path}/${rootData.name}` 
        : "";

      const itemPath = `${parentPath}/${data.name}`;
      return itemPath.toLowerCase().startsWith(clientPath.toLowerCase());
    } catch (e) {
      console.error("Error validating OneDrive client path:", e);
      return false;
    }
  }

  return false;
}

export async function GET(req: Request) {
  const authResult = await authorizeRequest([UserRole.ADMIN, UserRole.MANAGER, UserRole.CLIENT]);
  if (!authResult.authorized) return authResult.response;

  const { searchParams } = new URL(req.url);
  const action = searchParams.get("action");
  const fileId = searchParams.get("fileId");
  let folderId = searchParams.get("folderId") || "root";

  const provider = await getActiveStorageProvider();
  if (!provider) {
    return NextResponse.json({ error: "Nenhum provedor de armazenamento ativo configurado." }, { status: 400 });
  }

  // Get active provider config to check type
  const activeConfig = await prisma.storageConfig.findFirst({ where: { isActive: true } });
  const providerType = activeConfig?.provider || "local";

  const user = authResult.session!.user;

  // Enforce CLIENT multi-tenant scoping
  if (user.role === UserRole.CLIENT) {
    if (!user.clientId) {
      return NextResponse.json({ error: "Acesso negado: Conta sem cliente associado." }, { status: 403 });
    }
    const client = await prisma.client.findUnique({ where: { id: user.clientId } });
    if (!client || !client.storageFolderId) {
      return NextResponse.json({ error: "Pasta de armazenamento do cliente não encontrada." }, { status: 404 });
    }

    const clientFolderId = client.storageFolderId;

    if (action === "share") {
      if (!fileId) return NextResponse.json({ error: "fileId é obrigatório" }, { status: 400 });
      const hasAccess = await validateClientAccess(provider, providerType, fileId, clientFolderId);
      if (!hasAccess) return NextResponse.json({ error: "Acesso não autorizado ao arquivo." }, { status: 403 });
      
      try {
        const link = await provider.getShareableLink(fileId);
        return NextResponse.json({ url: link });
      } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 });
      }
    }

    // Default list scoping
    if (folderId === "root") {
      folderId = clientFolderId;
    } else {
      const hasAccess = await validateClientAccess(provider, providerType, folderId, clientFolderId);
      if (!hasAccess) {
        return NextResponse.json({ error: "Acesso não autorizado à pasta." }, { status: 403 });
      }
    }
  }

  try {
    if (action === "share") {
      if (!fileId) return NextResponse.json({ error: "fileId é obrigatório" }, { status: 400 });
      const link = await provider.getShareableLink(fileId);
      return NextResponse.json({ url: link });
    }

    const files = await provider.listFiles(folderId);
    return NextResponse.json({ files, currentFolderId: folderId });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const authResult = await authorizeRequest([UserRole.ADMIN, UserRole.MANAGER, UserRole.CLIENT]);
  if (!authResult.authorized) return authResult.response;

  const provider = await getActiveStorageProvider();
  if (!provider) {
    return NextResponse.json({ error: "Nenhum provedor de armazenamento ativo configurado." }, { status: 400 });
  }

  const activeConfig = await prisma.storageConfig.findFirst({ where: { isActive: true } });
  const providerType = activeConfig?.provider || "local";
  const user = authResult.session!.user;

  try {
    const contentType = req.headers.get("content-type") || "";
    
    if (contentType.includes("multipart/form-data")) {
      // File Upload
      const formData = await req.formData();
      const file = formData.get("file") as File | null;
      let folderId = (formData.get("folderId") as string) || "root";

      if (!file) return NextResponse.json({ error: "Nenhum arquivo enviado." }, { status: 400 });

      // CLIENT protection
      if (user.role === UserRole.CLIENT) {
        const client = await prisma.client.findUnique({ where: { id: user.clientId! } });
        if (!client || !client.storageFolderId) return NextResponse.json({ error: "Pasta não encontrada." }, { status: 404 });
        
        if (folderId === "root") {
          folderId = client.storageFolderId;
        } else {
          const hasAccess = await validateClientAccess(provider, providerType, folderId, client.storageFolderId);
          if (!hasAccess) return NextResponse.json({ error: "Acesso não autorizado." }, { status: 403 });
        }
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const fileId = await provider.uploadFile(folderId, buffer, file.name);
      return NextResponse.json({ success: true, fileId });

    } else {
      // Create Folder
      const body = await req.json();
      let { parentFolderId, folderName } = body;
      if (!parentFolderId) parentFolderId = "root";

      if (!folderName) return NextResponse.json({ error: "Nome da pasta é obrigatório." }, { status: 400 });

      // CLIENT protection
      if (user.role === UserRole.CLIENT) {
        const client = await prisma.client.findUnique({ where: { id: user.clientId! } });
        if (!client || !client.storageFolderId) return NextResponse.json({ error: "Pasta não encontrada." }, { status: 404 });

        if (parentFolderId === "root") {
          parentFolderId = client.storageFolderId;
        } else {
          const hasAccess = await validateClientAccess(provider, providerType, parentFolderId, client.storageFolderId);
          if (!hasAccess) return NextResponse.json({ error: "Acesso não autorizado." }, { status: 403 });
        }
      }

      const folderId = await provider.createFolder(parentFolderId, folderName);
      return NextResponse.json({ success: true, folderId });
    }
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const authResult = await authorizeRequest([UserRole.ADMIN, UserRole.MANAGER]);
  if (!authResult.authorized) return authResult.response;

  const { searchParams } = new URL(req.url);
  const fileId = searchParams.get("fileId");

  if (!fileId) {
    return NextResponse.json({ error: "fileId é obrigatório." }, { status: 400 });
  }

  const provider = await getActiveStorageProvider();
  if (!provider) {
    return NextResponse.json({ error: "Nenhum provedor de armazenamento ativo configurado." }, { status: 400 });
  }

  try {
    await provider.deleteFile(fileId);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
