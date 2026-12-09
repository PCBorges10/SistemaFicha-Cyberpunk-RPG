import {
  errorResponse,
  formatCharacterRow,
  getDatabase,
  jsonResponse,
  RawJoinedCharacterRow,
  requireAuthenticatedUser,
} from "@/lib/server/auth-db";

// GET /api/characters — Lista as fichas do jogador autenticado
export async function GET() {
  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) return authResult.response;
    const { auth } = authResult;

    const db = getDatabase();
    const rows = await db.sql<RawJoinedCharacterRow[]>`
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
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao listar fichas.";
    return errorResponse(message, 500);
  }
}

// POST /api/characters — Cria uma nova ficha para o usuário logado
export async function POST(req: Request) {
  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) return authResult.response;
    const { auth } = authResult;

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

    const db = getDatabase();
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
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao criar ficha.";
    return errorResponse(message, 500);
  }
}
