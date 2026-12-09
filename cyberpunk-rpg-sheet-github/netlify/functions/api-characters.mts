import type { Config, Context } from "@netlify/functions";
import { getDatabase, jsonResponse, requireAuthenticatedUser } from "./_shared/auth-db";
import {
  errorResponse,
  formatCharacterRow,
  jsonResponse,
  RawJoinedCharacterRow,
  requireAuthenticatedUser,
} from "./_shared/auth-db";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function handler(req: Request, context: Context) {
  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) return authResult.response;
    const { auth } = authResult;

    const db = getDatabase();
    const url = new URL(req.url);
    const id = context.params?.id;
    const isDuplicateRoute = url.pathname.endsWith("/duplicate");

    // -------------------------------------------------------------------------
    // GET /api/characters — List authenticated user's own characters
    // -------------------------------------------------------------------------
    if (req.method === "GET" && !id) {
      const rows = await db.sql<RawJoinedCharacterRow>`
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
        WHERE c.owner_id = ${auth.userId}
        ORDER BY c.updated_at DESC
      `;

      return jsonResponse({
        characters: rows.map(formatCharacterRow),
      });
    }

    // -------------------------------------------------------------------------
    // POST /api/characters — Create a new character strictly under auth.userId
    // -------------------------------------------------------------------------
    if (req.method === "POST" && !id) {
      const body = (await req.json()) as {
        sheet?: Record<string, unknown>;
        lastChangeSummary?: string;
      };

      if (!body.sheet || typeof body.sheet !== "object") {
        return errorResponse("Dados da ficha (sheet) obrigatórios.", 400);
      }

      const identity = (body.sheet.identity ?? {}) as Record<string, unknown>;
      const name = String(identity.name ?? "Novo Runner").trim() || "Novo Runner";
      const streetName = String(identity.streetName ?? "").trim();
      const avatarUrl =
        typeof identity.portrait === "string" && identity.portrait.length > 0
          ? identity.portrait
          : null;
      const summary = body.lastChangeSummary ?? "Ficha criada no sistema";

      const inserted = await db.sql<RawJoinedCharacterRow>`
        WITH new_char AS (
          INSERT INTO public.characters (
            owner_id,
            name,
            street_name,
            avatar_url,
            sheet_data,
            last_change_summary,
            last_modified_by
          )
          VALUES (
            ${auth.userId},
            ${name},
            ${streetName},
            ${avatarUrl},
            ${JSON.stringify(body.sheet)}::jsonb,
            ${summary},
            ${auth.userId}
          )
          RETURNING *
        )
        SELECT
          c.*,
          p.display_name AS owner_display_name,
          p.email AS owner_email,
          p.role AS owner_role
        FROM new_char c
        LEFT JOIN public.profiles p ON p.id = c.owner_id
      `;

      const record = formatCharacterRow(inserted[0]);

      await db.sql`
        INSERT INTO public.telemetry_events (
          character_id,
          character_name,
          street_name,
          owner_id,
          owner_name,
          summary,
          event_type
        )
        VALUES (
          ${record.id}::uuid,
          ${record.name},
          ${record.street_name},
          ${auth.userId},
          ${auth.displayName},
          ${summary},
          'insert'
        )
      `;

      return jsonResponse({ character: record }, 201);
    }

    // Validate UUID for single-character routes
    if (!id || !UUID_REGEX.test(id)) {
      return errorResponse("Identificador de ficha inválido.", 400);
    }

    // Load target row and enforce strict ownership or GM RBAC
    const existingRows = await db.sql<RawJoinedCharacterRow>`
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
      WHERE c.id = ${id}::uuid
      LIMIT 1
    `;

    if (existingRows.length === 0) {
      return errorResponse("Ficha não encontrada.", 404);
    }

    const existing = formatCharacterRow(existingRows[0]);
    if (existing.owner_id !== auth.userId && !auth.isGM) {
      return errorResponse(
        "Acesso negado: você só pode acessar suas próprias fichas.",
        403
      );
    }

    // -------------------------------------------------------------------------
    // GET /api/characters/:id — Fetch character + active viewers (presence)
    // -------------------------------------------------------------------------
    if (req.method === "GET") {
      const viewers = await db.sql<{
        id: string;
        display_name: string;
        role: string;
        last_seen_at: string;
      }>`
        SELECT id, display_name, role, last_seen_at
        FROM public.profiles
        WHERE viewing_character_id = ${id}::uuid
          AND last_seen_at > NOW() - INTERVAL '25 seconds'
      `;

      return jsonResponse({
        character: existing,
        viewers: viewers.map((v) => ({
          userId: v.id,
          displayName: v.display_name,
          role: v.role === "gm" ? "gm" : "player",
          characterId: id,
          onlineAt: new Date(v.last_seen_at).toISOString(),
        })),
      });
    }

    // -------------------------------------------------------------------------
    // POST /api/characters/:id/duplicate — Clone character
    // -------------------------------------------------------------------------
    if (req.method === "POST" && isDuplicateRoute) {
      const clonedSheet = JSON.parse(JSON.stringify(existing.sheet_data ?? {}));
      const nextName = `${existing.name} (Cópia)`;
      clonedSheet.identity = {
        ...(clonedSheet.identity ?? {}),
        name: nextName,
      };
      const targetOwnerId = auth.isGM ? existing.owner_id : auth.userId;
      const summary = `Clonado de ${existing.name}`;

      const inserted = await db.sql<RawJoinedCharacterRow>`
        WITH new_char AS (
          INSERT INTO public.characters (
            owner_id,
            name,
            street_name,
            avatar_url,
            sheet_data,
            last_change_summary,
            last_modified_by
          )
          VALUES (
            ${targetOwnerId},
            ${nextName},
            ${existing.street_name},
            ${existing.avatar_url},
            ${JSON.stringify(clonedSheet)}::jsonb,
            ${summary},
            ${auth.userId}
          )
          RETURNING *
        )
        SELECT
          c.*,
          p.display_name AS owner_display_name,
          p.email AS owner_email,
          p.role AS owner_role
        FROM new_char c
        LEFT JOIN public.profiles p ON p.id = c.owner_id
      `;

      const cloned = formatCharacterRow(inserted[0]);

      await db.sql`
        INSERT INTO public.telemetry_events (
          character_id,
          character_name,
          street_name,
          owner_id,
          owner_name,
          summary,
          event_type
        )
        VALUES (
          ${cloned.id}::uuid,
          ${cloned.name},
          ${cloned.street_name},
          ${targetOwnerId},
          ${cloned.owner?.display_name ?? auth.displayName},
          ${summary},
          'insert'
        )
      `;

      return jsonResponse({ character: cloned }, 201);
    }

    // -------------------------------------------------------------------------
    // PUT /api/characters/:id — Update character sheet
    // -------------------------------------------------------------------------
    if (req.method === "PUT" || req.method === "PATCH") {
      const body = (await req.json()) as {
        sheet?: Record<string, unknown>;
        lastChangeSummary?: string;
      };

      if (!body.sheet || typeof body.sheet !== "object") {
        return errorResponse("Dados da ficha (sheet) obrigatórios.", 400);
      }

      const identity = (body.sheet.identity ?? {}) as Record<string, unknown>;
      const name = String(identity.name ?? existing.name).trim() || "Sem Nome";
      const streetName = String(identity.streetName ?? "").trim();
      const avatarUrl =
        typeof identity.portrait === "string" && identity.portrait.length > 0
          ? identity.portrait
          : null;
      const summary = body.lastChangeSummary ?? "Ficha atualizada";

      const sheetToSave = {
        ...body.sheet,
        id,
        updatedAt: new Date().toISOString(),
      };

      const updatedRows = await db.sql<RawJoinedCharacterRow>`
        WITH upd AS (
          UPDATE public.characters
          SET
            name = ${name},
            street_name = ${streetName},
            avatar_url = ${avatarUrl},
            sheet_data = ${JSON.stringify(sheetToSave)}::jsonb,
            last_change_summary = ${summary},
            last_modified_by = ${auth.userId},
            updated_at = NOW()
          WHERE id = ${id}::uuid
          RETURNING *
        )
        SELECT
          c.*,
          p.display_name AS owner_display_name,
          p.email AS owner_email,
          p.role AS owner_role
        FROM upd c
        LEFT JOIN public.profiles p ON p.id = c.owner_id
      `;

      const updated = formatCharacterRow(updatedRows[0]);

      await db.sql`
        INSERT INTO public.telemetry_events (
          character_id,
          character_name,
          street_name,
          owner_id,
          owner_name,
          summary,
          event_type
        )
        VALUES (
          ${updated.id}::uuid,
          ${updated.name},
          ${updated.street_name},
          ${updated.owner_id},
          ${updated.owner?.display_name ?? auth.displayName},
          ${summary},
          'update'
        )
      `;

      return jsonResponse({ character: updated });
    }

    // -------------------------------------------------------------------------
    // DELETE /api/characters/:id — Permanently delete character
    // -------------------------------------------------------------------------
    if (req.method === "DELETE") {
      await db.sql`
        INSERT INTO public.telemetry_events (
          character_id,
          character_name,
          street_name,
          owner_id,
          owner_name,
          summary,
          event_type
        )
        VALUES (
          NULL,
          ${existing.name},
          ${existing.street_name},
          ${existing.owner_id},
          ${existing.owner?.display_name ?? auth.displayName},
          'Ficha removida permanentemente',
          'delete'
        )
      `;

      await db.sql`
        DELETE FROM public.characters
        WHERE id = ${id}::uuid
      `;

      return jsonResponse({ ok: true });
    }

    return errorResponse("Método não permitido.", 405);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro interno no servidor.";
    return errorResponse(message, 500);
  }
}

export const config: Config = {
  path: [
    "/api/characters",
    "/api/characters/:id",
    "/api/characters/:id/duplicate",
  ],
};
