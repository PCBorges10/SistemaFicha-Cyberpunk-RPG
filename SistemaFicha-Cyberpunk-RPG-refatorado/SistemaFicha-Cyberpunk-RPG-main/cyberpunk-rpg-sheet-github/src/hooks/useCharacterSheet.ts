"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CharacterSheet } from "@/types/rpg";
import type {
  PresenceParticipant,
  Profile,
  RealtimeStatus,
} from "@/types/database";
import {
  getCharacterWithViewers,
  sendPresencePing,
  updateCharacterRecord,
} from "@/services/client/characterService";

export const DEFAULT_SAVE_DEBOUNCE_MS = 1500;

interface UseCharacterSheetOptions {
  characterId: string;
  initialSheet: CharacterSheet;
  initialUpdatedAt: string;
  initialViewers?: PresenceParticipant[];
  currentUserProfile: Profile | null;
  onRemoteUpdateNotice?: (summary: string) => void;
  onRemoteDeleted?: () => void;
  onSaveError?: (message: string) => void;
}

export interface MutationOptions {
  summary?: string;
  debounceMs?: number;
}

/**
 * Gerencia o estado local da ficha com auto-save via debounce (padrão 1500ms),
 * flush automático ao sair da página e recarga sob demanda — sem polling contínuo.
 */
export function useCharacterSheet({
  characterId,
  initialSheet,
  initialUpdatedAt,
  initialViewers = [],
  currentUserProfile,
  onRemoteUpdateNotice,
  onRemoteDeleted,
  onSaveError,
}: UseCharacterSheetOptions) {
  const [sheet, setSheet] = useState<CharacterSheet>(initialSheet);
  const [connectionState, setConnectionState] = useState<
    "live" | "reconnecting"
  >("live");
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string>(initialUpdatedAt);
  const [isRemotePulsing, setIsRemotePulsing] = useState(false);
  const [viewers, setViewers] = useState<PresenceParticipant[]>(initialViewers);

  const sheetRef = useRef<CharacterSheet>(initialSheet);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSummaryRef = useRef<string>("Ficha atualizada");
  const hasPendingWriteRef = useRef(false);
  const inFlightWriteRef = useRef(false);
  const needsFollowUpWriteRef = useRef(false);

  useEffect(() => {
    sheetRef.current = initialSheet;
    setSheet(initialSheet);
    setLastSavedAt(initialUpdatedAt);
    setViewers(initialViewers);
    hasPendingWriteRef.current = false;
    setHasUnsavedChanges(false);
  }, [characterId, initialSheet, initialUpdatedAt, initialViewers]);

  const triggerRemotePulse = useCallback(() => {
    setIsRemotePulsing(true);
    if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = setTimeout(() => {
      setIsRemotePulsing(false);
    }, 1400);
  }, []);

  const persistNow = useCallback(
    async (keepalive = false) => {
      if (inFlightWriteRef.current) {
        needsFollowUpWriteRef.current = true;
        return;
      }

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }

      hasPendingWriteRef.current = false;
      inFlightWriteRef.current = true;
      setIsSaving(true);

      try {
        const updated = await updateCharacterRecord({
          id: characterId,
          sheet: sheetRef.current,
          lastChangeSummary: pendingSummaryRef.current,
          keepalive,
        });
        setLastSavedAt(updated.updated_at);
        setConnectionState("live");
        if (!hasPendingWriteRef.current && !needsFollowUpWriteRef.current) {
          setHasUnsavedChanges(false);
        }
      } catch (err) {
        setConnectionState("reconnecting");
        const msg =
          err instanceof Error
            ? err.message
            : "Falha ao sincronizar alteração.";
        onSaveError?.(msg);
      } finally {
        inFlightWriteRef.current = false;
        if (needsFollowUpWriteRef.current) {
          needsFollowUpWriteRef.current = false;
          void persistNow(false);
        } else if (!hasPendingWriteRef.current) {
          setIsSaving(false);
        }
      }
    },
    [characterId, onSaveError]
  );

  const applyMutation = useCallback(
    (
      updater: (prev: CharacterSheet) => CharacterSheet,
      options: MutationOptions = {}
    ) => {
      const debounceMs = options.debounceMs ?? DEFAULT_SAVE_DEBOUNCE_MS;
      const summary = options.summary ?? "Ficha atualizada";

      const prev = sheetRef.current;
      const next: CharacterSheet = {
        ...updater(prev),
        id: characterId,
        updatedAt: new Date().toISOString(),
      };

      sheetRef.current = next;
      setSheet(next);
      pendingSummaryRef.current = summary;
      hasPendingWriteRef.current = true;
      setHasUnsavedChanges(true);

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }

      if (debounceMs > 0) {
        debounceTimerRef.current = setTimeout(() => {
          void persistNow(false);
        }, debounceMs);
      } else {
        void persistNow(false);
      }
    },
    [characterId, persistNow]
  );

  const saveNow = useCallback(async () => {
    if (!hasPendingWriteRef.current && !inFlightWriteRef.current) return;
    await persistNow(false);
  }, [persistNow]);

  const refreshFromServer = useCallback(async () => {
    if (hasPendingWriteRef.current || inFlightWriteRef.current) {
      await persistNow(false);
    }
    try {
      const { character, viewers: remoteViewers } =
        await getCharacterWithViewers(characterId);
      sheetRef.current = character.sheet_data;
      setSheet(character.sheet_data);
      setLastSavedAt(character.updated_at);
      setViewers(remoteViewers);
      setConnectionState("live");
      setHasUnsavedChanges(false);
      triggerRemotePulse();
      if (character.last_change_summary) {
        onRemoteUpdateNotice?.(character.last_change_summary);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("404") || msg.toLowerCase().includes("não encontrada")) {
        onRemoteDeleted?.();
        return;
      }
      setConnectionState("reconnecting");
      onSaveError?.(msg || "Falha ao recarregar ficha.");
    }
  }, [
    characterId,
    onRemoteDeleted,
    onRemoteUpdateNotice,
    onSaveError,
    persistNow,
    triggerRemotePulse,
  ]);

  // Flush automático ao ocultar aba, fechar página ou desmontar componente
  useEffect(() => {
    const flushIfNeeded = () => {
      if (hasPendingWriteRef.current) {
        void persistNow(true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushIfNeeded();
      }
    };

    window.addEventListener("pagehide", flushIfNeeded);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("pagehide", flushIfNeeded);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (hasPendingWriteRef.current) {
        void persistNow(true);
      }
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    };
  }, [persistNow]);

  // Registro pontual de presença ao entrar/sair da ficha (sem setInterval)
  useEffect(() => {
    if (!characterId) return;
    void sendPresencePing(characterId);
    return () => {
      void sendPresencePing(null);
    };
  }, [characterId]);

  const realtimeStatus: RealtimeStatus =
    isSaving || hasUnsavedChanges ? "syncing" : connectionState;

  const otherViewers = useMemo(
    () => viewers.filter((v) => v.userId !== currentUserProfile?.id),
    [viewers, currentUserProfile?.id]
  );

  const gmInspecting = useMemo(
    () => otherViewers.some((v) => v.role === "gm"),
    [otherViewers]
  );

  return {
    sheet,
    applyMutation,
    saveNow,
    refreshFromServer,
    hasUnsavedChanges,
    realtimeStatus,
    lastSavedAt,
    isRemotePulsing,
    viewers,
    otherViewers,
    gmInspecting,
  };
}
