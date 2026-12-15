import {
  errorResponse,
  getDatabase,
  isValidUuid,
  jsonResponse,
} from "@/services/server/db";
import { requireAuthenticatedUser } from "@/services/server/auth";

export async function POST(req: Request) {
  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) return authResult.response;
    const { auth } = authResult;

    const body = (await req.json().catch(() => ({}))) as {
      characterId?: string | null;
    };

    const viewingId = isValidUuid(body.characterId) ? body.characterId : null;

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
