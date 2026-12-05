import { CharacterSheet } from "@/types/rpg";
import {
  CharacterRowWithOwner,
  PresenceParticipant,
  Profile,
  TelemetryEvent,
} from "@/types/database";
import { normalizeCharacterSheet } from "@/lib/storage";

const LAST_ACTIVE_CHAR_KEY = "netshell_last_character_id";

function normalizeRow(raw: CharacterRowWithOwner): CharacterRowWithOwner {
  const normalized = normalizeCharacterSheet({
    ...raw.sheet_data,
    id: raw.id,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
  });

  if (raw.name && !normalized.identity.name) {
    normalized.identity.name = raw.name;
  }
  if (raw.street_name && !normalized.identity.streetName) {
    normalized.identity.streetName = raw.street_name;
  }
  if (raw.avatar_url && !normalized.identity.portrait) {
    normalized.identity.portrait = raw.avatar_url;
  }

  return {
    ...raw,
    sheet_data: normalized,
  };
}

async function apiFetch<T>(
  input: string,
  init?: RequestInit
): Promise<T> {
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

export async function listMyCharacters(): Promise<CharacterRowWithOwner[]> {
  const data = await apiFetch<{ characters: CharacterRowWithOwner[] }>(
    "/api/characters"
  );
  return (data.characters ?? []).map(normalizeRow);
}

export interface GMRosterPayload {
  characters: CharacterRowWithOwner[];
  profiles: Profile[];
  onlineUserIds: string[];
  telemetry: TelemetryEvent[];
}

export async function fetchGMRoster(): Promise<GMRosterPayload> {
  const data = await apiFetch<GMRosterPayload>("/api/gm/roster");
  return {
    ...data,
    characters: (data.characters ?? []).map(normalizeRow),
  };
}

export async function getCharacterWithViewers(characterId: string): Promise<{
  character: CharacterRowWithOwner;
  viewers: PresenceParticipant[];
}> {
  const data = await apiFetch<{
    character: CharacterRowWithOwner;
    viewers: PresenceParticipant[];
  }>(`/api/characters/${encodeURIComponent(characterId)}`);
  return {
    character: normalizeRow(data.character),
    viewers: data.viewers ?? [],
  };
}

export async function createCharacterRecord(params: {
  sheet: CharacterSheet;
  lastChangeSummary?: string;
}): Promise<CharacterRowWithOwner> {
  const data = await apiFetch<{ character: CharacterRowWithOwner }>(
    "/api/characters",
    {
      method: "POST",
      body: JSON.stringify(params),
    }
  );
  return normalizeRow(data.character);
}

export async function updateCharacterRecord(params: {
  id: string;
  sheet: CharacterSheet;
  lastChangeSummary?: string;
}): Promise<CharacterRowWithOwner> {
  const data = await apiFetch<{ character: CharacterRowWithOwner }>(
    `/api/characters/${encodeURIComponent(params.id)}`,
    {
      method: "PUT",
      body: JSON.stringify({
        sheet: params.sheet,
        lastChangeSummary: params.lastChangeSummary,
      }),
    }
  );
  return normalizeRow(data.character);
}

export async function duplicateCharacterRecord(
  characterId: string
): Promise<CharacterRowWithOwner> {
  const data = await apiFetch<{ character: CharacterRowWithOwner }>(
    `/api/characters/${encodeURIComponent(characterId)}/duplicate`,
    {
      method: "POST",
    }
  );
  return normalizeRow(data.character);
}

export async function deleteCharacterRecord(
  characterId: string
): Promise<void> {
  await apiFetch<{ ok: boolean }>(
    `/api/characters/${encodeURIComponent(characterId)}`,
    {
      method: "DELETE",
    }
  );
}

export async function sendPresenceHeartbeat(
  characterId?: string | null
): Promise<void> {
  try {
    await fetch("/api/presence", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ characterId: characterId ?? null }),
    });
  } catch {
    // Heartbeat failures are non-fatal
  }
}

export function rememberLastCharacterId(userId: string, characterId: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${LAST_ACTIVE_CHAR_KEY}_${userId}`, characterId);
  } catch {
    // ignore
  }
}

export function getLastCharacterId(userId: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(`${LAST_ACTIVE_CHAR_KEY}_${userId}`);
  } catch {
    return null;
  }
}
