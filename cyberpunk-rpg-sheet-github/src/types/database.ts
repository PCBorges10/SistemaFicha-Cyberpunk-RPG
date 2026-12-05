import { CharacterSheet } from "@/types/rpg";

export type UserRole = "player" | "gm";

export interface Profile {
  id: string;
  display_name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface CharacterRow {
  id: string;
  owner_id: string;
  name: string;
  street_name: string;
  avatar_url: string | null;
  sheet_data: CharacterSheet;
  last_change_summary: string | null;
  last_modified_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CharacterRowWithOwner extends CharacterRow {
  owner: Pick<Profile, "id" | "display_name" | "email" | "role"> | null;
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
