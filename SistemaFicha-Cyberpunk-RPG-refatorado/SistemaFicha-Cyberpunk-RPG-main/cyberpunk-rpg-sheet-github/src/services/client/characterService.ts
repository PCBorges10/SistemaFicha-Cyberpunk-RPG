import type { CharacterSheet } from "@/types/rpg";
import type {
  CharacterFullRow,
  CharacterSummaryRow,
  PresenceParticipant,
  Profile,
  TelemetryEvent,
} from "@/types/database";
import { normalizeCharacterSheet } from "@/lib/sheet/normalize";
import { validateSheetImageUrls } from "@/lib/validation/imageUrl";

async function apiFetch<T>(input: string, init?: RequestInit): Promise<T> {
  const res = await fetch(input, {
    credentials: "include",
    cache: "no-store",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof body?.error === "string"
        ? body.error
        : `Erro HTTP ${res.status} ao comunicar com o servidor.`;
    throw new Error(msg);
  }
  return body as T;
}

function normalizeFullRow(raw: CharacterFullRow): CharacterFullRow {
  const normalized = normalizeCharacterSheet(
    {
      ...raw.sheet_data,
      id: raw.id,
      createdAt: raw.created_at,
      updatedAt: raw.updated_at,
    },
    raw.avatar_url
  );

  if (raw.name && !normalized.identity.name) {
    normalized.identity.name = raw.name;
  }
  if (raw.street_name && !normalized.identity.streetName) {
    normalized.identity.streetName = raw.street_name;
  }

  return {
    ...raw,
    avatar_url: normalized.identity.portrait || raw.avatar_url || null,
    sheet_data: normalized,
  };
}

export interface GMRosterPayload {
  characters: CharacterSummaryRow[];
  profiles: Profile[];
  onlineUserIds: string[];
  telemetry: TelemetryEvent[];
}

export async function listMyCharacters(): Promise<CharacterSummaryRow[]> {
  const data = await apiFetch<{ characters: CharacterSummaryRow[] }>(
    "/api/characters"
  );
  return data.characters ?? [];
}

export async function fetchGMRoster(): Promise<GMRosterPayload> {
  const data = await apiFetch<GMRosterPayload>("/api/gm/roster");
  return {
    characters: data.characters ?? [],
    profiles: data.profiles ?? [],
    onlineUserIds: data.onlineUserIds ?? [],
    telemetry: data.telemetry ?? [],
  };
}

export async function getCharacterWithViewers(characterId: string): Promise<{
  character: CharacterFullRow;
  viewers: PresenceParticipant[];
}> {
  const data = await apiFetch<{
    character: CharacterFullRow;
    viewers: PresenceParticipant[];
  }>(`/api/characters/${encodeURIComponent(characterId)}`);

  return {
    character: normalizeFullRow(data.character),
    viewers: data.viewers ?? [],
  };
}

export async function createCharacterRecord(params: {
  sheet: CharacterSheet;
  lastChangeSummary?: string;
}): Promise<CharacterFullRow> {
  const validation = validateSheetImageUrls(params.sheet);
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const data = await apiFetch<{ character: CharacterFullRow }>(
    "/api/characters",
    {
      method: "POST",
      body: JSON.stringify({
        sheet: validation.sheet,
        lastChangeSummary: params.lastChangeSummary,
      }),
    }
  );
  return normalizeFullRow(data.character);
}

export async function updateCharacterRecord(params: {
  id: string;
  sheet: CharacterSheet;
  lastChangeSummary?: string;
  keepalive?: boolean;
}): Promise<CharacterSummaryRow> {
  const validation = validateSheetImageUrls(params.sheet);
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const data = await apiFetch<{ character: CharacterSummaryRow }>(
    `/api/characters/${encodeURIComponent(params.id)}`,
    {
      method: "PUT",
      keepalive: params.keepalive,
      body: JSON.stringify({
        sheet: validation.sheet,
        lastChangeSummary: params.lastChangeSummary,
      }),
    }
  );
  return data.character;
}

export async function duplicateCharacterRecord(
  characterId: string
): Promise<CharacterSummaryRow> {
  const data = await apiFetch<{ character: CharacterSummaryRow }>(
    `/api/characters/${encodeURIComponent(characterId)}/duplicate`,
    { method: "POST" }
  );
  return data.character;
}

export async function deleteCharacterRecord(characterId: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(
    `/api/characters/${encodeURIComponent(characterId)}`,
    { method: "DELETE" }
  );
}

export async function sendPresencePing(
  characterId?: string | null
): Promise<void> {
  try {
    await fetch("/api/presence", {
      method: "POST",
      credentials: "include",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ characterId: characterId ?? null }),
    });
  } catch {
    // Falhas pontuais de presença não são críticas
  }
}
