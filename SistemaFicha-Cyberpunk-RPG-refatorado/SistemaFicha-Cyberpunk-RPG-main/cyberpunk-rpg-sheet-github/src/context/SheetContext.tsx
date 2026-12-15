"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  Ability,
  Attack,
  AttributeKey,
  AttributeSource,
  CarryCapacityConfig,
  CharacterIdentity,
  CharacterSheet,
  Condition,
  Cyberimplant,
  DefenseConfig,
  DerivedStats,
  EddiesTransactionCategory,
  InventoryItem,
  OverloadConfig,
  OverloadThreshold,
  Quickhack,
  ResourceLogSourceType,
  ResourcePool,
  Skill,
  TabId,
} from "@/types/rpg";
import {
  CharacterFullRow,
  CharacterSummaryRow,
  OwnerSummary,
  PresenceParticipant,
  Profile,
  RealtimeStatus,
} from "@/types/database";
import { computeDerivedStats } from "@/lib/sheet/calculations";
import { generateId } from "@/lib/sheet/defaultData";
import { exportCharacterAsJson } from "@/lib/sheet/normalize";
import * as sheetMutations from "@/lib/sheet/mutations";
import { validateImageUrl } from "@/lib/validation/imageUrl";
import { formatEddies } from "@/lib/icons";
import {
  DEFAULT_SAVE_DEBOUNCE_MS,
  MutationOptions,
  useCharacterSheet,
} from "@/hooks/useCharacterSheet";

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "warning" | "info";
  title: string;
  message?: string;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}

interface SheetContextValue {
  characterId: string;
  activeCharacter: CharacterSheet;
  ownerProfile: OwnerSummary | null;
  switcherCharacters: CharacterSummaryRow[];
  isGmOverride: boolean;
  derived: DerivedStats;
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  realtimeStatus: RealtimeStatus;
  hasUnsavedChanges: boolean;
  lastSavedAt: string | null;
  isRemotePulsing: boolean;
  gmInspecting: boolean;
  otherViewers: PresenceParticipant[];
  saveNow: () => Promise<void>;
  refreshFromServer: () => Promise<void>;
  toasts: ToastMessage[];
  notify: (
    type: ToastMessage["type"],
    title: string,
    message?: string
  ) => void;
  dismissToast: (id: string) => void;

  exportCurrentCharacter: () => string;

  // Identity
  updateIdentity: (partial: Partial<CharacterIdentity>) => ActionResult;

  // Attributes
  updateAttribute: (
    key: AttributeKey,
    partial: Partial<AttributeSource>
  ) => void;

  // Status & Resources
  adjustHp: (
    delta: number,
    reason: string,
    sourceType?: ResourceLogSourceType
  ) => void;
  adjustEp: (
    delta: number,
    reason: string,
    sourceType?: ResourceLogSourceType
  ) => void;
  updateHpConfig: (partial: Partial<ResourcePool>) => void;
  updateEpConfig: (partial: Partial<ResourcePool>) => void;
  updateDefense: (partial: Partial<DefenseConfig>) => void;
  addCondition: (condition: Omit<Condition, "id">) => void;
  updateCondition: (id: string, partial: Partial<Condition>) => void;
  toggleCondition: (id: string) => void;
  deleteCondition: (id: string) => void;
  clearResourceLogs: () => void;

  // Skills
  updateSkill: (id: string, partial: Partial<Skill>) => void;
  addSkill: (skill: Omit<Skill, "id">) => void;
  deleteSkill: (id: string) => void;

  // Abilities
  addAbility: (ability: Omit<Ability, "id">) => void;
  updateAbility: (id: string, partial: Partial<Ability>) => void;
  duplicateAbility: (id: string) => void;
  deleteAbility: (id: string) => void;
  activateAbility: (id: string) => ActionResult;

  // Attacks
  addAttack: (attack: Omit<Attack, "id">) => void;
  updateAttack: (id: string, partial: Partial<Attack>) => void;
  duplicateAttack: (id: string) => void;
  deleteAttack: (id: string) => void;
  triggerAttack: (id: string) => ActionResult;

  // Quickhacks
  addQuickhack: (quickhack: Omit<Quickhack, "id">) => void;
  updateQuickhack: (id: string, partial: Partial<Quickhack>) => void;
  duplicateQuickhack: (id: string) => void;
  deleteQuickhack: (id: string) => void;
  executeQuickhack: (id: string) => ActionResult;

  // Inventory & Eddies
  addInventoryItem: (item: Omit<InventoryItem, "id">) => void;
  updateInventoryItem: (id: string, partial: Partial<InventoryItem>) => void;
  duplicateInventoryItem: (id: string) => void;
  deleteInventoryItem: (id: string) => void;
  adjustItemQuantity: (id: string, delta: number) => void;
  toggleItemEquipped: (id: string) => void;
  updateCarryCapacity: (partial: Partial<CarryCapacityConfig>) => void;
  addEddies: (
    amount: number,
    reason: string,
    category?: EddiesTransactionCategory
  ) => ActionResult;
  removeEddies: (
    amount: number,
    reason: string,
    category?: EddiesTransactionCategory
  ) => ActionResult;

  // Cyberimplants
  updateBaseMaxCapacity: (value: number) => void;
  addImplant: (implant: Omit<Cyberimplant, "id">) => ActionResult;
  buyImplant: (implant: Omit<Cyberimplant, "id">) => ActionResult;
  updateImplant: (id: string, partial: Partial<Cyberimplant>) => ActionResult;
  duplicateImplant: (id: string) => void;
  deleteImplant: (id: string) => void;
  installImplant: (id: string, chargeInstallCost?: boolean) => ActionResult;
  uninstallImplant: (id: string, chargeRemovalCost?: boolean) => ActionResult;
  togglePassiveImplantEnabled: (id: string) => void;
  activateImplant: (id: string) => ActionResult;
  deactivateImplant: (id: string) => void;

  // Cybernetic Overload
  updateOverloadConfig: (partial: Partial<OverloadConfig>) => void;
  adjustOverload: (delta: number) => void;
  addOverloadThreshold: (threshold: Omit<OverloadThreshold, "id">) => void;
  updateOverloadThreshold: (
    id: string,
    partial: Partial<OverloadThreshold>
  ) => void;
  deleteOverloadThreshold: (id: string) => void;
}

const SheetContext = createContext<SheetContextValue | null>(null);

interface SheetProviderProps {
  record: CharacterFullRow;
  initialViewers?: PresenceParticipant[];
  switcherCharacters?: CharacterSummaryRow[];
  currentUserProfile: Profile | null;
  isGmOverride: boolean;
  children: React.ReactNode;
}

export function SheetProvider({
  record,
  initialViewers = [],
  switcherCharacters = [],
  currentUserProfile,
  isGmOverride,
  children,
}: SheetProviderProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastMessage["type"], title: string, message?: string) => {
      const id = generateId("toast");
      setToasts((prev) => [{ id, type, title, message }, ...prev].slice(0, 5));
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const handleRemoteUpdateNotice = useCallback(
    (summary: string) => {
      notify("info", "Ficha sincronizada", summary);
    },
    [notify]
  );

  const handleRemoteDeleted = useCallback(() => {
    notify(
      "warning",
      "Ficha removida",
      "Esta ficha foi excluída em outra sessão."
    );
    router.push(isGmOverride ? "/gm" : "/characters");
  }, [isGmOverride, notify, router]);

  const handleSaveError = useCallback(
    (message: string) => {
      notify("error", "Falha ao salvar ficha", message);
    },
    [notify]
  );

  const {
    sheet: activeCharacter,
    applyMutation,
    saveNow,
    refreshFromServer,
    hasUnsavedChanges,
    realtimeStatus,
    lastSavedAt,
    isRemotePulsing,
    otherViewers,
    gmInspecting,
  } = useCharacterSheet({
    characterId: record.id,
    initialSheet: record.sheet_data,
    initialUpdatedAt: record.updated_at,
    initialViewers,
    currentUserProfile,
    onRemoteUpdateNotice: handleRemoteUpdateNotice,
    onRemoteDeleted: handleRemoteDeleted,
    onSaveError: handleSaveError,
  });

  const derived = useMemo(
    () => computeDerivedStats(activeCharacter),
    [activeCharacter]
  );

  const mutateActive = useCallback(
    (
      updater: (sheet: CharacterSheet) => CharacterSheet,
      options?: MutationOptions
    ) => {
      applyMutation(updater, {
        debounceMs: DEFAULT_SAVE_DEBOUNCE_MS,
        ...options,
      });
    },
    [applyMutation]
  );

  const exportCurrentCharacter = useCallback(
    () => exportCharacterAsJson(activeCharacter),
    [activeCharacter]
  );

  // --- Identity ---
  const updateIdentity = useCallback(
    (partial: Partial<CharacterIdentity>): ActionResult => {
      if (partial.portrait !== undefined) {
        const check = validateImageUrl(partial.portrait);
        if (!check.valid) {
          notify("error", "URL de imagem bloqueada", check.error);
          return { ok: false, error: check.error };
        }
        mutateActive(
          (s) => sheetMutations.applyIdentityPatch(s, { portrait: check.value }),
          { summary: "Retrato do personagem atualizado" }
        );
        return { ok: true };
      }

      mutateActive((s) => sheetMutations.applyIdentityPatch(s, partial), {
        summary: "Identidade atualizada",
      });
      return { ok: true };
    },
    [mutateActive, notify]
  );

  // --- Attributes ---
  const updateAttribute = useCallback(
    (key: AttributeKey, partial: Partial<AttributeSource>) => {
      mutateActive((s) => sheetMutations.applyAttributePatch(s, key, partial), {
        summary: `Atributo ${key.toUpperCase()} ajustado`,
      });
    },
    [mutateActive]
  );

  // --- Status & Resources ---
  const adjustHp = useCallback(
    (
      delta: number,
      reason: string,
      sourceType: ResourceLogSourceType = delta < 0 ? "damage" : "heal"
    ) => {
      if (delta === 0) return;
      const prevVal = activeCharacter.hp.current;
      const nextVal =
        delta > 0
          ? Math.min(derived.maxHp.final, prevVal + delta)
          : Math.max(0, prevVal + delta);

      mutateActive(
        (s) => sheetMutations.applyHpAdjustment(s, delta, reason, sourceType),
        {
          summary: `PV: ${prevVal} → ${nextVal} (${reason.trim() || (delta < 0 ? "Dano" : "Cura")})`,
        }
      );
    },
    [activeCharacter.hp.current, derived.maxHp.final, mutateActive]
  );

  const adjustEp = useCallback(
    (
      delta: number,
      reason: string,
      sourceType: ResourceLogSourceType = "manual"
    ) => {
      if (delta === 0) return;
      const prevVal = activeCharacter.ep.current;
      const nextVal =
        delta > 0
          ? Math.min(derived.maxEp.final, prevVal + delta)
          : Math.max(0, prevVal + delta);

      mutateActive(
        (s) => sheetMutations.applyEpAdjustment(s, delta, reason, sourceType),
        {
          summary: `PE: ${prevVal} → ${nextVal} (${reason.trim() || "Energia"})`,
        }
      );
    },
    [activeCharacter.ep.current, derived.maxEp.final, mutateActive]
  );

  const updateHpConfig = useCallback(
    (partial: Partial<ResourcePool>) => {
      mutateActive((s) => sheetMutations.applyHpConfigPatch(s, partial), {
        summary: "Configuração de PV Máx atualizada",
      });
    },
    [mutateActive]
  );

  const updateEpConfig = useCallback(
    (partial: Partial<ResourcePool>) => {
      mutateActive((s) => sheetMutations.applyEpConfigPatch(s, partial), {
        summary: "Configuração de PE Máx atualizada",
      });
    },
    [mutateActive]
  );

  const updateDefense = useCallback(
    (partial: Partial<DefenseConfig>) => {
      mutateActive((s) => sheetMutations.applyDefensePatch(s, partial), {
        summary: "Defesa ajustada",
      });
    },
    [mutateActive]
  );

  const addCondition = useCallback(
    (condition: Omit<Condition, "id">) => {
      mutateActive((s) => sheetMutations.applyAddCondition(s, condition), {
        summary: `Condição adicionada: ${condition.name}`,
      });
      notify("info", "Condição adicionada", condition.name);
    },
    [mutateActive, notify]
  );

  const updateCondition = useCallback(
    (id: string, partial: Partial<Condition>) => {
      mutateActive((s) => sheetMutations.applyUpdateCondition(s, id, partial), {
        summary: "Condição atualizada",
      });
    },
    [mutateActive]
  );

  const toggleCondition = useCallback(
    (id: string) => {
      const target = activeCharacter.conditions.find((c) => c.id === id);
      mutateActive((s) => sheetMutations.applyToggleCondition(s, id), {
        summary: target
          ? `Condição "${target.name}" ${target.active ? "desativada" : "ativada"}`
          : "Condição alternada",
      });
    },
    [activeCharacter.conditions, mutateActive]
  );

  const deleteCondition = useCallback(
    (id: string) => {
      const target = activeCharacter.conditions.find((c) => c.id === id);
      mutateActive((s) => sheetMutations.applyDeleteCondition(s, id), {
        summary: target
          ? `Condição removida: ${target.name}`
          : "Condição removida",
      });
    },
    [activeCharacter.conditions, mutateActive]
  );

  const clearResourceLogs = useCallback(() => {
    mutateActive((s) => ({ ...s, resourceLogs: [] }), {
      summary: "Histórico de PV/PE limpo",
    });
    notify("info", "Histórico limpo", "Os registros de PV/PE foram limpos.");
  }, [mutateActive, notify]);

  // --- Skills ---
  const updateSkill = useCallback(
    (id: string, partial: Partial<Skill>) => {
      const sk = activeCharacter.skills.find((x) => x.id === id);
      mutateActive((s) => sheetMutations.applyUpdateSkill(s, id, partial), {
        summary: sk ? `Perícia ajustada: ${sk.name}` : "Perícia ajustada",
      });
    },
    [activeCharacter.skills, mutateActive]
  );

  const addSkill = useCallback(
    (skill: Omit<Skill, "id">) => {
      mutateActive((s) => sheetMutations.applyAddSkill(s, skill), {
        summary: `Perícia criada: ${skill.name}`,
      });
      notify("success", "Perícia criada", skill.name);
    },
    [mutateActive, notify]
  );

  const deleteSkill = useCallback(
    (id: string) => {
      mutateActive((s) => sheetMutations.applyDeleteSkill(s, id), {
        summary: "Perícia customizada removida",
      });
      notify("warning", "Perícia removida");
    },
    [mutateActive, notify]
  );

  // --- Abilities ---
  const addAbility = useCallback(
    (ability: Omit<Ability, "id">) => {
      const check = validateImageUrl(ability.imageUrl);
      if (!check.valid) {
        notify("error", "URL de imagem bloqueada", check.error);
        return;
      }
      mutateActive(
        (s) =>
          sheetMutations.applyAddAbility(s, {
            ...ability,
            imageUrl: check.value || undefined,
          }),
        { summary: `Habilidade criada: ${ability.name}` }
      );
      notify("success", "Habilidade adicionada", ability.name);
    },
    [mutateActive, notify]
  );

  const updateAbility = useCallback(
    (id: string, partial: Partial<Ability>) => {
      if (partial.imageUrl !== undefined) {
        const check = validateImageUrl(partial.imageUrl);
        if (!check.valid) {
          notify("error", "URL de imagem bloqueada", check.error);
          return;
        }
        partial = { ...partial, imageUrl: check.value || undefined };
      }
      mutateActive((s) => sheetMutations.applyUpdateAbility(s, id, partial), {
        summary: "Habilidade atualizada",
      });
    },
    [mutateActive, notify]
  );

  const duplicateAbility = useCallback(
    (id: string) => {
      const target = activeCharacter.abilities.find((a) => a.id === id);
      if (!target) return;
      const { id: _ignored, ...rest } = target;
      mutateActive(
        (s) =>
          sheetMutations.applyAddAbility(s, {
            ...rest,
            name: `${target.name} (Cópia)`,
          }),
        { summary: `Habilidade duplicada: ${target.name}` }
      );
      notify("info", "Habilidade duplicada", target.name);
    },
    [activeCharacter.abilities, mutateActive, notify]
  );

  const deleteAbility = useCallback(
    (id: string) => {
      mutateActive(
        (s) => ({ ...s, abilities: s.abilities.filter((a) => a.id !== id) }),
        { summary: "Habilidade removida" }
      );
      notify("warning", "Habilidade removida");
    },
    [mutateActive, notify]
  );

  const activateAbility = useCallback(
    (id: string): ActionResult => {
      const ab = activeCharacter.abilities.find((a) => a.id === id);
      if (!ab) return { ok: false, error: "Habilidade não encontrada." };
      const cost = Math.max(0, Number(ab.epCost) || 0);
      if (activeCharacter.ep.current < cost) {
        const msg = `PE insuficiente para "${ab.name}". Necessário: ${cost} PE | Disponível: ${activeCharacter.ep.current} PE.`;
        notify("error", "Energia insuficiente", msg);
        return { ok: false, error: msg };
      }
      if (cost > 0) adjustEp(-cost, `Habilidade: ${ab.name}`, "ability");
      notify(
        "success",
        `Habilidade ativada: ${ab.name}`,
        cost > 0 ? `-${cost} PE consumidos.` : "Sem custo de PE."
      );
      return { ok: true };
    },
    [activeCharacter.abilities, activeCharacter.ep.current, adjustEp, notify]
  );

  // --- Attacks ---
  const addAttack = useCallback(
    (attack: Omit<Attack, "id">) => {
      mutateActive((s) => sheetMutations.applyAddAttack(s, attack), {
        summary: `Ataque cadastrado: ${attack.name}`,
      });
      notify("success", "Ataque cadastrado", attack.name);
    },
    [mutateActive, notify]
  );

  const updateAttack = useCallback(
    (id: string, partial: Partial<Attack>) => {
      mutateActive((s) => sheetMutations.applyUpdateAttack(s, id, partial), {
        summary: "Ataque atualizado",
      });
    },
    [mutateActive]
  );

  const duplicateAttack = useCallback(
    (id: string) => {
      const target = activeCharacter.attacks.find((a) => a.id === id);
      if (!target) return;
      const { id: _ignored, ...rest } = target;
      mutateActive(
        (s) =>
          sheetMutations.applyAddAttack(s, {
            ...rest,
            name: `${target.name} (Cópia)`,
          }),
        { summary: `Ataque duplicado: ${target.name}` }
      );
      notify("info", "Ataque duplicado", target.name);
    },
    [activeCharacter.attacks, mutateActive, notify]
  );

  const deleteAttack = useCallback(
    (id: string) => {
      mutateActive(
        (s) => ({ ...s, attacks: s.attacks.filter((a) => a.id !== id) }),
        { summary: "Ataque removido" }
      );
      notify("warning", "Ataque removido");
    },
    [mutateActive, notify]
  );

  const triggerAttack = useCallback(
    (id: string): ActionResult => {
      const atk = activeCharacter.attacks.find((a) => a.id === id);
      if (!atk) return { ok: false, error: "Ataque não encontrado." };
      const cost = Math.max(0, Number(atk.epCost) || 0);
      if (cost > 0 && activeCharacter.ep.current < cost) {
        const msg = `PE insuficiente para "${atk.name}". Necessário: ${cost} PE | Disponível: ${activeCharacter.ep.current} PE.`;
        notify("error", "Energia insuficiente", msg);
        return { ok: false, error: msg };
      }
      if (cost > 0) adjustEp(-cost, `Ataque: ${atk.name}`, "attack");
      notify(
        "success",
        `Ataque acionado: ${atk.name}`,
        `Dano: ${atk.damage || "—"}${cost > 0 ? ` • -${cost} PE` : ""}`
      );
      return { ok: true };
    },
    [activeCharacter.attacks, activeCharacter.ep.current, adjustEp, notify]
  );

  // --- Quickhacks ---
  const addQuickhack = useCallback(
    (quickhack: Omit<Quickhack, "id">) => {
      mutateActive((s) => sheetMutations.applyAddQuickhack(s, quickhack), {
        summary: `Quickhack criado: ${quickhack.name}`,
      });
      notify("success", "Quickhack adicionado", quickhack.name);
    },
    [mutateActive, notify]
  );

  const updateQuickhack = useCallback(
    (id: string, partial: Partial<Quickhack>) => {
      mutateActive((s) => sheetMutations.applyUpdateQuickhack(s, id, partial), {
        summary: "Quickhack atualizado",
      });
    },
    [mutateActive]
  );

  const duplicateQuickhack = useCallback(
    (id: string) => {
      const target = activeCharacter.quickhacks.find((q) => q.id === id);
      if (!target) return;
      const { id: _ignored, ...rest } = target;
      mutateActive(
        (s) =>
          sheetMutations.applyAddQuickhack(s, {
            ...rest,
            name: `${target.name} (Cópia)`,
          }),
        { summary: `Quickhack duplicado: ${target.name}` }
      );
      notify("info", "Quickhack duplicado", target.name);
    },
    [activeCharacter.quickhacks, mutateActive, notify]
  );

  const deleteQuickhack = useCallback(
    (id: string) => {
      mutateActive(
        (s) => ({ ...s, quickhacks: s.quickhacks.filter((q) => q.id !== id) }),
        { summary: "Quickhack removido" }
      );
      notify("warning", "Quickhack removido");
    },
    [mutateActive, notify]
  );

  const executeQuickhack = useCallback(
    (id: string): ActionResult => {
      const qh = activeCharacter.quickhacks.find((q) => q.id === id);
      if (!qh) return { ok: false, error: "Quickhack não encontrado." };
      const cost = Math.max(0, Number(qh.epCost) || 0);
      if (activeCharacter.ep.current < cost) {
        const msg = `PE insuficiente para executar "${qh.name}". Necessário: ${cost} PE | Disponível: ${activeCharacter.ep.current} PE.`;
        notify("error", "Falha no Upload // PE Insuficiente", msg);
        return { ok: false, error: msg };
      }
      if (cost > 0) adjustEp(-cost, `Quickhack: ${qh.name}`, "quickhack");
      notify(
        "success",
        `UPLOAD CONCLUÍDO // ${qh.name}`,
        cost > 0 ? `-${cost} PE drenados do deck.` : "Executado sem custo de PE."
      );
      return { ok: true };
    },
    [activeCharacter.quickhacks, activeCharacter.ep.current, adjustEp, notify]
  );

  // --- Inventory & Eddies ---
  const addInventoryItem = useCallback(
    (item: Omit<InventoryItem, "id">) => {
      const check = validateImageUrl(item.imageUrl);
      if (!check.valid) {
        notify("error", "URL de imagem bloqueada", check.error);
        return;
      }
      mutateActive(
        (s) =>
          sheetMutations.applyAddInventoryItem(s, {
            ...item,
            imageUrl: check.value || undefined,
          }),
        { summary: `Item adicionado: ${item.name}` }
      );
      notify("success", "Item adicionado ao inventário", item.name);
    },
    [mutateActive, notify]
  );

  const updateInventoryItem = useCallback(
    (id: string, partial: Partial<InventoryItem>) => {
      if (partial.imageUrl !== undefined) {
        const check = validateImageUrl(partial.imageUrl);
        if (!check.valid) {
          notify("error", "URL de imagem bloqueada", check.error);
          return;
        }
        partial = { ...partial, imageUrl: check.value || undefined };
      }
      mutateActive(
        (s) => sheetMutations.applyUpdateInventoryItem(s, id, partial),
        { summary: "Item de inventário atualizado" }
      );
    },
    [mutateActive, notify]
  );

  const duplicateInventoryItem = useCallback(
    (id: string) => {
      const target = activeCharacter.inventory.find((i) => i.id === id);
      if (!target) return;
      const { id: _ignored, ...rest } = target;
      mutateActive(
        (s) =>
          sheetMutations.applyAddInventoryItem(s, {
            ...rest,
            name: `${target.name} (Cópia)`,
            equipped: false,
          }),
        { summary: `Item duplicado: ${target.name}` }
      );
      notify("info", "Item duplicado", target.name);
    },
    [activeCharacter.inventory, mutateActive, notify]
  );

  const deleteInventoryItem = useCallback(
    (id: string) => {
      mutateActive(
        (s) => ({ ...s, inventory: s.inventory.filter((i) => i.id !== id) }),
        { summary: "Item removido do inventário" }
      );
      notify("warning", "Item removido do inventário");
    },
    [mutateActive, notify]
  );

  const adjustItemQuantity = useCallback(
    (id: string, delta: number) => {
      const item = activeCharacter.inventory.find((i) => i.id === id);
      mutateActive(
        (s) => ({
          ...s,
          inventory: s.inventory.map((i) =>
            i.id === id
              ? { ...i, quantity: Math.max(0, (Number(i.quantity) || 0) + delta) }
              : i
          ),
        }),
        {
          summary: item
            ? `Quantidade de "${item.name}" alterada (${delta > 0 ? `+${delta}` : delta})`
            : "Quantidade atualizada",
        }
      );
    },
    [activeCharacter.inventory, mutateActive]
  );

  const toggleItemEquipped = useCallback(
    (id: string) => {
      const item = activeCharacter.inventory.find((i) => i.id === id);
      mutateActive(
        (s) => ({
          ...s,
          inventory: s.inventory.map((i) =>
            i.id === id ? { ...i, equipped: !i.equipped } : i
          ),
        }),
        {
          summary: item
            ? `${item.equipped ? "Desequipou" : "Equipou"} ${item.name}`
            : "Equipamento alternado",
        }
      );
    },
    [activeCharacter.inventory, mutateActive]
  );

  const updateCarryCapacity = useCallback(
    (partial: Partial<CarryCapacityConfig>) => {
      mutateActive((s) => sheetMutations.applyCarryCapacityPatch(s, partial), {
        summary: "Capacidade de carga ajustada",
      });
    },
    [mutateActive]
  );

  const addEddies = useCallback(
    (
      amount: number,
      reason: string,
      category: EddiesTransactionCategory = "manual"
    ): ActionResult => {
      const val = Math.abs(Number(amount) || 0);
      if (val <= 0) return { ok: false, error: "Informe um valor maior que zero." };
      const prev = activeCharacter.eddies;
      const next = prev + val;
      mutateActive(
        (s) =>
          sheetMutations.applyEddiesTransaction(s, "credit", val, reason, category),
        {
          summary: `Eddies: ${formatEddies(prev)} → ${formatEddies(next)} (+${formatEddies(val)})`,
        }
      );
      notify("success", "Eddies creditados", `+${formatEddies(val)}`);
      return { ok: true };
    },
    [activeCharacter.eddies, mutateActive, notify]
  );

  const removeEddies = useCallback(
    (
      amount: number,
      reason: string,
      category: EddiesTransactionCategory = "manual"
    ): ActionResult => {
      const val = Math.abs(Number(amount) || 0);
      if (val <= 0) return { ok: false, error: "Informe um valor maior que zero." };
      if (activeCharacter.eddies < val) {
        const msg = `Saldo insuficiente. Necessário: ${formatEddies(val)} | Disponível: ${formatEddies(activeCharacter.eddies)}.`;
        notify("error", "Eddies insuficientes", msg);
        return { ok: false, error: msg };
      }
      const prev = activeCharacter.eddies;
      const next = prev - val;
      mutateActive(
        (s) =>
          sheetMutations.applyEddiesTransaction(s, "debit", val, reason, category),
        {
          summary: `Eddies: ${formatEddies(prev)} → ${formatEddies(next)} (-${formatEddies(val)})`,
        }
      );
      notify("info", "Eddies debitados", `-${formatEddies(val)}`);
      return { ok: true };
    },
    [activeCharacter.eddies, mutateActive, notify]
  );

  // --- Cyberimplants ---
  const updateBaseMaxCapacity = useCallback(
    (value: number) => {
      const nextCap = Math.max(0, Number(value) || 0);
      mutateActive((s) => ({ ...s, baseMaxCyberneticCapacity: nextCap }), {
        summary: `Capacidade Cibernética Base ajustada para ${nextCap}`,
      });
    },
    [mutateActive]
  );

  const addImplant = useCallback(
    (implant: Omit<Cyberimplant, "id">): ActionResult => {
      const imgCheck = validateImageUrl(implant.imageUrl);
      if (!imgCheck.valid) {
        notify("error", "URL de imagem bloqueada", imgCheck.error);
        return { ok: false, error: imgCheck.error };
      }
      const capacityCost = Math.max(0, Number(implant.capacityCost) || 0);
      if (
        implant.installed &&
        derived.cybernetics.usedCapacity + capacityCost >
          derived.cybernetics.effectiveMaxCapacity
      ) {
        const msg = `Capacidade cibernética insuficiente (${derived.cybernetics.usedCapacity} + ${capacityCost} > ${derived.cybernetics.effectiveMaxCapacity}). O implante não foi instalado.`;
        notify("error", "Limite de Capacidade Excedido", msg);
        return { ok: false, error: msg };
      }

      mutateActive(
        (s) =>
          sheetMutations.applyAddImplant(
            s,
            { ...implant, imageUrl: imgCheck.value || undefined },
            capacityCost
          ),
        {
          summary: implant.installed
            ? `Criou e instalou implante: ${implant.name}`
            : `Criou implante armazenado: ${implant.name}`,
        }
      );
      notify(
        "success",
        "Implante criado",
        implant.installed
          ? `${implant.name} instalado com sucesso.`
          : `${implant.name} armazenado no inventário.`
      );
      return { ok: true };
    },
    [
      derived.cybernetics.effectiveMaxCapacity,
      derived.cybernetics.usedCapacity,
      mutateActive,
      notify,
    ]
  );

  const buyImplant = useCallback(
    (implant: Omit<Cyberimplant, "id">): ActionResult => {
      const imgCheck = validateImageUrl(implant.imageUrl);
      if (!imgCheck.valid) {
        notify("error", "URL de imagem bloqueada", imgCheck.error);
        return { ok: false, error: imgCheck.error };
      }
      const cost = Math.max(0, Number(implant.purchaseCost) || 0);
      if (activeCharacter.eddies < cost) {
        const msg = `Saldo insuficiente para adquirir "${implant.name}". Custo: ${formatEddies(cost)} | Saldo: ${formatEddies(activeCharacter.eddies)}.`;
        notify("error", "Compra Bloqueada // Eddies Insuficientes", msg);
        return { ok: false, error: msg };
      }

      mutateActive(
        (s) =>
          sheetMutations.applyBuyImplant(
            s,
            { ...implant, imageUrl: imgCheck.value || undefined },
            cost
          ),
        {
          summary: `Comprou implante: ${implant.name} (-${formatEddies(cost)})`,
        }
      );
      notify(
        "success",
        "Implante adquirido",
        `${implant.name} adicionado aos implantes armazenados (-${formatEddies(cost)}).`
      );
      return { ok: true };
    },
    [activeCharacter.eddies, mutateActive, notify]
  );

  const updateImplant = useCallback(
    (id: string, partial: Partial<Cyberimplant>): ActionResult => {
      const existing = activeCharacter.implants.find((i) => i.id === id);
      if (!existing) return { ok: false, error: "Implante não encontrado." };

      if (partial.imageUrl !== undefined) {
        const imgCheck = validateImageUrl(partial.imageUrl);
        if (!imgCheck.valid) {
          notify("error", "URL de imagem bloqueada", imgCheck.error);
          return { ok: false, error: imgCheck.error };
        }
        partial = { ...partial, imageUrl: imgCheck.value || undefined };
      }

      if (existing.installed && partial.capacityCost !== undefined) {
        const nextCost = Math.max(0, Number(partial.capacityCost) || 0);
        const projectedUsed =
          derived.cybernetics.usedCapacity - existing.capacityCost + nextCost;
        if (projectedUsed > derived.cybernetics.effectiveMaxCapacity) {
          const msg = `O novo custo de capacidade (${nextCost}) excederia o limite efetivo (${derived.cybernetics.effectiveMaxCapacity}).`;
          notify("error", "Capacidade insuficiente", msg);
          return { ok: false, error: msg };
        }
      }

      mutateActive(
        (s) => ({
          ...s,
          implants: s.implants.map((imp) =>
            imp.id === id ? { ...imp, ...partial } : imp
          ),
        }),
        { summary: `Implante editado: ${partial.name ?? existing.name}` }
      );
      return { ok: true };
    },
    [
      activeCharacter.implants,
      derived.cybernetics.effectiveMaxCapacity,
      derived.cybernetics.usedCapacity,
      mutateActive,
      notify,
    ]
  );

  const duplicateImplant = useCallback(
    (id: string) => {
      const target = activeCharacter.implants.find((i) => i.id === id);
      if (!target) return;
      const cloned: Cyberimplant = {
        ...JSON.parse(JSON.stringify(target)),
        id: generateId("imp"),
        name: `${target.name} (Cópia)`,
        installed: false,
        isActive: false,
        enabled: true,
      };
      mutateActive((s) => ({ ...s, implants: [cloned, ...s.implants] }), {
        summary: `Implante duplicado: ${target.name}`,
      });
      notify(
        "info",
        "Implante duplicado",
        `${cloned.name} salvo em Implantes Armazenados.`
      );
    },
    [activeCharacter.implants, mutateActive, notify]
  );

  const deleteImplant = useCallback(
    (id: string) => {
      const target = activeCharacter.implants.find((i) => i.id === id);
      mutateActive(
        (s) => ({ ...s, implants: s.implants.filter((i) => i.id !== id) }),
        {
          summary: target
            ? `Implante excluído: ${target.name}`
            : "Implante excluído",
        }
      );
      notify(
        "warning",
        "Implante excluído",
        target ? `${target.name} foi removido permanentemente.` : undefined
      );
    },
    [activeCharacter.implants, mutateActive, notify]
  );

  const installImplant = useCallback(
    (id: string, chargeInstallCost = true): ActionResult => {
      const imp = activeCharacter.implants.find((i) => i.id === id);
      if (!imp) return { ok: false, error: "Implante não encontrado." };
      if (imp.installed) {
        return { ok: false, error: "Este implante já está instalado." };
      }

      const capCost = Math.max(0, Number(imp.capacityCost) || 0);
      if (
        derived.cybernetics.usedCapacity + capCost >
        derived.cybernetics.effectiveMaxCapacity
      ) {
        const msg = `Capacidade cibernética insuficiente para "${imp.name}". Uso atual: ${derived.cybernetics.usedCapacity}/${derived.cybernetics.effectiveMaxCapacity} • Custo do implante: ${capCost}.`;
        notify("error", "Instalação Bloqueada // Sem Capacidade", msg);
        return { ok: false, error: msg };
      }

      const installFee = chargeInstallCost
        ? Math.max(0, Number(imp.installCost) || 0)
        : 0;
      if (installFee > 0 && activeCharacter.eddies < installFee) {
        const msg = `Saldo insuficiente para taxa de instalação (${formatEddies(installFee)}). Disponível: ${formatEddies(activeCharacter.eddies)}.`;
        notify("error", "Instalação Bloqueada // Eddies Insuficientes", msg);
        return { ok: false, error: msg };
      }

      mutateActive(
        (s) => sheetMutations.applyInstallImplant(s, imp, capCost, installFee),
        {
          summary: `Instalou implante: ${imp.name}${installFee > 0 ? ` (-${formatEddies(installFee)})` : ""}`,
        }
      );
      notify(
        "success",
        "Implante instalado",
        `${imp.name} integrado ao corpo${imp.activationMode === "passive" ? " (efeitos passivos ativos)" : " (pronto para ativação)"}.`
      );
      return { ok: true };
    },
    [
      activeCharacter.eddies,
      activeCharacter.implants,
      derived.cybernetics.effectiveMaxCapacity,
      derived.cybernetics.usedCapacity,
      mutateActive,
      notify,
    ]
  );

  const uninstallImplant = useCallback(
    (id: string, chargeRemovalCost = true): ActionResult => {
      const imp = activeCharacter.implants.find((i) => i.id === id);
      if (!imp) return { ok: false, error: "Implante não encontrado." };
      if (!imp.installed) {
        return { ok: false, error: "Este implante já está desinstalado." };
      }

      const removalFee = chargeRemovalCost
        ? Math.max(0, Number(imp.removalCost) || 0)
        : 0;
      if (removalFee > 0 && activeCharacter.eddies < removalFee) {
        const msg = `Saldo insuficiente para taxa de remoção (${formatEddies(removalFee)}). Disponível: ${formatEddies(activeCharacter.eddies)}.`;
        notify("error", "Remoção Bloqueada // Eddies Insuficientes", msg);
        return { ok: false, error: msg };
      }

      mutateActive(
        (s) => sheetMutations.applyUninstallImplant(s, imp, removalFee),
        { summary: `Desinstalou implante: ${imp.name}` }
      );
      notify(
        "info",
        "Implante desinstalado",
        `${imp.name} removido, modificadores revertidos e item devolvido ao inventário.`
      );
      return { ok: true };
    },
    [activeCharacter.eddies, activeCharacter.implants, mutateActive, notify]
  );

  const togglePassiveImplantEnabled = useCallback(
    (id: string) => {
      const imp = activeCharacter.implants.find((i) => i.id === id);
      if (!imp || !imp.installed || imp.activationMode !== "passive") return;
      const nextEnabled = !imp.enabled;
      mutateActive(
        (s) => ({
          ...s,
          implants: s.implants.map((item) =>
            item.id === id ? { ...item, enabled: nextEnabled } : item
          ),
          implantHistory: sheetMutations.appendImplantHistory(
            s,
            imp.id,
            imp.name,
            nextEnabled ? "enable" : "disable",
            nextEnabled
              ? "Implante passivo reabilitado."
              : "Implante passivo temporariamente desabilitado (EMP / interferência)."
          ),
        }),
        {
          summary: `${nextEnabled ? "Reabilitou" : "Suspendeu"} implante: ${imp.name}`,
        }
      );
      notify(
        "info",
        nextEnabled ? "Implante reabilitado" : "Implante suspenso",
        imp.name
      );
    },
    [activeCharacter.implants, mutateActive, notify]
  );

  const activateImplant = useCallback(
    (id: string): ActionResult => {
      const imp = activeCharacter.implants.find((i) => i.id === id);
      if (!imp) return { ok: false, error: "Implante não encontrado." };
      if (!imp.installed) {
        const msg = "Instale o implante antes de ativá-lo.";
        notify("error", "Implante não instalado", msg);
        return { ok: false, error: msg };
      }
      if (imp.activationMode !== "active") {
        return { ok: false, error: "Este implante é passivo." };
      }
      if (imp.isActive) {
        return { ok: false, error: "Este implante já está ativo." };
      }

      const cost = Math.max(0, Number(imp.epCost) || 0);
      if (activeCharacter.ep.current < cost) {
        const msg = `PE insuficiente para ativar "${imp.name}". Necessário: ${cost} PE | Disponível: ${activeCharacter.ep.current} PE.`;
        notify("error", "Ativação Bloqueada // PE Insuficiente", msg);
        return { ok: false, error: msg };
      }

      mutateActive((s) => sheetMutations.applyActivateImplant(s, imp, cost), {
        summary: `Ativou ${imp.name}${cost > 0 ? ` (-${cost} PE)` : ""}`,
      });
      notify(
        "success",
        `IMPLANTE ATIVO // ${imp.name}`,
        cost > 0
          ? `-${cost} PE consumidos. Modificadores aplicados em toda a ficha.`
          : "Modificadores aplicados em toda a ficha."
      );
      return { ok: true };
    },
    [activeCharacter.ep.current, activeCharacter.implants, mutateActive, notify]
  );

  const deactivateImplant = useCallback(
    (id: string) => {
      const imp = activeCharacter.implants.find((i) => i.id === id);
      if (!imp || !imp.isActive) return;
      mutateActive((s) => sheetMutations.applyDeactivateImplant(s, imp), {
        summary: `Desativou implante: ${imp.name}`,
      });
      notify(
        "info",
        "Implante desativado",
        `${imp.name} voltou ao modo de espera.`
      );
    },
    [activeCharacter.implants, mutateActive, notify]
  );

  // --- Cybernetic Overload ---
  const updateOverloadConfig = useCallback(
    (partial: Partial<OverloadConfig>) => {
      mutateActive((s) => sheetMutations.applyOverloadPatch(s, partial), {
        summary: "Configuração de Sobrecarga atualizada",
      });
    },
    [mutateActive]
  );

  const adjustOverload = useCallback(
    (delta: number) => {
      const nextVal = Math.max(
        0,
        (Number(activeCharacter.overload.current) || 0) + delta
      );
      mutateActive((s) => sheetMutations.applyOverloadDelta(s, delta), {
        summary: `Sobrecarga Cibernética: ${activeCharacter.overload.current} → ${nextVal}`,
      });
    },
    [activeCharacter.overload.current, mutateActive]
  );

  const addOverloadThreshold = useCallback(
    (threshold: Omit<OverloadThreshold, "id">) => {
      mutateActive(
        (s) => sheetMutations.applyAddOverloadThreshold(s, threshold),
        { summary: `Novo limiar de sobrecarga: ${threshold.title}` }
      );
    },
    [mutateActive]
  );

  const updateOverloadThreshold = useCallback(
    (id: string, partial: Partial<OverloadThreshold>) => {
      mutateActive(
        (s) => sheetMutations.applyUpdateOverloadThreshold(s, id, partial),
        { summary: "Limiar de sobrecarga atualizado" }
      );
    },
    [mutateActive]
  );

  const deleteOverloadThreshold = useCallback(
    (id: string) => {
      mutateActive((s) => sheetMutations.applyDeleteOverloadThreshold(s, id), {
        summary: "Limiar de sobrecarga removido",
      });
    },
    [mutateActive]
  );

  const value: SheetContextValue = {
    characterId: record.id,
    activeCharacter,
    ownerProfile: record.owner,
    switcherCharacters,
    isGmOverride,
    derived,
    activeTab,
    setActiveTab,
    realtimeStatus,
    hasUnsavedChanges,
    lastSavedAt,
    isRemotePulsing,
    gmInspecting,
    otherViewers,
    saveNow,
    refreshFromServer,
    toasts,
    notify,
    dismissToast,
    exportCurrentCharacter,
    updateIdentity,
    updateAttribute,
    adjustHp,
    adjustEp,
    updateHpConfig,
    updateEpConfig,
    updateDefense,
    addCondition,
    updateCondition,
    toggleCondition,
    deleteCondition,
    clearResourceLogs,
    updateSkill,
    addSkill,
    deleteSkill,
    addAbility,
    updateAbility,
    duplicateAbility,
    deleteAbility,
    activateAbility,
    addAttack,
    updateAttack,
    duplicateAttack,
    deleteAttack,
    triggerAttack,
    addQuickhack,
    updateQuickhack,
    duplicateQuickhack,
    deleteQuickhack,
    executeQuickhack,
    addInventoryItem,
    updateInventoryItem,
    duplicateInventoryItem,
    deleteInventoryItem,
    adjustItemQuantity,
    toggleItemEquipped,
    updateCarryCapacity,
    addEddies,
    removeEddies,
    updateBaseMaxCapacity,
    addImplant,
    buyImplant,
    updateImplant,
    duplicateImplant,
    deleteImplant,
    installImplant,
    uninstallImplant,
    togglePassiveImplantEnabled,
    activateImplant,
    deactivateImplant,
    updateOverloadConfig,
    adjustOverload,
    addOverloadThreshold,
    updateOverloadThreshold,
    deleteOverloadThreshold,
  };

  return (
    <SheetContext.Provider value={value}>{children}</SheetContext.Provider>
  );
}

export function useSheet() {
  const ctx = useContext(SheetContext);
  if (!ctx) {
    throw new Error("useSheet must be used inside a SheetProvider");
  }
  return ctx;
}
