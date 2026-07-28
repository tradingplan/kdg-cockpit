import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST() {
  const session = await auth();
  if (!session || (session.user as any).role !== "ADMIN") {
    return new Response("Não autorizado", { status: 401 });
  }

  try {
    await prisma.storageConfig.updateMany({
      data: {
        isActive: false,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
