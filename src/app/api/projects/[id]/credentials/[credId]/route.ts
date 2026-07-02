import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { encrypt, decrypt } from "@/lib/crypto";

const schema = z.object({
  label: z.string().min(1).optional(),
  username: z.string().optional().nullable(),
  password: z.string().optional(),
  url: z.preprocess(
    (val) => {
      if (typeof val !== "string") return val;
      const trimmed = val.trim();
      if (trimmed === "") return "";
      if (/^(https?|ftp|sftp|ssh|file):\/\//i.test(trimmed)) return trimmed;
      if (/^(ssh\s|git@)/i.test(trimmed)) return trimmed;
      if (/^www\./i.test(trimmed) || /^[a-z0-9]+([\-\.]{1}[a-z0-9]+)*\.[a-z]{2,5}(:[0-9]{1,5})?(\/.*)?$/i.test(trimmed)) {
        return `https://${trimmed}`;
      }
      return trimmed;
    },
    z.string().optional().nullable()
  ),
  notes: z.string().optional().nullable(),
});

export async function PUT(req: Request, { params }: { params: Promise<{ id: string; credId: string }> }) {
  const { credId } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { password, ...rest } = parsed.data;
  const data: Record<string, unknown> = { ...rest };
  if (password) data.passwordEnc = encrypt(password);

  const cred = await prisma.credential.update({ where: { id: credId }, data });
  let updatedPassword = "";
  try {
    updatedPassword = decrypt(cred.passwordEnc);
  } catch (err) {
    console.error(`Failed to decrypt password for credential ${cred.id}:`, err);
  }
  return NextResponse.json({ ...cred, password: updatedPassword, passwordEnc: undefined });
}

export async function DELETE(_: Request, { params }: { params: Promise<{ credId: string }> }) {
  const { credId } = await params;
  await prisma.credential.delete({ where: { id: credId } });
  return new NextResponse(null, { status: 204 });
}
