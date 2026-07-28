import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { encrypt } from "@/lib/crypto";

export async function POST(req: Request) {
  const session = await auth();
  if (!session || (session.user as any).role !== "ADMIN") {
    return new Response("Não autorizado", { status: 401 });
  }

  try {
    const { localPath } = await req.json();
    if (!localPath) {
      return NextResponse.json({ error: "Caminho local é obrigatório" }, { status: 400 });
    }

    const config = { localPath };
    const configId = "storage-local";

    await prisma.storageConfig.upsert({
      where: { id: configId },
      update: {
        isActive: true,
        configEnc: encrypt(JSON.stringify(config)),
      },
      create: {
        id: configId,
        provider: "local",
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

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
