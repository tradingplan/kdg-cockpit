import { auth } from "./auth";
import { UserRole } from "@prisma/client";
import { NextResponse } from "next/server";

export interface AuthorizedSession {
  user: {
    id: string;
    email: string;
    name?: string | null;
    image?: string | null;
    role: UserRole;
    clientId?: string | null;
  };
}

export async function authorizeRequest(allowedRoles: UserRole[]): Promise<
  | { authorized: true; response: null; session: AuthorizedSession }
  | { authorized: false; response: NextResponse; session: AuthorizedSession | null }
> {
  const session = (await auth()) as AuthorizedSession | null;
  
  if (!session || !session.user) {
    return {
      authorized: false,
      response: NextResponse.json({ error: "Não autenticado" }, { status: 401 }),
      session: null,
    };
  }

  const role = session.user.role;
  if (!allowedRoles.includes(role)) {
    return {
      authorized: false,
      response: NextResponse.json({ error: "Acesso negado: permissões insuficientes" }, { status: 403 }),
      session,
    };
  }

  return {
    authorized: true,
    response: null,
    session,
  };
}
