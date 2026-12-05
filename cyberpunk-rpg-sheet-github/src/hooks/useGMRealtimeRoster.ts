"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CharacterSheet } from "@/types/rpg";
import {
  CharacterRowWithOwner,
  Profile,
  RealtimeStatus,
  TelemetryEvent,
} from "@/types/database";
import {
  fetchGMRoster,
  updateCharacterRecord,
} from "@/lib/repositories/characterRepository";

const GM_SYNC_INTERVAL_MS = 2500;

export function useGMRealtimeRoster() {
  const [characters, setCharacters] = useState<CharacterRowWithOwner[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [realtimeStatus, setRealtimeStatus] =
    useState<RealtimeStatus>("live");
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const [pulsingIds, setPulsingIds] = useState<Set<string>>(new Set());
  const [telemetry, setTelemetry] = useState<TelemetryEvent[]>([]);

  const updatedAtMapRef = useRef<Map<string, string>>(new Map());
  const initialLoadedRef = useRef(false);

  const triggerCardPulse = useCallback((characterId: string) => {
    setPulsingIds((prev) => {
      const next = new Set(prev);
      next.add(characterId);
      return next;
    });
    setTimeout(() => {
      setPulsingIds((prev) => {
        const next = new Set(prev);
        next.delete(characterId);
        return next;
      });
    }, 1600);
  }, []);

  const syncRoster = useCallback(
    async (showLoader = false) => {
      if (showLoader) setLoading(true);
      try {
        const payload = await fetchGMRoster();
        setError(null);
        setRealtimeStatus("live");

        // Detect which characters changed remotely and pulse their cards
        if (initialLoadedRef.current) {
          for (const char of payload.characters) {
            const prevUpdated = updatedAtMapRef.current.get(char.id);
            if (!prevUpdated || prevUpdated < char.updated_at) {
              triggerCardPulse(char.id);
            }
          }
        }

        const nextMap = new Map<string, string>();
        for (const char of payload.characters) {
          nextMap.set(char.id, char.updated_at);
        }
        updatedAtMapRef.current = nextMap;
        initialLoadedRef.current = true;

        setCharacters(payload.characters);
        setProfiles(payload.profiles);
        setOnlineUserIds(new Set(payload.onlineUserIds));
        setTelemetry(payload.telemetry);
      } catch (err) {
        setRealtimeStatus("reconnecting");
        setError(
          err instanceof Error
            ? err.message
            : "Erro ao sincronizar Central GM."
        );
      } finally {
        if (showLoader) setLoading(false);
      }
    },
    [triggerCardPulse]
  );

  useEffect(() => {
    void syncRoster(true);
  }, [syncRoster]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        void syncRoster(false);
      }
    }, GM_SYNC_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [syncRoster]);

  const applyGmQuickMutation = useCallback(
    async (
      characterId: string,
      updater: (sheet: CharacterSheet) => CharacterSheet,
      summary: string
    ) => {
      const target = characters.find((c) => c.id === characterId);
      if (!target) return;

      const nextSheet: CharacterSheet = {
        ...updater(target.sheet_data),
        id: characterId,
        updatedAt: new Date().toISOString(),
      };

      // Optimistic local update
      setCharacters((prev) =>
        prev.map((row) =>
          row.id === characterId
            ? {
                ...row,
                sheet_data: nextSheet,
                name: nextSheet.identity.name || row.name,
                street_name: nextSheet.identity.streetName,
                last_change_summary: summary,
                updated_at: nextSheet.updatedAt,
              }
            : row
        )
      );

      setRealtimeStatus("syncing");
      try {
        const updated = await updateCharacterRecord({
          id: characterId,
          sheet: nextSheet,
          lastChangeSummary: summary,
        });
        updatedAtMapRef.current.set(characterId, updated.updated_at);
        await syncRoster(false);
      } finally {
        setRealtimeStatus("live");
      }
    },
    [characters, syncRoster]
  );

  return {
    characters,
    profiles,
    loading,
    error,
    realtimeStatus,
    onlineUserIds,
    pulsingIds,
    telemetry,
    reload: () => syncRoster(true),
    applyGmQuickMutation,
  };
}
