import {
  errorResponse,
  formatCharacterRow,
  getDatabase,
  jsonResponse,
  RawJoinedCharacterRow,
  requireAuthenticatedUser,
} from "@/lib/server/auth-db";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function loadAuthorizedCharacter(id: string) {
  if (!id || !UUID_REGEX.test(id)) {
    return {
      ok: false as const,
      response: errorResponse("Identificador de ficha inválido.", 400),
    };
  }

  const authResult = await requireAuthenticatedUser();
  if (!authResult.ok) {
    return { ok: false as const, response: authResult.response };
  }

  const db = getDatabase();
  const existingRows = await db.sql<RawJoinedCharacterRow[]>`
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
    return {
      ok: false as const,
      response: errorResponse("Ficha não encontrada.", 404),
    };
  }

  const existing = formatCharacterRow(existingRows[0]);
  if (existing.owner_id !== authResult.auth.userId && !authResult.auth.isGM) {
    return {
      ok: false as const,
      response: errorResponse(
        "Acesso negado: você só pode acessar suas próprias fichas.",
        403
      ),
    };
  }

  return { ok: true as const, auth: authResult.auth, db, existing };
}

// GET /api/characters/:id — Busca ficha + espectadores online
export async function GET(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const check = await loadAuthorizedCharacter(id);
    if (!check.ok) return check.response;

    const viewers = await check.db.sql<{
      id: string;
      display_name: string;
      role: string;
      last_seen_at: string;
    }[]>`
      SELECT id, display_name, role, last_seen_at
      FROM public.profiles
      WHERE viewing_character_id = ${id}::uuid
        AND last_seen_at > NOW() - INTERVAL '25 seconds'
    `;

    return jsonResponse({
      character: check.existing,
      viewers: viewers.map((v) => ({
        userId: v.id,
        displayName: v.display_name,
        role: v.role === "gm" ? "gm" : "player",
        characterId: id,
        onlineAt: new Date(v.last_seen_at).toISOString(),
      })),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao carregar ficha.";
    return errorResponse(message, 500);
  }
}

// PUT /api/characters/:id — Atualiza ficha
export async function PUT(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const check = await loadAuthorizedCharacter(id);
    if (!check.ok) return check.response;

    const body = (await req.json()) as {
      sheet?: Record<string, unknown>;
      lastChangeSummary?: string;
    };

    if (!body.sheet || typeof body.sheet !== "object") {
      return errorResponse("Dados da ficha (sheet) obrigatórios.", 400);
    }

    const identity = (body.sheet.identity ?? {}) as Record<string, unknown>;
    const name = String(identity.name ?? check.existing.name).trim() || "Sem Nome";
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

    const updatedRows = await check.db.sql<RawJoinedCharacterRow[]>`
      WITH upd AS (
        UPDATE public.characters
        SET
          name = ${name},
          street_name = ${streetName},
          avatar_url = ${avatarUrl},
          sheet_data = ${JSON.stringify(sheetToSave)}::jsonb,
          last_change_summary = ${summary},
          last_modified_by = ${check.auth.userId},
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

    await check.db.sql`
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
        ${updated.owner?.display_name ?? check.auth.displayName},
        ${summary},
        'update'
      )
    `;

    return jsonResponse({ character: updated });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao salvar ficha.";
    return errorResponse(message, 500);
  }
}

export const PATCH = PUT;

// DELETE /api/characters/:id — Remove ficha permanentemente
export async function DELETE(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const check = await loadAuthorizedCharacter(id);
    if (!check.ok) return check.response;

    await check.db.sql`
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
        ${check.existing.name},
        ${check.existing.street_name},
        ${check.existing.owner_id},
        ${check.existing.owner?.display_name ?? check.auth.displayName},
        'Ficha removida permanentemente',
        'delete'
      )
    `;

    await check.db.sql`
      DELETE FROM public.characters
      WHERE id = ${id}::uuid
    `;

    return jsonResponse({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao excluir ficha.";
    return errorResponse(message, 500);
  }
}
