"use client";

import { useCallback, useEffect, useState } from "react";
import type { CharacterSummaryRow } from "@/types/database";
import type { CharacterSheet } from "@/types/rpg";
import {
  createCharacterRecord,
  deleteCharacterRecord,
  duplicateCharacterRecord,
  getCharacterWithViewers,
  listMyCharacters,
} from "@/services/client/characterService";
import { downloadCharacterJson, parseImportedJson } from "@/lib/sheet/normalize";

export interface RosterFeedback {
  type: "error" | "success";
  message: string;
}

/**
 * Gerencia a listagem leve de personagens do jogador (sem sheet_data e sem polling).
 */
export function useCharacterRoster(enabled: boolean) {
  const [characters, setCharacters] = useState<CharacterSummaryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<RosterFeedback | null>(null);

  const reload = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const list = await listMyCharacters();
      setCharacters(list);
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Não foi possível carregar suas fichas.",
      });
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) {
      void reload(true);
    }
  }, [enabled, reload]);

  const createCharacter = useCallback(
    async (sheet: CharacterSheet, summary: string) => {
      setBusyAction("create");
      setFeedback(null);
      try {
        return await createCharacterRecord({
          sheet,
          lastChangeSummary: summary,
        });
      } catch (err) {
        setFeedback({
          type: "error",
          message:
            err instanceof Error ? err.message : "Erro ao criar personagem.",
        });
        return null;
      } finally {
        setBusyAction(null);
      }
    },
    []
  );

  const duplicateCharacter = useCallback(async (char: CharacterSummaryRow) => {
    setBusyAction(char.id);
    setFeedback(null);
    try {
      const cloned = await duplicateCharacterRecord(char.id);
      setCharacters((prev) => [cloned, ...prev]);
      setFeedback({
        type: "success",
        message: `Ficha "${cloned.name}" duplicada com sucesso.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Erro ao duplicar ficha.",
      });
    } finally {
      setBusyAction(null);
    }
  }, []);

  const deleteCharacter = useCallback(async (char: CharacterSummaryRow) => {
    setBusyAction(char.id);
    setFeedback(null);
    try {
      await deleteCharacterRecord(char.id);
      setCharacters((prev) => prev.filter((c) => c.id !== char.id));
      setFeedback({
        type: "success",
        message: `Operador "${char.name}" removido permanentemente.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Erro ao excluir ficha.",
      });
    } finally {
      setBusyAction(null);
    }
  }, []);

  /**
   * Busca `sheet_data` sob demanda apenas para a ficha que o usuário solicitou exportar.
   */
  const exportCharacterById = useCallback(async (charId: string) => {
    setBusyAction(charId);
    setFeedback(null);
    try {
      const { character } = await getCharacterWithViewers(charId);
      downloadCharacterJson(character.sheet_data);
      setFeedback({
        type: "success",
        message: `Backup JSON de "${character.name}" exportado.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Erro ao exportar ficha JSON.",
      });
    } finally {
      setBusyAction(null);
    }
  }, []);

  const importJsonText = useCallback(async (jsonText: string) => {
    const parsed = parseImportedJson(jsonText);
    if (parsed.kind === "error") {
      setFeedback({ type: "error", message: parsed.message });
      return;
    }

    setBusyAction("import");
    setFeedback(null);
    try {
      const sheetsToImport =
        parsed.kind === "single" ? [parsed.character] : parsed.characters;

      const createdList: CharacterSummaryRow[] = [];
      for (const sheet of sheetsToImport) {
        const created = await createCharacterRecord({
          sheet,
          lastChangeSummary: "Importado via backup JSON",
        });
        createdList.push({
          id: created.id,
          owner_id: created.owner_id,
          name: created.name,
          street_name: created.street_name,
          avatar_url: created.avatar_url,
          last_change_summary: created.last_change_summary,
          updated_at: created.updated_at,
          owner: created.owner,
        });
      }

      setCharacters((prev) => [...createdList, ...prev]);
      setFeedback({
        type: "success",
        message: parsed.strippedBase64
          ? `${createdList.length} ficha(s) importada(s). Imagens Base64 legadas foram removidas — informe URLs diretas nos retratos.`
          : `${createdList.length} ficha(s) importada(s) para sua conta.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Falha ao importar JSON.",
      });
    } finally {
      setBusyAction(null);
    }
  }, []);

  return {
    characters,
    loading,
    busyAction,
    feedback,
    setFeedback,
    reload,
    createCharacter,
    duplicateCharacter,
    deleteCharacter,
    exportCharacterById,
    importJsonText,
  };
}
