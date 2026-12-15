import type {
  CharacterFullRow,
  CharacterSummaryRow,
  OwnerSummary,
  PresenceParticipant,
  Profile,
  TelemetryEvent,
  UserRole,
} from "@/types/database";
import type { CharacterSheet } from "@/types/rpg";
import { getDatabase } from "@/services/server/db";
import { sanitizeImageUrl } from "@/lib/validation/imageUrl";
import { normalizeCharacterSheet } from "@/lib/sheet/normalize";

interface RawSummaryRow {
  id: string;
  owner_id: string;
  name: string;
  street_name: string;
  avatar_url: string | null;
  last_change_summary: string | null;
  updated_at: string;
  owner_display_name: string | null;
  owner_email: string | null;
  owner_role: string | null;
}

interface RawFullRow extends RawSummaryRow {
  sheet_data: unknown;
  last_modified_by: string | null;
  created_at: string;
}

function formatOwner(row: RawSummaryRow): OwnerSummary | null {
  if (!row.owner_display_name) return null;
  return {
    id: String(row.owner_id),
    display_name: String(row.owner_display_name),
    email: String(row.owner_email ?? ""),
    role: (row.owner_role === "gm" ? "gm" : "player") as UserRole,
  };
}

export function formatCharacterSummary(row: RawSummaryRow): CharacterSummaryRow {
  const cleanAvatar = sanitizeImageUrl(row.avatar_url) || null;
  return {
    id: String(row.id),
    owner_id: String(row.owner_id),
    name: String(row.name ?? "Sem Nome"),
    street_name: String(row.street_name ?? ""),
    avatar_url: cleanAvatar,
    last_change_summary: row.last_change_summary ?? null,
    updated_at: new Date(row.updated_at).toISOString(),
    owner: formatOwner(row),
  };
}

export function formatCharacterFull(row: RawFullRow): CharacterFullRow {
  const parsedSheet =
    typeof row.sheet_data === "string"
      ? (JSON.parse(row.sheet_data) as Partial<CharacterSheet>)
      : ((row.sheet_data ?? {}) as Partial<CharacterSheet>);

  const cleanAvatar = sanitizeImageUrl(row.avatar_url) || null;
  const normalized = normalizeCharacterSheet(
    {
      ...parsedSheet,
      id: String(row.id),
      createdAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString(),
    },
    cleanAvatar
  );

  if (row.name && !normalized.identity.name) {
    normalized.identity.name = String(row.name);
  }
  if (row.street_name && !normalized.identity.streetName) {
    normalized.identity.streetName = String(row.street_name);
  }

  return {
    ...formatCharacterSummary(row),
    avatar_url: normalized.identity.portrait || cleanAvatar,
    sheet_data: normalized,
    last_modified_by: row.last_modified_by ?? null,
    created_at: new Date(row.created_at).toISOString(),
  };
}

/**
 * Listagem leve das fichas de um jogador (ZERO `sheet_data`, ZERO Base64).
 */
export async function listCharactersSummaryByOwner(
  ownerId: string
): Promise<CharacterSummaryRow[]> {
  const db = getDatabase();
  const rows = await db.sql<RawSummaryRow[]>`
    SELECT
      c.id,
      c.owner_id,
      c.name,
      c.street_name,
      CASE
        WHEN c.avatar_url ILIKE 'data:%' THEN NULL
        ELSE c.avatar_url
      END AS avatar_url,
      c.last_change_summary,
      c.updated_at,
      p.display_name AS owner_display_name,
      p.email AS owner_email,
      p.role AS owner_role
    FROM public.characters c
    LEFT JOIN public.profiles p ON p.id = c.owner_id
    WHERE c.owner_id = ${ownerId}
    ORDER BY c.updated_at DESC
  `;

  return rows.map(formatCharacterSummary);
}

/**
 * Carregamento leve do Painel do Mestre (ZERO `sheet_data`, ZERO Base64).
 */
export async function fetchGMRosterData(): Promise<{
  characters: CharacterSummaryRow[];
  profiles: Profile[];
  onlineUserIds: string[];
  telemetry: TelemetryEvent[];
}> {
  const db = getDatabase();

  const [characterRows, profileRows, telemetryRows] = await Promise.all([
    db.sql<RawSummaryRow[]>`
      SELECT
        c.id,
        c.owner_id,
        c.name,
        c.street_name,
        CASE
          WHEN c.avatar_url ILIKE 'data:%' THEN NULL
          ELSE c.avatar_url
        END AS avatar_url,
        c.last_change_summary,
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
    }[]>`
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
    }[]>`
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
      LIMIT 50
    `,
  ]);

  const nowMs = Date.now();
  const onlineUserIds = profileRows
    .filter((p) => nowMs - new Date(p.last_seen_at).getTime() <= 90_000)
    .map((p) => p.id);

  return {
    characters: characterRows.map(formatCharacterSummary),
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
  };
}

/**
 * Busca completa de UMA única ficha pelo ID (único ponto que lê `sheet_data`).
 */
export async function getCharacterFullById(
  id: string
): Promise<CharacterFullRow | null> {
  const db = getDatabase();
  const rows = await db.sql<RawFullRow[]>`
    SELECT
      c.id,
      c.owner_id,
      c.name,
      c.street_name,
      CASE
        WHEN c.avatar_url ILIKE 'data:%' THEN NULL
        ELSE c.avatar_url
      END AS avatar_url,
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

  if (rows.length === 0) return null;
  return formatCharacterFull(rows[0]);
}

/**
 * Metadados leves de autorização para operações como DELETE (evita baixar `sheet_data`).
 */
export async function getCharacterMetaById(
  id: string
): Promise<CharacterSummaryRow | null> {
  const db = getDatabase();
  const rows = await db.sql<RawSummaryRow[]>`
    SELECT
      c.id,
      c.owner_id,
      c.name,
      c.street_name,
      CASE
        WHEN c.avatar_url ILIKE 'data:%' THEN NULL
        ELSE c.avatar_url
      END AS avatar_url,
      c.last_change_summary,
      c.updated_at,
      p.display_name AS owner_display_name,
      p.email AS owner_email,
      p.role AS owner_role
    FROM public.characters c
    LEFT JOIN public.profiles p ON p.id = c.owner_id
    WHERE c.id = ${id}::uuid
    LIMIT 1
  `;

  if (rows.length === 0) return null;
  return formatCharacterSummary(rows[0]);
}

export async function getCharacterViewers(
  characterId: string
): Promise<PresenceParticipant[]> {
  const db = getDatabase();
  const viewers = await db.sql<{
    id: string;
    display_name: string;
    role: string;
    last_seen_at: string;
  }[]>`
    SELECT id, display_name, role, last_seen_at
    FROM public.profiles
    WHERE viewing_character_id = ${characterId}::uuid
      AND last_seen_at > NOW() - INTERVAL '90 seconds'
  `;

  return viewers.map((v) => ({
    userId: v.id,
    displayName: v.display_name,
    role: v.role === "gm" ? "gm" : "player",
    characterId,
    onlineAt: new Date(v.last_seen_at).toISOString(),
  }));
}

export async function recordTelemetryEvent(params: {
  characterId: string | null;
  characterName: string;
  streetName: string;
  ownerId: string;
  ownerName: string;
  summary: string;
  eventType: "insert" | "update" | "delete";
}) {
  const db = getDatabase();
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
      ${params.characterId ? params.characterId : null}::uuid,
      ${params.characterName},
      ${params.streetName},
      ${params.ownerId},
      ${params.ownerName},
      ${params.summary},
      ${params.eventType}
    )
  `;
}

export async function insertCharacter(params: {
  ownerId: string;
  modifiedBy: string;
  name: string;
  streetName: string;
  avatarUrl: string | null;
  sheet: CharacterSheet;
  summary: string;
}): Promise<CharacterFullRow> {
  const db = getDatabase();
  const rows = await db.sql<RawFullRow[]>`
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
        ${params.ownerId},
        ${params.name},
        ${params.streetName},
        ${params.avatarUrl},
        ${JSON.stringify(params.sheet)}::jsonb,
        ${params.summary},
        ${params.modifiedBy}
      )
      RETURNING
        id,
        owner_id,
        name,
        street_name,
        avatar_url,
        sheet_data,
        last_change_summary,
        last_modified_by,
        created_at,
        updated_at
    )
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
    FROM new_char c
    LEFT JOIN public.profiles p ON p.id = c.owner_id
  `;

  return formatCharacterFull(rows[0]);
}

export async function updateCharacterById(params: {
  id: string;
  modifiedBy: string;
  name: string;
  streetName: string;
  avatarUrl: string | null;
  sheet: CharacterSheet;
  summary: string;
}): Promise<CharacterSummaryRow> {
  const db = getDatabase();
  const rows = await db.sql<RawSummaryRow[]>`
    WITH upd AS (
      UPDATE public.characters
      SET
        name = ${params.name},
        street_name = ${params.streetName},
        avatar_url = ${params.avatarUrl},
        sheet_data = ${JSON.stringify(params.sheet)}::jsonb,
        last_change_summary = ${params.summary},
        last_modified_by = ${params.modifiedBy},
        updated_at = NOW()
      WHERE id = ${params.id}::uuid
      RETURNING
        id,
        owner_id,
        name,
        street_name,
        avatar_url,
        last_change_summary,
        updated_at
    )
    SELECT
      c.id,
      c.owner_id,
      c.name,
      c.street_name,
      c.avatar_url,
      c.last_change_summary,
      c.updated_at,
      p.display_name AS owner_display_name,
      p.email AS owner_email,
      p.role AS owner_role
    FROM upd c
    LEFT JOIN public.profiles p ON p.id = c.owner_id
  `;

  return formatCharacterSummary(rows[0]);
}

export async function deleteCharacterById(id: string): Promise<void> {
  const db = getDatabase();
  await db.sql`
    DELETE FROM public.characters
    WHERE id = ${id}::uuid
  `;
}
