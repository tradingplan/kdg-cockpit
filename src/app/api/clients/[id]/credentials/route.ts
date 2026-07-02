import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { encrypt, decrypt } from "@/lib/crypto";

const schema = z.object({
  label: z.string().min(1),
  username: z.string().optional().nullable(),
  password: z.string().min(1),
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

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const creds = await prisma.credential.findMany({ where: { clientId: id }, orderBy: { label: "asc" } });
  return NextResponse.json(
    creds.map((c) => {
      let password = "";
      try {
        password = decrypt(c.passwordEnc);
      } catch (err) {
        console.error(`Failed to decrypt password for credential ${c.id}:`, err);
      }
      return { ...c, password, passwordEnc: undefined };
    })
  );
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { password, ...rest } = parsed.data;
  const cred = await prisma.credential.create({
    data: { ...rest, clientId: id, passwordEnc: encrypt(password) },
  });
  return NextResponse.json({ ...cred, password, passwordEnc: undefined }, { status: 201 });
}
