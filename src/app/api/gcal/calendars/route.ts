import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { listUserCalendars } from "@/lib/gcal";

export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const calendars = await listUserCalendars(userId);
    return NextResponse.json(calendars);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Falha ao obter calendários do Google.";
    return NextResponse.json({ error: errorMessage }, { status: 400 });
  }
}
