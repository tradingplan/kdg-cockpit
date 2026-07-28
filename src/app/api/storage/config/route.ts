import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { decrypt } from "@/lib/crypto";
import { UserRole } from "@prisma/client";

export async function GET() {
  const authResult = await authorizeRequest([UserRole.ADMIN]);
  if (!authResult.authorized) return authResult.response;

  try {
    const configs = await prisma.storageConfig.findMany();
    
    let activeProvider = null;
    let localPath = "";
    const connectedProviders: string[] = [];

    for (const c of configs) {
      if (c.isActive) {
        activeProvider = c.provider;
      }
      
      let config: any = {};
      try {
        config = JSON.parse(decrypt(c.configEnc));
      } catch (e) {}

      if (c.provider === "local" && config.localPath) {
        localPath = config.localPath;
        connectedProviders.push("local");
      } else if (config.access_token) {
        connectedProviders.push(c.provider);
      }
    }

    return NextResponse.json({
      activeProvider,
      localPath,
      connectedProviders,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
export const dynamic = "force-dynamic";
