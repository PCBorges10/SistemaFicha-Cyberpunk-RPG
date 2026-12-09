import type { Config } from "@netlify/functions";
import { getDatabase, jsonResponse, requireAuthenticatedUser } from "./_shared/auth-db";
import {
  errorResponse,
  formatCharacterRow,
  jsonResponse,
  RawJoinedCharacterRow,
  requireAuthenticatedUser,
} from "./_shared/auth-db";

/**
 * Game Master (GM) Command Center API.
 * Strictly requires verified Netlify Identity role "gm" (or "admin").
 */
export default async function handler(req: Request) {
  if (req.method !== "GET") {
    return errorResponse("Método não permitido.", 405);
  }

  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) return authResult.response;
    const { auth } = authResult;

    if (!auth.isGM) {
      return errorResponse(
        "403 // Acesso restrito ao Mestre (GM).",
        403
      );
    }

    const db = getDatabase();

    const [characterRows, profileRows, telemetryRows] = await Promise.all([
      db.sql<RawJoinedCharacterRow>`
        SELECT
          c.id,
          c.owner_id,
          c.name,
          c.street_name,
          c.avatar_url,
          c.sheet_data,
          c.last_change_summary,
          c.last_modified_by,
          c.created_at,
          c.updated_at,
          p.display_name AS owner_display_name,
          p.email AS owner_email,
          p.role AS owner_role
        FROM public.characters c
        LEFT JOIN public.profiles p ON p.id = c.owner_id
        ORDER BY c.updated_at DESC
      `,
      db.sql<{
        id: string;
        display_name: string;
        email: string;
        role: string;
        last_seen_at: string;
        created_at: string;
      }>`
        SELECT id, display_name, email, role, last_seen_at, created_at
        FROM public.profiles
        ORDER BY display_name ASC
      `,
      db.sql<{
        id: string;
        character_id: string | null;
        character_name: string;
        street_name: string;
        owner_id: string;
        owner_name: string;
        summary: string;
        event_type: "insert" | "update" | "delete";
        created_at: string;
      }>`
        SELECT
          id,
          character_id,
          character_name,
          street_name,
          owner_id,
          owner_name,
          summary,
          event_type,
          created_at
        FROM public.telemetry_events
        ORDER BY created_at DESC
        LIMIT 80
      `,
    ]);

    const nowMs = Date.now();
    const onlineUserIds = profileRows
      .filter((p) => nowMs - new Date(p.last_seen_at).getTime() <= 35_000)
      .map((p) => p.id);

    return jsonResponse({
      characters: characterRows.map(formatCharacterRow),
      profiles: profileRows.map((p) => ({
        id: p.id,
        display_name: p.display_name,
        email: p.email,
        role: p.role === "gm" ? "gm" : "player",
        created_at: new Date(p.created_at).toISOString(),
      })),
      onlineUserIds,
      telemetry: telemetryRows.map((t) => ({
        id: String(t.id),
        timestamp: new Date(t.created_at).toISOString(),
        characterId: t.character_id ? String(t.character_id) : "",
        characterName: t.character_name,
        streetName: t.street_name,
        ownerId: t.owner_id,
        ownerName: t.owner_name,
        summary: t.summary,
        eventType: t.event_type,
      })),
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Erro ao carregar Central de Comando do Mestre.";
    return errorResponse(message, 500);
  }
}

export const config: Config = {
  path: "/api/gm/roster",
};
