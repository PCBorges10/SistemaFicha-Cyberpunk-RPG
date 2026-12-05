import type { Config } from "@netlify/functions";
import {
  errorResponse,
  jsonResponse,
  requireAuthenticatedUser,
} from "./_shared/auth-db";

export default async function handler(req: Request) {
  if (req.method !== "GET") {
    return errorResponse("Método não permitido.", 405);
  }

  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) return authResult.response;

    const { auth } = authResult;
    return jsonResponse({
      profile: {
        id: auth.userId,
        display_name: auth.displayName,
        email: auth.email,
        role: auth.role,
        created_at: new Date().toISOString(),
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao verificar sessão.";
    return errorResponse(message, 500);
  }
}

export const config: Config = {
  path: "/api/me",
};
