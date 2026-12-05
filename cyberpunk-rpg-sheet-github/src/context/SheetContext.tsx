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
  ImplantHistoryAction,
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
  CharacterRowWithOwner,
  PresenceParticipant,
  Profile,
  RealtimeStatus,
} from "@/types/database";
import { computeDerivedStats } from "@/lib/calculations";
import { generateId } from "@/lib/defaultData";
import { exportCharacterAsJson } from "@/lib/storage";
import { formatEddies } from "@/lib/icons";
import {
  MutationOptions,
  useRealtimeCharacter,
} from "@/hooks/useRealtimeCharacter";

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
  ownerProfile: Pick<Profile, "id" | "display_name" | "email" | "role"> | null;
  switcherCharacters: CharacterRowWithOwner[];
  isGmOverride: boolean;
  derived: DerivedStats;
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  realtimeStatus: RealtimeStatus;
  lastSavedAt: string | null;
  isRemotePulsing: boolean;
  gmInspecting: boolean;
  otherViewers: PresenceParticipant[];
  toasts: ToastMessage[];
  notify: (
    type: ToastMessage["type"],
    title: string,
    message?: string
  ) => void;
  dismissToast: (id: string) => void;

  // Export
  exportCurrentCharacter: () => string;

  // Identity
  updateIdentity: (partial: Partial<CharacterIdentity>) => void;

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
  record: CharacterRowWithOwner;
  switcherCharacters?: CharacterRowWithOwner[];
  currentUserProfile: Profile | null;
  isGmOverride: boolean;
  children: React.ReactNode;
}

export function SheetProvider({
  record,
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
      notify(
        "info",
        isGmOverride
          ? "Atualização do Jogador (Tempo Real)"
          : "Atualização Remota Recebida",
        summary
      );
    },
    [isGmOverride, notify]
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
      notify("error", "Falha na sincronização", message);
    },
    [notify]
  );

  const {
    sheet: activeCharacter,
    applyMutation,
    realtimeStatus,
    lastSavedAt,
    isRemotePulsing,
    otherViewers,
    gmInspecting,
  } = useRealtimeCharacter({
    characterId: record.id,
    initialSheet: record.sheet_data,
    initialUpdatedAt: record.updated_at,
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
      applyMutation(updater, options);
    },
    [applyMutation]
  );

  const exportCurrentCharacter = useCallback(() => {
    return exportCharacterAsJson(activeCharacter);
  }, [activeCharacter]);

  // --- Identity (debounced for smooth typing) ---
  const updateIdentity = useCallback(
    (partial: Partial<CharacterIdentity>) => {
      const isPortraitChange = partial.portrait !== undefined;
      mutateActive(
        (s) => ({
          ...s,
          identity: { ...s.identity, ...partial },
        }),
        {
          summary: isPortraitChange
            ? "Retrato do personagem atualizado"
            : "Identidade atualizada",
          debounceMs: isPortraitChange ? 0 : 450,
        }
      );
    },
    [mutateActive]
  );

  // --- Attributes ---
  const updateAttribute = useCallback(
    (key: AttributeKey, partial: Partial<AttributeSource>) => {
      const isNotes = partial.notes !== undefined && partial.base === undefined && partial.otherModifier === undefined;
      mutateActive(
        (s) => ({
          ...s,
          attributes: {
            ...s.attributes,
            [key]: { ...s.attributes[key], ...partial },
          },
        }),
        {
          summary: `Atributo ${key.toUpperCase()} ajustado`,
          debounceMs: isNotes ? 450 : 200,
        }
      );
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
        (s) => {
          const stats = computeDerivedStats(s);
          const curPrev = s.hp.current;
          const curNext =
            delta > 0
              ? Math.min(stats.maxHp.final, curPrev + delta)
              : Math.max(0, curPrev + delta);
          const actualDelta = curNext - curPrev;
          const logEntry = {
            id: generateId("rlog"),
            timestamp: new Date().toISOString(),
            resource: "hp" as const,
            delta: actualDelta !== 0 ? actualDelta : delta,
            previousValue: curPrev,
            resultingValue: curNext,
            reason:
              reason.trim() || (delta < 0 ? "Dano recebido" : "Cura aplicada"),
            sourceType,
          };
          return {
            ...s,
            hp: { ...s.hp, current: curNext },
            resourceLogs: [logEntry, ...s.resourceLogs].slice(0, 120),
          };
        },
        {
          summary: `PV: ${prevVal} → ${nextVal} (${reason.trim() || (delta < 0 ? "Dano" : "Cura")})`,
          debounceMs: 0,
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
        (s) => {
          const stats = computeDerivedStats(s);
          const curPrev = s.ep.current;
          const curNext =
            delta > 0
              ? Math.min(stats.maxEp.final, curPrev + delta)
              : Math.max(0, curPrev + delta);
          const actualDelta = curNext - curPrev;
          const logEntry = {
            id: generateId("rlog"),
            timestamp: new Date().toISOString(),
            resource: "ep" as const,
            delta: actualDelta !== 0 ? actualDelta : delta,
            previousValue: curPrev,
            resultingValue: curNext,
            reason:
              reason.trim() ||
              (delta < 0 ? "Gasto de energia" : "Recuperação de energia"),
            sourceType,
          };
          return {
            ...s,
            ep: { ...s.ep, current: curNext },
            resourceLogs: [logEntry, ...s.resourceLogs].slice(0, 120),
          };
        },
        {
          summary: `PE: ${prevVal} → ${nextVal} (${reason.trim() || "Energia"})`,
          debounceMs: 0,
        }
      );
    },
    [activeCharacter.ep.current, derived.maxEp.final, mutateActive]
  );

  const updateHpConfig = useCallback(
    (partial: Partial<ResourcePool>) => {
      mutateActive(
        (s) => ({ ...s, hp: { ...s.hp, ...partial } }),
        { summary: "Configuração de PV Máx atualizada", debounceMs: 300 }
      );
    },
    [mutateActive]
  );

  const updateEpConfig = useCallback(
    (partial: Partial<ResourcePool>) => {
      mutateActive(
        (s) => ({ ...s, ep: { ...s.ep, ...partial } }),
        { summary: "Configuração de PE Máx atualizada", debounceMs: 300 }
      );
    },
    [mutateActive]
  );

  const updateDefense = useCallback(
    (partial: Partial<DefenseConfig>) => {
      mutateActive(
        (s) => ({ ...s, defense: { ...s.defense, ...partial } }),
        { summary: "Defesa ajustada", debounceMs: 250 }
      );
    },
    [mutateActive]
  );

  const addCondition = useCallback(
    (condition: Omit<Condition, "id">) => {
      mutateActive(
        (s) => ({
          ...s,
          conditions: [{ ...condition, id: generateId("cond") }, ...s.conditions],
        }),
        { summary: `Condição adicionada: ${condition.name}`, debounceMs: 0 }
      );
      notify("info", "Condição adicionada", condition.name);
    },
    [mutateActive, notify]
  );

  const updateCondition = useCallback(
    (id: string, partial: Partial<Condition>) => {
      mutateActive(
        (s) => ({
          ...s,
          conditions: s.conditions.map((c) =>
            c.id === id ? { ...c, ...partial } : c
          ),
        }),
        { summary: "Condição atualizada", debounceMs: 0 }
      );
    },
    [mutateActive]
  );

  const toggleCondition = useCallback(
    (id: string) => {
      const target = activeCharacter.conditions.find((c) => c.id === id);
      mutateActive(
        (s) => ({
          ...s,
          conditions: s.conditions.map((c) =>
            c.id === id ? { ...c, active: !c.active } : c
          ),
        }),
        {
          summary: target
            ? `Condição "${target.name}" ${target.active ? "desativada" : "ativada"}`
            : "Condição alternada",
          debounceMs: 0,
        }
      );
    },
    [activeCharacter.conditions, mutateActive]
  );

  const deleteCondition = useCallback(
    (id: string) => {
      const target = activeCharacter.conditions.find((c) => c.id === id);
      mutateActive(
        (s) => ({
          ...s,
          conditions: s.conditions.filter((c) => c.id !== id),
        }),
        {
          summary: target
            ? `Condição removida: ${target.name}`
            : "Condição removida",
          debounceMs: 0,
        }
      );
    },
    [activeCharacter.conditions, mutateActive]
  );

  const clearResourceLogs = useCallback(() => {
    mutateActive(
      (s) => ({ ...s, resourceLogs: [] }),
      { summary: "Histórico de PV/PE limpo", debounceMs: 0 }
    );
    notify("info", "Histórico limpo", "Os registros de PV/PE foram limpos.");
  }, [mutateActive, notify]);

  // --- Skills ---
  const updateSkill = useCallback(
    (id: string, partial: Partial<Skill>) => {
      const sk = activeCharacter.skills.find((x) => x.id === id);
      mutateActive(
        (s) => ({
          ...s,
          skills: s.skills.map((item) =>
            item.id === id ? { ...item, ...partial } : item
          ),
        }),
        {
          summary: sk ? `Perícia ajustada: ${sk.name}` : "Perícia ajustada",
          debounceMs: 300,
        }
      );
    },
    [activeCharacter.skills, mutateActive]
  );

  const addSkill = useCallback(
    (skill: Omit<Skill, "id">) => {
      mutateActive(
        (s) => ({
          ...s,
          skills: [
            ...s.skills,
            { ...skill, id: generateId("sk"), isCustom: true },
          ],
        }),
        { summary: `Perícia criada: ${skill.name}`, debounceMs: 0 }
      );
      notify("success", "Perícia criada", skill.name);
    },
    [mutateActive, notify]
  );

  const deleteSkill = useCallback(
    (id: string) => {
      mutateActive(
        (s) => ({
          ...s,
          skills: s.skills.filter((sk) => sk.id !== id),
        }),
        { summary: "Perícia customizada removida", debounceMs: 0 }
      );
      notify("warning", "Perícia removida");
    },
    [mutateActive, notify]
  );

  // --- Abilities ---
  const addAbility = useCallback(
    (ability: Omit<Ability, "id">) => {
      mutateActive(
        (s) => ({
          ...s,
          abilities: [{ ...ability, id: generateId("ab") }, ...s.abilities],
        }),
        { summary: `Habilidade criada: ${ability.name}`, debounceMs: 0 }
      );
      notify("success", "Habilidade adicionada", ability.name);
    },
    [mutateActive, notify]
  );

  const updateAbility = useCallback(
    (id: string, partial: Partial<Ability>) => {
      mutateActive(
        (s) => ({
          ...s,
          abilities: s.abilities.map((ab) =>
            ab.id === id ? { ...ab, ...partial } : ab
          ),
        }),
        { summary: "Habilidade atualizada", debounceMs: 0 }
      );
    },
    [mutateActive]
  );

  const duplicateAbility = useCallback(
    (id: string) => {
      const target = activeCharacter.abilities.find((a) => a.id === id);
      if (!target) return;
      mutateActive(
        (s) => ({
          ...s,
          abilities: [
            {
              ...target,
              id: generateId("ab"),
              name: `${target.name} (Cópia)`,
            },
            ...s.abilities,
          ],
        }),
        { summary: `Habilidade duplicada: ${target.name}`, debounceMs: 0 }
      );
      notify("info", "Habilidade duplicada", target.name);
    },
    [activeCharacter.abilities, mutateActive, notify]
  );

  const deleteAbility = useCallback(
    (id: string) => {
      mutateActive(
        (s) => ({
          ...s,
          abilities: s.abilities.filter((a) => a.id !== id),
        }),
        { summary: "Habilidade removida", debounceMs: 0 }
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

      if (cost > 0) {
        adjustEp(-cost, `Habilidade: ${ab.name}`, "ability");
      }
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
      mutateActive(
        (s) => ({
          ...s,
          attacks: [{ ...attack, id: generateId("atk") }, ...s.attacks],
        }),
        { summary: `Ataque cadastrado: ${attack.name}`, debounceMs: 0 }
      );
      notify("success", "Ataque cadastrado", attack.name);
    },
    [mutateActive, notify]
  );

  const updateAttack = useCallback(
    (id: string, partial: Partial<Attack>) => {
      mutateActive(
        (s) => ({
          ...s,
          attacks: s.attacks.map((a) =>
            a.id === id ? { ...a, ...partial } : a
          ),
        }),
        { summary: "Ataque atualizado", debounceMs: 0 }
      );
    },
    [mutateActive]
  );

  const duplicateAttack = useCallback(
    (id: string) => {
      const target = activeCharacter.attacks.find((a) => a.id === id);
      if (!target) return;
      mutateActive(
        (s) => ({
          ...s,
          attacks: [
            { ...target, id: generateId("atk"), name: `${target.name} (Cópia)` },
            ...s.attacks,
          ],
        }),
        { summary: `Ataque duplicado: ${target.name}`, debounceMs: 0 }
      );
      notify("info", "Ataque duplicado", target.name);
    },
    [activeCharacter.attacks, mutateActive, notify]
  );

  const deleteAttack = useCallback(
    (id: string) => {
      mutateActive(
        (s) => ({
          ...s,
          attacks: s.attacks.filter((a) => a.id !== id),
        }),
        { summary: "Ataque removido", debounceMs: 0 }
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
      if (cost > 0) {
        adjustEp(-cost, `Ataque: ${atk.name}`, "attack");
      }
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
      mutateActive(
        (s) => ({
          ...s,
          quickhacks: [{ ...quickhack, id: generateId("qh") }, ...s.quickhacks],
        }),
        { summary: `Quickhack criado: ${quickhack.name}`, debounceMs: 0 }
      );
      notify("success", "Quickhack adicionado", quickhack.name);
    },
    [mutateActive, notify]
  );

  const updateQuickhack = useCallback(
    (id: string, partial: Partial<Quickhack>) => {
      mutateActive(
        (s) => ({
          ...s,
          quickhacks: s.quickhacks.map((q) =>
            q.id === id ? { ...q, ...partial } : q
          ),
        }),
        { summary: "Quickhack atualizado", debounceMs: 0 }
      );
    },
    [mutateActive]
  );

  const duplicateQuickhack = useCallback(
    (id: string) => {
      const target = activeCharacter.quickhacks.find((q) => q.id === id);
      if (!target) return;
      mutateActive(
        (s) => ({
          ...s,
          quickhacks: [
            { ...target, id: generateId("qh"), name: `${target.name} (Cópia)` },
            ...s.quickhacks,
          ],
        }),
        { summary: `Quickhack duplicado: ${target.name}`, debounceMs: 0 }
      );
      notify("info", "Quickhack duplicado", target.name);
    },
    [activeCharacter.quickhacks, mutateActive, notify]
  );

  const deleteQuickhack = useCallback(
    (id: string) => {
      mutateActive(
        (s) => ({
          ...s,
          quickhacks: s.quickhacks.filter((q) => q.id !== id),
        }),
        { summary: "Quickhack removido", debounceMs: 0 }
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
      if (cost > 0) {
        adjustEp(-cost, `Quickhack: ${qh.name}`, "quickhack");
      }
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
      mutateActive(
        (s) => ({
          ...s,
          inventory: [{ ...item, id: generateId("inv") }, ...s.inventory],
        }),
        { summary: `Item adicionado: ${item.name}`, debounceMs: 0 }
      );
      notify("success", "Item adicionado ao inventário", item.name);
    },
    [mutateActive, notify]
  );

  const updateInventoryItem = useCallback(
    (id: string, partial: Partial<InventoryItem>) => {
      mutateActive(
        (s) => ({
          ...s,
          inventory: s.inventory.map((it) =>
            it.id === id ? { ...it, ...partial } : it
          ),
        }),
        { summary: "Item de inventário atualizado", debounceMs: 0 }
      );
    },
    [mutateActive]
  );

  const duplicateInventoryItem = useCallback(
    (id: string) => {
      const target = activeCharacter.inventory.find((i) => i.id === id);
      if (!target) return;
      mutateActive(
        (s) => ({
          ...s,
          inventory: [
            {
              ...target,
              id: generateId("inv"),
              name: `${target.name} (Cópia)`,
              equipped: false,
            },
            ...s.inventory,
          ],
        }),
        { summary: `Item duplicado: ${target.name}`, debounceMs: 0 }
      );
      notify("info", "Item duplicado", target.name);
    },
    [activeCharacter.inventory, mutateActive, notify]
  );

  const deleteInventoryItem = useCallback(
    (id: string) => {
      mutateActive(
        (s) => ({
          ...s,
          inventory: s.inventory.filter((i) => i.id !== id),
        }),
        { summary: "Item removido do inventário", debounceMs: 0 }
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
              ? {
                  ...i,
                  quantity: Math.max(0, (Number(i.quantity) || 0) + delta),
                }
              : i
          ),
        }),
        {
          summary: item
            ? `Quantidade de "${item.name}" alterada (${delta > 0 ? `+${delta}` : delta})`
            : "Quantidade atualizada",
          debounceMs: 0,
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
          debounceMs: 0,
        }
      );
    },
    [activeCharacter.inventory, mutateActive]
  );

  const updateCarryCapacity = useCallback(
    (partial: Partial<CarryCapacityConfig>) => {
      mutateActive(
        (s) => ({
          ...s,
          carryCapacity: { ...s.carryCapacity, ...partial },
        }),
        { summary: "Capacidade de carga ajustada", debounceMs: 250 }
      );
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
      if (val <= 0) {
        return { ok: false, error: "Informe um valor maior que zero." };
      }
      const prev = activeCharacter.eddies;
      const next = prev + val;
      mutateActive(
        (s) => {
          const nextBalance = s.eddies + val;
          return {
            ...s,
            eddies: nextBalance,
            eddiesTransactions: [
              {
                id: generateId("tx"),
                timestamp: new Date().toISOString(),
                type: "credit" as const,
                amount: val,
                resultingBalance: nextBalance,
                reason: reason.trim() || "Crédito de Eddies",
                category,
              },
              ...s.eddiesTransactions,
            ].slice(0, 150),
          };
        },
        {
          summary: `Eddies: ${formatEddies(prev)} → ${formatEddies(next)} (+${formatEddies(val)})`,
          debounceMs: 0,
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
      if (val <= 0) {
        return { ok: false, error: "Informe um valor maior que zero." };
      }
      if (activeCharacter.eddies < val) {
        const msg = `Saldo insuficiente. Necessário: ${formatEddies(val)} | Disponível: ${formatEddies(activeCharacter.eddies)}.`;
        notify("error", "Eddies insuficientes", msg);
        return { ok: false, error: msg };
      }
      const prev = activeCharacter.eddies;
      const next = prev - val;
      mutateActive(
        (s) => {
          const nextBalance = s.eddies - val;
          return {
            ...s,
            eddies: nextBalance,
            eddiesTransactions: [
              {
                id: generateId("tx"),
                timestamp: new Date().toISOString(),
                type: "debit" as const,
                amount: val,
                resultingBalance: nextBalance,
                reason: reason.trim() || "Débito de Eddies",
                category,
              },
              ...s.eddiesTransactions,
            ].slice(0, 150),
          };
        },
        {
          summary: `Eddies: ${formatEddies(prev)} → ${formatEddies(next)} (-${formatEddies(val)})`,
          debounceMs: 0,
        }
      );
      notify("info", "Eddies debitados", `-${formatEddies(val)}`);
      return { ok: true };
    },
    [activeCharacter.eddies, mutateActive, notify]
  );

  // --- Cyberimplants ---
  const appendImplantHistory = (
    sheet: CharacterSheet,
    implantId: string,
    implantName: string,
    action: ImplantHistoryAction,
    details: string,
    eddiesCost?: number,
    epCost?: number
  ) => {
    return [
      {
        id: generateId("ih"),
        timestamp: new Date().toISOString(),
        implantId,
        implantName,
        action,
        details,
        eddiesCost,
        epCost,
      },
      ...sheet.implantHistory,
    ].slice(0, 150);
  };

  const updateBaseMaxCapacity = useCallback(
    (value: number) => {
      const nextCap = Math.max(0, Number(value) || 0);
      mutateActive(
        (s) => ({
          ...s,
          baseMaxCyberneticCapacity: nextCap,
        }),
        {
          summary: `Capacidade Cibernética Base ajustada para ${nextCap}`,
          debounceMs: 250,
        }
      );
    },
    [mutateActive]
  );

  const addImplant = useCallback(
    (implant: Omit<Cyberimplant, "id">): ActionResult => {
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

      const newId = generateId("imp");
      mutateActive(
        (s) => ({
          ...s,
          implants: [
            {
              ...implant,
              id: newId,
              capacityCost,
              isActive: false,
              enabled: implant.enabled ?? true,
            },
            ...s.implants,
          ],
          implantHistory: implant.installed
            ? appendImplantHistory(
                s,
                newId,
                implant.name,
                "install",
                `Implante customizado criado e instalado (${capacityCost} cap.).`
              )
            : s.implantHistory,
        }),
        {
          summary: implant.installed
            ? `Criou e instalou implante: ${implant.name}`
            : `Criou implante armazenado: ${implant.name}`,
          debounceMs: 0,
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
      const cost = Math.max(0, Number(implant.purchaseCost) || 0);
      if (activeCharacter.eddies < cost) {
        const msg = `Saldo insuficiente para adquirir "${implant.name}". Custo: ${formatEddies(cost)} | Saldo: ${formatEddies(activeCharacter.eddies)}.`;
        notify("error", "Compra Bloqueada // Eddies Insuficientes", msg);
        return { ok: false, error: msg };
      }

      const newId = generateId("imp");
      mutateActive(
        (s) => {
          const nextBalance = s.eddies - cost;
          return {
            ...s,
            eddies: nextBalance,
            eddiesTransactions:
              cost > 0
                ? [
                    {
                      id: generateId("tx"),
                      timestamp: new Date().toISOString(),
                      type: "debit" as const,
                      amount: cost,
                      resultingBalance: nextBalance,
                      reason: `Compra de implante: ${implant.name}`,
                      category: "implant_purchase" as const,
                    },
                    ...s.eddiesTransactions,
                  ].slice(0, 150)
                : s.eddiesTransactions,
            implants: [
              {
                ...implant,
                id: newId,
                installed: false,
                isActive: false,
                enabled: true,
              },
              ...s.implants,
            ],
            implantHistory: appendImplantHistory(
              s,
              newId,
              implant.name,
              "purchase",
              `Adquirido por ${formatEddies(cost)} e armazenado no inventário.`,
              cost
            ),
          };
        },
        {
          summary: `Comprou implante: ${implant.name} (-${formatEddies(cost)})`,
          debounceMs: 0,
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
        { summary: `Implante editado: ${partial.name ?? existing.name}`, debounceMs: 0 }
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
      mutateActive(
        (s) => ({
          ...s,
          implants: [cloned, ...s.implants],
        }),
        { summary: `Implante duplicado: ${target.name}`, debounceMs: 0 }
      );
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
        (s) => ({
          ...s,
          implants: s.implants.filter((i) => i.id !== id),
        }),
        {
          summary: target
            ? `Implante excluído: ${target.name}`
            : "Implante excluído",
          debounceMs: 0,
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
        (s) => {
          const nextBalance = s.eddies - installFee;
          return {
            ...s,
            eddies: nextBalance,
            eddiesTransactions:
              installFee > 0
                ? [
                    {
                      id: generateId("tx"),
                      timestamp: new Date().toISOString(),
                      type: "debit" as const,
                      amount: installFee,
                      resultingBalance: nextBalance,
                      reason: `Taxa de instalação: ${imp.name}`,
                      category: "implant_install" as const,
                    },
                    ...s.eddiesTransactions,
                  ].slice(0, 150)
                : s.eddiesTransactions,
            implants: s.implants.map((item) =>
              item.id === id
                ? { ...item, installed: true, enabled: true, isActive: false }
                : item
            ),
            implantHistory: appendImplantHistory(
              s,
              imp.id,
              imp.name,
              "install",
              `Instalado (${capCost} cap.)${installFee > 0 ? ` • Taxa: ${formatEddies(installFee)}` : ""}.`,
              installFee || undefined
            ),
          };
        },
        {
          summary: `Instalou implante: ${imp.name}${installFee > 0 ? ` (-${formatEddies(installFee)})` : ""}`,
          debounceMs: 0,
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
        (s) => {
          const nextBalance = s.eddies - removalFee;
          return {
            ...s,
            eddies: nextBalance,
            eddiesTransactions:
              removalFee > 0
                ? [
                    {
                      id: generateId("tx"),
                      timestamp: new Date().toISOString(),
                      type: "debit" as const,
                      amount: removalFee,
                      resultingBalance: nextBalance,
                      reason: `Taxa de remoção: ${imp.name}`,
                      category: "implant_removal" as const,
                    },
                    ...s.eddiesTransactions,
                  ].slice(0, 150)
                : s.eddiesTransactions,
            implants: s.implants.map((item) =>
              item.id === id
                ? { ...item, installed: false, isActive: false }
                : item
            ),
            implantHistory: appendImplantHistory(
              s,
              imp.id,
              imp.name,
              "uninstall",
              `Desinstalado e devolvido ao inventário${removalFee > 0 ? ` • Taxa: ${formatEddies(removalFee)}` : ""}.`,
              removalFee || undefined
            ),
          };
        },
        {
          summary: `Desinstalou implante: ${imp.name}`,
          debounceMs: 0,
        }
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
          implantHistory: appendImplantHistory(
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
          debounceMs: 0,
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

      mutateActive(
        (s) => {
          const prevEp = s.ep.current;
          const nextEp = Math.max(0, prevEp - cost);
          const overloadDelta = s.overload.autoIncrementOnActiveImplant
            ? Math.max(0, Number(s.overload.autoIncrementAmount) || 0)
            : 0;
          const nextResourceLogs =
            cost > 0
              ? [
                  {
                    id: generateId("rlog"),
                    timestamp: new Date().toISOString(),
                    resource: "ep" as const,
                    delta: -cost,
                    previousValue: prevEp,
                    resultingValue: nextEp,
                    reason: `Implante Ativo: ${imp.name}`,
                    sourceType: "implant" as const,
                  },
                  ...s.resourceLogs,
                ].slice(0, 120)
              : s.resourceLogs;

          return {
            ...s,
            ep: { ...s.ep, current: nextEp },
            resourceLogs: nextResourceLogs,
            overload:
              overloadDelta > 0
                ? { ...s.overload, current: s.overload.current + overloadDelta }
                : s.overload,
            implants: s.implants.map((item) =>
              item.id === id ? { ...item, isActive: true } : item
            ),
            implantHistory: appendImplantHistory(
              s,
              imp.id,
              imp.name,
              "activate",
              `Ativado${cost > 0 ? ` (-${cost} PE)` : ""}${overloadDelta > 0 ? ` • +${overloadDelta} Sobrecarga` : ""}. Bônus aplicados na ficha.`,
              undefined,
              cost || undefined
            ),
          };
        },
        {
          summary: `Ativou ${imp.name}${cost > 0 ? ` (-${cost} PE)` : ""}`,
          debounceMs: 0,
        }
      );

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
      mutateActive(
        (s) => ({
          ...s,
          implants: s.implants.map((item) =>
            item.id === id ? { ...item, isActive: false } : item
          ),
          implantHistory: appendImplantHistory(
            s,
            imp.id,
            imp.name,
            "deactivate",
            "Desativado. Modificadores temporários removidos."
          ),
        }),
        { summary: `Desativou implante: ${imp.name}`, debounceMs: 0 }
      );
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
      mutateActive(
        (s) => ({
          ...s,
          overload: { ...s.overload, ...partial },
        }),
        { summary: "Configuração de Sobrecarga atualizada", debounceMs: 250 }
      );
    },
    [mutateActive]
  );

  const adjustOverload = useCallback(
    (delta: number) => {
      const nextVal = Math.max(0, (Number(activeCharacter.overload.current) || 0) + delta);
      mutateActive(
        (s) => ({
          ...s,
          overload: {
            ...s.overload,
            current: Math.max(0, (Number(s.overload.current) || 0) + delta),
          },
        }),
        {
          summary: `Sobrecarga Cibernética: ${activeCharacter.overload.current} → ${nextVal}`,
          debounceMs: 0,
        }
      );
    },
    [activeCharacter.overload.current, mutateActive]
  );

  const addOverloadThreshold = useCallback(
    (threshold: Omit<OverloadThreshold, "id">) => {
      mutateActive(
        (s) => ({
          ...s,
          overload: {
            ...s.overload,
            thresholds: [
              ...s.overload.thresholds,
              { ...threshold, id: generateId("ovt") },
            ].sort((a, b) => a.level - b.level),
          },
        }),
        { summary: `Novo limiar de sobrecarga: ${threshold.title}`, debounceMs: 0 }
      );
    },
    [mutateActive]
  );

  const updateOverloadThreshold = useCallback(
    (id: string, partial: Partial<OverloadThreshold>) => {
      mutateActive(
        (s) => ({
          ...s,
          overload: {
            ...s.overload,
            thresholds: s.overload.thresholds
              .map((t) => (t.id === id ? { ...t, ...partial } : t))
              .sort((a, b) => a.level - b.level),
          },
        }),
        { summary: "Limiar de sobrecarga atualizado", debounceMs: 0 }
      );
    },
    [mutateActive]
  );

  const deleteOverloadThreshold = useCallback(
    (id: string) => {
      mutateActive(
        (s) => ({
          ...s,
          overload: {
            ...s.overload,
            thresholds: s.overload.thresholds.filter((t) => t.id !== id),
          },
        }),
        { summary: "Limiar de sobrecarga removido", debounceMs: 0 }
      );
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
    lastSavedAt,
    isRemotePulsing,
    gmInspecting,
    otherViewers,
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
