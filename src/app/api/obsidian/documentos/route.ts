import { NextResponse } from "next/server";
import { getObsidianDocuments } from "@/lib/obsidian";

export async function GET() {
  try {
    const documents = await getObsidianDocuments();
    return NextResponse.json(documents);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
