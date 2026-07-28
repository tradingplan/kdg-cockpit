import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ provider: string }> }
) {
  const session = await auth();
  if (!session || (session.user as any).role !== "ADMIN") {
    return new Response("Não autorizado", { status: 401 });
  }

  const { provider } = await params;
  const redirectUri = `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/api/storage/callback`;

  let authUrl = "";

  if (provider === "google-drive") {
    const clientId = process.env.GOOGLE_CLIENT_ID || process.env.AUTH_GOOGLE_ID;
    const scopes = "openid email profile https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive";
    authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` + 
      new URLSearchParams({
        client_id: clientId || "",
        redirect_uri: redirectUri,
        response_type: "code",
        scope: scopes,
        access_type: "offline",
        prompt: "consent",
        state: "google-drive"
      }).toString();
  } else if (provider === "dropbox") {
    const clientId = process.env.STORAGE_DROPBOX_CLIENT_ID;
    authUrl = `https://www.dropbox.com/oauth2/authorize?` +
      new URLSearchParams({
        client_id: clientId || "",
        redirect_uri: redirectUri,
        response_type: "code",
        token_access_type: "offline",
        state: "dropbox"
      }).toString();
  } else if (provider === "onedrive") {
    const clientId = process.env.STORAGE_ONEDRIVE_CLIENT_ID;
    const scopes = "offline_access Files.ReadWrite Files.ReadWrite.All User.Read";
    authUrl = `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?` +
      new URLSearchParams({
        client_id: clientId || "",
        redirect_uri: redirectUri,
        response_type: "code",
        scope: scopes,
        response_mode: "query",
        state: "onedrive"
      }).toString();
  } else {
    return NextResponse.json({ error: "Provedor inválido" }, { status: 400 });
  }

  return NextResponse.redirect(authUrl);
}
