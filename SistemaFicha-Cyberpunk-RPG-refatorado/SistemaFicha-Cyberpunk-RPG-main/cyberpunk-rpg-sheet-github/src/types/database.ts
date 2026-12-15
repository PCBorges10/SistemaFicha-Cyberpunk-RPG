import { CharacterSheet } from "@/types/rpg";

export type UserRole = "player" | "gm";

export interface Profile {
  id: string;
  display_name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export type OwnerSummary = Pick<Profile, "id" | "display_name" | "email" | "role">;

/**
 * Representação leve retornada nas listagens (/api/characters e /api/gm/roster).
 * Nunca inclui a coluna pesada `sheet_data`.
 */
export interface CharacterSummaryRow {
  id: string;
  owner_id: string;
  name: string;
  street_name: string;
  avatar_url: string | null;
  last_change_summary: string | null;
  updated_at: string;
  owner: OwnerSummary | null;
}

/**
 * Representação completa retornada apenas ao abrir uma ficha específica (/api/characters/:id).
 */
export interface CharacterFullRow extends CharacterSummaryRow {
  sheet_data: CharacterSheet;
  last_modified_by: string | null;
  created_at: string;
}

export type RealtimeStatus = "live" | "syncing" | "reconnecting" | "offline";

export interface PresenceParticipant {
  userId: string;
  displayName: string;
  role: UserRole;
  characterId?: string;
  onlineAt: string;
}

export interface TelemetryEvent {
  id: string;
  timestamp: string;
  characterId: string;
  characterName: string;
  streetName: string;
  ownerId: string;
  ownerName: string;
  summary: string;
  eventType: "insert" | "update" | "delete";
}
