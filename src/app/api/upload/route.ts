import { NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { r2Client } from "@/lib/r2";
import crypto from "crypto";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "Nenhum arquivo enviado" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Generate unique key
    const fileExtension = file.name.split(".").pop();
    const uniqueId = crypto.randomUUID();
    const key = `${uniqueId}.${fileExtension}`;

    // Upload command
    const command = new PutObjectCommand({
      Bucket: process.env.CLOUDFLARE_R2_BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: file.type,
    });

    await r2Client.send(command);

    // Construct public URL
    const publicUrlPrefix = process.env.CLOUDFLARE_R2_PUBLIC_URL?.replace(/\/$/, "") || "";
    const url = `${publicUrlPrefix}/${key}`;

    return NextResponse.json({ url });
  } catch (error) {
    console.error("Erro no upload R2:", error);
    const errMsg = error instanceof Error ? error.message : "Erro desconhecido";
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
