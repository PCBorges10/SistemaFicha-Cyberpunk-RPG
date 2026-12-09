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

// POST /api/characters/:id/duplicate — Clona uma ficha existente
export async function POST(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    if (!id || !UUID_REGEX.test(id)) {
      return errorResponse("Identificador de ficha inválido.", 400);
    }

    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) return authResult.response;
    const { auth } = authResult;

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
      return errorResponse("Ficha não encontrada.", 404);
    }

    const existing = formatCharacterRow(existingRows[0]);
    if (existing.owner_id !== auth.userId && !auth.isGM) {
      return errorResponse(
        "Acesso negado: você só pode duplicar suas próprias fichas.",
        403
      );
    }

    const clonedSheet = JSON.parse(JSON.stringify(existing.sheet_data ?? {}));
    const nextName = `${existing.name} (Cópia)`;
    clonedSheet.identity = {
      ...(clonedSheet.identity ?? {}),
      name: nextName,
    };
    const targetOwnerId = auth.isGM ? existing.owner_id : auth.userId;
    const summary = `Clonado de ${existing.name}`;

    const inserted = await db.sql<RawJoinedCharacterRow[]>`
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
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao duplicar ficha.";
    return errorResponse(message, 500);
  }
}
