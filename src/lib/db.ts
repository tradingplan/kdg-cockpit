import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient(): PrismaClient {
  const url = process.env.DATABASE_URL;

  // SQLite apenas em desenvolvimento local
  if (url?.startsWith("file:") || (!url && process.env.NODE_ENV !== "production")) {
    const sqliteUrl = url ?? "file:./prisma/dev.db";
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PrismaBetterSqlite3 } = require("@prisma/adapter-better-sqlite3");
    const adapter = new PrismaBetterSqlite3({ url: sqliteUrl });
    return new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);
  }

  // PostgreSQL (produção: Neon/Vercel)
  return new PrismaClient({ datasourceUrl: process.env.DATABASE_URL } as ConstructorParameters<typeof PrismaClient>[0]);
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
