import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { encrypt } from "@/lib/crypto";

export async function GET(req: Request) {
  const session = await auth();
  if (!session || (session.user as any).role !== "ADMIN") {
    return new Response("Não autorizado", { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state"); // represents the provider

  if (!code || !state) {
    return NextResponse.redirect(new URL("/dashboard/settings?error=missing_oauth_params", req.url));
  }

  const redirectUri = `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/api/storage/callback`;

  try {
    let accessToken = "";
    let refreshToken = "";
    let expiresAt = 0;
    const provider = state; // e.g., google-drive, dropbox, onedrive

    if (provider === "google-drive") {
      const clientId = process.env.GOOGLE_CLIENT_ID || process.env.AUTH_GOOGLE_ID;
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET || process.env.AUTH_GOOGLE_SECRET;
      
      const res = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId || "",
          client_secret: clientSecret || "",
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }),
      });

      if (!res.ok) throw new Error("Erro na troca de código do Google: " + (await res.text()));
      const data = await res.json();
      accessToken = data.access_token;
      refreshToken = data.refresh_token || "";
      expiresAt = Math.floor(Date.now() / 1000) + data.expires_in;

    } else if (provider === "dropbox") {
      const clientId = process.env.STORAGE_DROPBOX_CLIENT_ID;
      const clientSecret = process.env.STORAGE_DROPBOX_CLIENT_SECRET;
      
      const res = await fetch("https://api.dropboxapi.com/oauth2/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId || "",
          client_secret: clientSecret || "",
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }),
      });

      if (!res.ok) throw new Error("Erro na troca de código do Dropbox: " + (await res.text()));
      const data = await res.json();
      accessToken = data.access_token;
      refreshToken = data.refresh_token || "";
      expiresAt = Math.floor(Date.now() / 1000) + data.expires_in;

    } else if (provider === "onedrive") {
      const clientId = process.env.STORAGE_ONEDRIVE_CLIENT_ID;
      const clientSecret = process.env.STORAGE_ONEDRIVE_CLIENT_SECRET;
      
      const res = await fetch("https://login.microsoftonline.com/common/oauth2/v2.0/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId || "",
          client_secret: clientSecret || "",
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }),
      });

      if (!res.ok) throw new Error("Erro na troca de código do OneDrive: " + (await res.text()));
      const data = await res.json();
      accessToken = data.access_token;
      refreshToken = data.refresh_token || "";
      expiresAt = Math.floor(Date.now() / 1000) + data.expires_in;
    }

    const config = {
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_at: expiresAt,
    };

    const configId = `storage-${provider}`;
    
    // Upsert the StorageConfig
    await prisma.storageConfig.upsert({
      where: { id: configId },
      update: {
        isActive: true,
        configEnc: encrypt(JSON.stringify(config)),
      },
      create: {
        id: configId,
        provider,
        isActive: true,
        configEnc: encrypt(JSON.stringify(config)),
      },
    });

    // Deactivate other configs
    await prisma.storageConfig.updateMany({
      where: {
        id: { not: configId },
      },
      data: {
        isActive: false,
      },
    });

    return NextResponse.redirect(new URL("/dashboard/settings?success=storage_connected", req.url));

  } catch (err: any) {
    console.error("OAuth callback error:", err);
    return NextResponse.redirect(
      new URL(`/dashboard/settings?error=${encodeURIComponent(err.message)}`, req.url)
    );
  }
}
