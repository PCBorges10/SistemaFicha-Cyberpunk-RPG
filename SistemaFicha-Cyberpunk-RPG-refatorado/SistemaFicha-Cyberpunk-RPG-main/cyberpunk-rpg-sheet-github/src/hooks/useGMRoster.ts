"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  CharacterSummaryRow,
  Profile,
  RealtimeStatus,
  TelemetryEvent,
} from "@/types/database";
import { fetchGMRoster } from "@/services/client/characterService";

/**
 * Gerencia a Central de Comando do Mestre com carregamento leve (sem sheet_data)
 * e atualização sob demanda — sem polling agressivo via setInterval.
 */
export function useGMRoster(enabled = true) {
  const [characters, setCharacters] = useState<CharacterSummaryRow[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [realtimeStatus, setRealtimeStatus] =
    useState<RealtimeStatus>("live");
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const [telemetry, setTelemetry] = useState<TelemetryEvent[]>([]);

  const reload = useCallback(async (showSkeleton = false) => {
    if (showSkeleton) {
      setLoading(true);
    } else {
      setRefreshing(true);
      setRealtimeStatus("syncing");
    }

    try {
      const payload = await fetchGMRoster();
      setCharacters(payload.characters);
      setProfiles(payload.profiles);
      setOnlineUserIds(new Set(payload.onlineUserIds));
      setTelemetry(payload.telemetry);
      setError(null);
      setRealtimeStatus("live");
    } catch (err) {
      setRealtimeStatus("reconnecting");
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao sincronizar Central GM."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) {
      void reload(true);
    }
  }, [enabled, reload]);

  return {
    characters,
    profiles,
    loading,
    refreshing,
    error,
    realtimeStatus,
    onlineUserIds,
    telemetry,
    reload: () => reload(false),
  };
}
