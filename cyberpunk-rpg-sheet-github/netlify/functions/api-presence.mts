import type { Config } from "@netlify/functions";
import { getDatabase, jsonResponse, requireAuthenticatedUser } from "./_shared/auth-db";
import {
  errorResponse,
  jsonResponse,
  requireAuthenticatedUser,
} from "./_shared/auth-db";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function handler(req: Request) {
  if (req.method !== "POST") {
    return errorResponse("Método não permitido.", 405);
  }

  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) return authResult.response;
    const { auth } = authResult;

    const body = (await req.json().catch(() => ({}))) as {
      characterId?: string | null;
    };

    const viewingId =
      typeof body.characterId === "string" && UUID_REGEX.test(body.characterId)
        ? body.characterId
        : null;

    const db = getDatabase();
    await db.sql`
      UPDATE public.profiles
      SET
        last_seen_at = NOW(),
        viewing_character_id = ${viewingId}::uuid
      WHERE id = ${auth.userId}
    `;

    return jsonResponse({ ok: true, serverTime: new Date().toISOString() });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao atualizar presença.";
    return errorResponse(message, 500);
  }
}

export const config: Config = {
  path: "/api/presence",
};
