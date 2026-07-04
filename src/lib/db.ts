import { PrismaClient } from "@prisma/client";

import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

if (globalForPrisma.prisma && (
  !("tool" in (globalForPrisma.prisma as any)) || 
  !("systemSetting" in (globalForPrisma.prisma as any)) ||
  !("systemLink" in (globalForPrisma.prisma as any))
)) {
  delete globalForPrisma.prisma;
}

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
