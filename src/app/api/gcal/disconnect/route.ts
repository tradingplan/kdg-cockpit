import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST() {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    // Delete account connection of provider 'google' for the current user
    await prisma.account.deleteMany({
      where: {
        userId,
        provider: "google",
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Falha ao desconectar Google Calendar.";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
