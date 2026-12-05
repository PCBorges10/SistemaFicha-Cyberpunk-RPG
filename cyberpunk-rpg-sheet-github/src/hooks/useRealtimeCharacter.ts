"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CharacterSheet } from "@/types/rpg";
import {
  PresenceParticipant,
  Profile,
  RealtimeStatus,
} from "@/types/database";
import {
  getCharacterWithViewers,
  sendPresenceHeartbeat,
  updateCharacterRecord,
} from "@/lib/repositories/characterRepository";

interface UseRealtimeCharacterOptions {
  characterId: string;
  initialSheet: CharacterSheet;
  initialUpdatedAt: string;
  currentUserProfile: Profile | null;
  onRemoteUpdateNotice?: (summary: string) => void;
  onRemoteDeleted?: () => void;
  onSaveError?: (message: string) => void;
}

export interface MutationOptions {
  summary?: string;
  debounceMs?: number;
}

const SYNC_INTERVAL_MS = 2200;

export function useRealtimeCharacter({
  characterId,
  initialSheet,
  initialUpdatedAt,
  currentUserProfile,
  onRemoteUpdateNotice,
  onRemoteDeleted,
  onSaveError,
}: UseRealtimeCharacterOptions) {
  const [sheet, setSheet] = useState<CharacterSheet>(initialSheet);
  const [connectionState, setConnectionState] = useState<
    "live" | "reconnecting"
  >("live");
  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string>(initialUpdatedAt);
  const [isRemotePulsing, setIsRemotePulsing] = useState(false);
  const [viewers, setViewers] = useState<PresenceParticipant[]>([]);

  const sheetRef = useRef<CharacterSheet>(initialSheet);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSummaryRef = useRef<string>("Ficha atualizada");
  const hasPendingLocalWriteRef = useRef(false);
  const inFlightWriteCountRef = useRef(0);
  const lastServerUpdatedAtRef = useRef<string>(initialUpdatedAt);
  const localDirtyUntilRef = useRef<number>(0);

  useEffect(() => {
    sheetRef.current = initialSheet;
    setSheet(initialSheet);
    lastServerUpdatedAtRef.current = initialUpdatedAt;
    setLastSavedAt(initialUpdatedAt);
    hasPendingLocalWriteRef.current = false;
  }, [characterId, initialSheet, initialUpdatedAt]);

  const triggerRemotePulse = useCallback(() => {
    setIsRemotePulsing(true);
    if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = setTimeout(() => {
      setIsRemotePulsing(false);
    }, 1500);
  }, []);

  const persistNow = useCallback(
    async (nextSheet: CharacterSheet, summary: string) => {
      inFlightWriteCountRef.current += 1;
      setIsSaving(true);
      try {
        const updated = await updateCharacterRecord({
          id: characterId,
          sheet: nextSheet,
          lastChangeSummary: summary,
        });
        lastServerUpdatedAtRef.current = updated.updated_at;
        setLastSavedAt(updated.updated_at);
        setConnectionState("live");
      } catch (err) {
        setConnectionState("reconnecting");
        const msg =
          err instanceof Error
            ? err.message
            : "Falha ao sincronizar alteração.";
        onSaveError?.(msg);
      } finally {
        inFlightWriteCountRef.current = Math.max(
          0,
          inFlightWriteCountRef.current - 1
        );
        if (
          inFlightWriteCountRef.current === 0 &&
          !hasPendingLocalWriteRef.current
        ) {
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
      const debounceMs = options.debounceMs ?? 0;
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
      localDirtyUntilRef.current = Date.now() + Math.max(debounceMs + 900, 1400);

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }

      if (debounceMs > 0) {
        hasPendingLocalWriteRef.current = true;
        setIsSaving(true);
        debounceTimerRef.current = setTimeout(() => {
          hasPendingLocalWriteRef.current = false;
          void persistNow(sheetRef.current, pendingSummaryRef.current);
        }, debounceMs);
      } else {
        hasPendingLocalWriteRef.current = false;
        void persistNow(next, summary);
      }
    },
    [characterId, persistNow]
  );

  // Flush pending debounced write on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        if (hasPendingLocalWriteRef.current) {
          void persistNow(sheetRef.current, pendingSummaryRef.current);
        }
      }
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    };
  }, [persistNow]);

  // Presence heartbeat while inspecting this sheet (enables GM AO VIVO & ONLINE badges)
  useEffect(() => {
    if (!characterId) return;
    void sendPresenceHeartbeat(characterId);
    const hb = setInterval(() => {
      if (document.visibilityState === "visible") {
        void sendPresenceHeartbeat(characterId);
      }
    }, 10_000);
    return () => {
      clearInterval(hb);
      void sendPresenceHeartbeat(null);
    };
  }, [characterId]);

  // Bidirectional live sync loop (fast visibility-aware delta polling against Netlify Database)
  useEffect(() => {
    if (!characterId) return;
    let active = true;

    const syncOnce = async () => {
      if (!active || document.visibilityState !== "visible") return;
      if (hasPendingLocalWriteRef.current || inFlightWriteCountRef.current > 0) {
        return;
      }

      try {
        const { character, viewers: remoteViewers } =
          await getCharacterWithViewers(characterId);
        if (!active) return;

        setConnectionState("live");
        setViewers(remoteViewers);

        const incomingUpdatedAt = character.updated_at;
        if (
          !incomingUpdatedAt ||
          incomingUpdatedAt <= lastServerUpdatedAtRef.current
        ) {
          return;
        }

        const isOwnUpdate =
          Boolean(currentUserProfile?.id) &&
          character.last_modified_by === currentUserProfile?.id;

        const activeEl =
          typeof document !== "undefined" ? document.activeElement : null;
        const isTyping =
          activeEl instanceof HTMLInputElement ||
          activeEl instanceof HTMLTextAreaElement;

        if (isOwnUpdate && isTyping && Date.now() < localDirtyUntilRef.current) {
          return;
        }

        lastServerUpdatedAtRef.current = incomingUpdatedAt;
        setLastSavedAt(incomingUpdatedAt);
        sheetRef.current = character.sheet_data;
        setSheet(character.sheet_data);

        if (!isOwnUpdate) {
          triggerRemotePulse();
          if (character.last_change_summary) {
            onRemoteUpdateNotice?.(character.last_change_summary);
          }
        }
      } catch (err) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "";
        if (msg.includes("404") || msg.toLowerCase().includes("não encontrada")) {
          onRemoteDeleted?.();
          return;
        }
        setConnectionState("reconnecting");
      }
    };

    const timer = setInterval(() => {
      void syncOnce();
    }, SYNC_INTERVAL_MS);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [
    characterId,
    currentUserProfile?.id,
    onRemoteDeleted,
    onRemoteUpdateNotice,
    triggerRemotePulse,
  ]);

  const realtimeStatus: RealtimeStatus = isSaving ? "syncing" : connectionState;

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
    realtimeStatus,
    lastSavedAt,
    isRemotePulsing,
    viewers,
    otherViewers,
    gmInspecting,
  };
}
