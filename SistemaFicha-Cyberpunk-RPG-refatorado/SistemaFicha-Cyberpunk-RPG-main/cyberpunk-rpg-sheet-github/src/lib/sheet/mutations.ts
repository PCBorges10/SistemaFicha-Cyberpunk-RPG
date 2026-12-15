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
  EddiesTransactionCategory,
  ImplantHistoryAction,
  InventoryItem,
  OverloadConfig,
  OverloadThreshold,
  Quickhack,
  ResourceLogSourceType,
  ResourcePool,
  Skill,
} from "@/types/rpg";
import { computeDerivedStats } from "@/lib/sheet/calculations";
import { generateId } from "@/lib/sheet/defaultData";
import { formatEddies } from "@/lib/icons";
import { sanitizeImageUrl } from "@/lib/validation/imageUrl";

const MAX_RESOURCE_LOGS = 120;
const MAX_EDDIE_TRANSACTIONS = 150;
const MAX_IMPLANT_HISTORY = 150;

export function appendImplantHistory(
  sheet: CharacterSheet,
  implantId: string,
  implantName: string,
  action: ImplantHistoryAction,
  details: string,
  eddiesCost?: number,
  epCost?: number
) {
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
  ].slice(0, MAX_IMPLANT_HISTORY);
}

export function applyIdentityPatch(
  sheet: CharacterSheet,
  partial: Partial<CharacterIdentity>
): CharacterSheet {
  const nextIdentity = { ...sheet.identity, ...partial };
  if (partial.portrait !== undefined) {
    nextIdentity.portrait = sanitizeImageUrl(partial.portrait);
  }
  return { ...sheet, identity: nextIdentity };
}

export function applyAttributePatch(
  sheet: CharacterSheet,
  key: AttributeKey,
  partial: Partial<AttributeSource>
): CharacterSheet {
  return {
    ...sheet,
    attributes: {
      ...sheet.attributes,
      [key]: { ...sheet.attributes[key], ...partial },
    },
  };
}

export function applyHpAdjustment(
  sheet: CharacterSheet,
  delta: number,
  reason: string,
  sourceType: ResourceLogSourceType = delta < 0 ? "damage" : "heal"
): CharacterSheet {
  const stats = computeDerivedStats(sheet);
  const curPrev = sheet.hp.current;
  const curNext =
    delta > 0
      ? Math.min(stats.maxHp.final, curPrev + delta)
      : Math.max(0, curPrev + delta);
  const actualDelta = curNext - curPrev;

  return {
    ...sheet,
    hp: { ...sheet.hp, current: curNext },
    resourceLogs: [
      {
        id: generateId("rlog"),
        timestamp: new Date().toISOString(),
        resource: "hp" as const,
        delta: actualDelta !== 0 ? actualDelta : delta,
        previousValue: curPrev,
        resultingValue: curNext,
        reason:
          reason.trim() || (delta < 0 ? "Dano recebido" : "Cura aplicada"),
        sourceType,
      },
      ...sheet.resourceLogs,
    ].slice(0, MAX_RESOURCE_LOGS),
  };
}

export function applyEpAdjustment(
  sheet: CharacterSheet,
  delta: number,
  reason: string,
  sourceType: ResourceLogSourceType = "manual"
): CharacterSheet {
  const stats = computeDerivedStats(sheet);
  const curPrev = sheet.ep.current;
  const curNext =
    delta > 0
      ? Math.min(stats.maxEp.final, curPrev + delta)
      : Math.max(0, curPrev + delta);
  const actualDelta = curNext - curPrev;

  return {
    ...sheet,
    ep: { ...sheet.ep, current: curNext },
    resourceLogs: [
      {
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
      },
      ...sheet.resourceLogs,
    ].slice(0, MAX_RESOURCE_LOGS),
  };
}

export function applyHpConfigPatch(
  sheet: CharacterSheet,
  partial: Partial<ResourcePool>
): CharacterSheet {
  return { ...sheet, hp: { ...sheet.hp, ...partial } };
}

export function applyEpConfigPatch(
  sheet: CharacterSheet,
  partial: Partial<ResourcePool>
): CharacterSheet {
  return { ...sheet, ep: { ...sheet.ep, ...partial } };
}

export function applyDefensePatch(
  sheet: CharacterSheet,
  partial: Partial<DefenseConfig>
): CharacterSheet {
  return { ...sheet, defense: { ...sheet.defense, ...partial } };
}

export function applyAddCondition(
  sheet: CharacterSheet,
  condition: Omit<Condition, "id">
): CharacterSheet {
  return {
    ...sheet,
    conditions: [{ ...condition, id: generateId("cond") }, ...sheet.conditions],
  };
}

export function applyUpdateCondition(
  sheet: CharacterSheet,
  id: string,
  partial: Partial<Condition>
): CharacterSheet {
  return {
    ...sheet,
    conditions: sheet.conditions.map((c) =>
      c.id === id ? { ...c, ...partial } : c
    ),
  };
}

export function applyToggleCondition(
  sheet: CharacterSheet,
  id: string
): CharacterSheet {
  return {
    ...sheet,
    conditions: sheet.conditions.map((c) =>
      c.id === id ? { ...c, active: !c.active } : c
    ),
  };
}

export function applyDeleteCondition(
  sheet: CharacterSheet,
  id: string
): CharacterSheet {
  return {
    ...sheet,
    conditions: sheet.conditions.filter((c) => c.id !== id),
  };
}

export function applyUpdateSkill(
  sheet: CharacterSheet,
  id: string,
  partial: Partial<Skill>
): CharacterSheet {
  return {
    ...sheet,
    skills: sheet.skills.map((item) =>
      item.id === id ? { ...item, ...partial } : item
    ),
  };
}

export function applyAddSkill(
  sheet: CharacterSheet,
  skill: Omit<Skill, "id">
): CharacterSheet {
  return {
    ...sheet,
    skills: [
      ...sheet.skills,
      { ...skill, id: generateId("sk"), isCustom: true },
    ],
  };
}

export function applyDeleteSkill(
  sheet: CharacterSheet,
  id: string
): CharacterSheet {
  return {
    ...sheet,
    skills: sheet.skills.filter((sk) => sk.id !== id),
  };
}

export function applyAddAbility(
  sheet: CharacterSheet,
  ability: Omit<Ability, "id">
): CharacterSheet {
  return {
    ...sheet,
    abilities: [
      {
        ...ability,
        id: generateId("ab"),
        imageUrl: sanitizeImageUrl(ability.imageUrl) || undefined,
      },
      ...sheet.abilities,
    ],
  };
}

export function applyUpdateAbility(
  sheet: CharacterSheet,
  id: string,
  partial: Partial<Ability>
): CharacterSheet {
  const sanitized =
    partial.imageUrl !== undefined
      ? { ...partial, imageUrl: sanitizeImageUrl(partial.imageUrl) || undefined }
      : partial;
  return {
    ...sheet,
    abilities: sheet.abilities.map((ab) =>
      ab.id === id ? { ...ab, ...sanitized } : ab
    ),
  };
}

export function applyAddAttack(
  sheet: CharacterSheet,
  attack: Omit<Attack, "id">
): CharacterSheet {
  return {
    ...sheet,
    attacks: [{ ...attack, id: generateId("atk") }, ...sheet.attacks],
  };
}

export function applyUpdateAttack(
  sheet: CharacterSheet,
  id: string,
  partial: Partial<Attack>
): CharacterSheet {
  return {
    ...sheet,
    attacks: sheet.attacks.map((a) => (a.id === id ? { ...a, ...partial } : a)),
  };
}

export function applyAddQuickhack(
  sheet: CharacterSheet,
  quickhack: Omit<Quickhack, "id">
): CharacterSheet {
  return {
    ...sheet,
    quickhacks: [{ ...quickhack, id: generateId("qh") }, ...sheet.quickhacks],
  };
}

export function applyUpdateQuickhack(
  sheet: CharacterSheet,
  id: string,
  partial: Partial<Quickhack>
): CharacterSheet {
  return {
    ...sheet,
    quickhacks: sheet.quickhacks.map((q) =>
      q.id === id ? { ...q, ...partial } : q
    ),
  };
}

export function applyAddInventoryItem(
  sheet: CharacterSheet,
  item: Omit<InventoryItem, "id">
): CharacterSheet {
  return {
    ...sheet,
    inventory: [
      {
        ...item,
        id: generateId("inv"),
        imageUrl: sanitizeImageUrl(item.imageUrl) || undefined,
      },
      ...sheet.inventory,
    ],
  };
}

export function applyUpdateInventoryItem(
  sheet: CharacterSheet,
  id: string,
  partial: Partial<InventoryItem>
): CharacterSheet {
  const sanitized =
    partial.imageUrl !== undefined
      ? { ...partial, imageUrl: sanitizeImageUrl(partial.imageUrl) || undefined }
      : partial;
  return {
    ...sheet,
    inventory: sheet.inventory.map((it) =>
      it.id === id ? { ...it, ...sanitized } : it
    ),
  };
}

export function applyCarryCapacityPatch(
  sheet: CharacterSheet,
  partial: Partial<CarryCapacityConfig>
): CharacterSheet {
  return {
    ...sheet,
    carryCapacity: { ...sheet.carryCapacity, ...partial },
  };
}

export function applyEddiesTransaction(
  sheet: CharacterSheet,
  type: "credit" | "debit",
  amount: number,
  reason: string,
  category: EddiesTransactionCategory = "manual"
): CharacterSheet {
  const val = Math.abs(Number(amount) || 0);
  const nextBalance =
    type === "credit" ? sheet.eddies + val : Math.max(0, sheet.eddies - val);

  return {
    ...sheet,
    eddies: nextBalance,
    eddiesTransactions: [
      {
        id: generateId("tx"),
        timestamp: new Date().toISOString(),
        type,
        amount: val,
        resultingBalance: nextBalance,
        reason:
          reason.trim() ||
          (type === "credit" ? "Crédito de Eddies" : "Débito de Eddies"),
        category,
      },
      ...sheet.eddiesTransactions,
    ].slice(0, MAX_EDDIE_TRANSACTIONS),
  };
}

export function applyAddImplant(
  sheet: CharacterSheet,
  implant: Omit<Cyberimplant, "id">,
  capacityCost: number
): CharacterSheet {
  const newId = generateId("imp");
  return {
    ...sheet,
    implants: [
      {
        ...implant,
        id: newId,
        imageUrl: sanitizeImageUrl(implant.imageUrl) || undefined,
        capacityCost,
        isActive: false,
        enabled: implant.enabled ?? true,
      },
      ...sheet.implants,
    ],
    implantHistory: implant.installed
      ? appendImplantHistory(
          sheet,
          newId,
          implant.name,
          "install",
          `Implante customizado criado e instalado (${capacityCost} cap.).`
        )
      : sheet.implantHistory,
  };
}

export function applyBuyImplant(
  sheet: CharacterSheet,
  implant: Omit<Cyberimplant, "id">,
  cost: number
): CharacterSheet {
  const newId = generateId("imp");
  const nextBalance = sheet.eddies - cost;
  return {
    ...sheet,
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
            ...sheet.eddiesTransactions,
          ].slice(0, MAX_EDDIE_TRANSACTIONS)
        : sheet.eddiesTransactions,
    implants: [
      {
        ...implant,
        id: newId,
        imageUrl: sanitizeImageUrl(implant.imageUrl) || undefined,
        installed: false,
        isActive: false,
        enabled: true,
      },
      ...sheet.implants,
    ],
    implantHistory: appendImplantHistory(
      sheet,
      newId,
      implant.name,
      "purchase",
      `Adquirido por ${formatEddies(cost)} e armazenado no inventário.`,
      cost
    ),
  };
}

export function applyInstallImplant(
  sheet: CharacterSheet,
  imp: Cyberimplant,
  capCost: number,
  installFee: number
): CharacterSheet {
  const nextBalance = sheet.eddies - installFee;
  return {
    ...sheet,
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
            ...sheet.eddiesTransactions,
          ].slice(0, MAX_EDDIE_TRANSACTIONS)
        : sheet.eddiesTransactions,
    implants: sheet.implants.map((item) =>
      item.id === imp.id
        ? { ...item, installed: true, enabled: true, isActive: false }
        : item
    ),
    implantHistory: appendImplantHistory(
      sheet,
      imp.id,
      imp.name,
      "install",
      `Instalado (${capCost} cap.)${installFee > 0 ? ` • Taxa: ${formatEddies(installFee)}` : ""}.`,
      installFee || undefined
    ),
  };
}

export function applyUninstallImplant(
  sheet: CharacterSheet,
  imp: Cyberimplant,
  removalFee: number
): CharacterSheet {
  const nextBalance = sheet.eddies - removalFee;
  return {
    ...sheet,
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
            ...sheet.eddiesTransactions,
          ].slice(0, MAX_EDDIE_TRANSACTIONS)
        : sheet.eddiesTransactions,
    implants: sheet.implants.map((item) =>
      item.id === imp.id ? { ...item, installed: false, isActive: false } : item
    ),
    implantHistory: appendImplantHistory(
      sheet,
      imp.id,
      imp.name,
      "uninstall",
      `Desinstalado e devolvido ao inventário${removalFee > 0 ? ` • Taxa: ${formatEddies(removalFee)}` : ""}.`,
      removalFee || undefined
    ),
  };
}

export function applyActivateImplant(
  sheet: CharacterSheet,
  imp: Cyberimplant,
  cost: number
): CharacterSheet {
  const prevEp = sheet.ep.current;
  const nextEp = Math.max(0, prevEp - cost);
  const overloadDelta = sheet.overload.autoIncrementOnActiveImplant
    ? Math.max(0, Number(sheet.overload.autoIncrementAmount) || 0)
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
          ...sheet.resourceLogs,
        ].slice(0, MAX_RESOURCE_LOGS)
      : sheet.resourceLogs;

  return {
    ...sheet,
    ep: { ...sheet.ep, current: nextEp },
    resourceLogs: nextResourceLogs,
    overload:
      overloadDelta > 0
        ? { ...sheet.overload, current: sheet.overload.current + overloadDelta }
        : sheet.overload,
    implants: sheet.implants.map((item) =>
      item.id === imp.id ? { ...item, isActive: true } : item
    ),
    implantHistory: appendImplantHistory(
      sheet,
      imp.id,
      imp.name,
      "activate",
      `Ativado${cost > 0 ? ` (-${cost} PE)` : ""}${overloadDelta > 0 ? ` • +${overloadDelta} Sobrecarga` : ""}. Bônus aplicados na ficha.`,
      undefined,
      cost || undefined
    ),
  };
}

export function applyDeactivateImplant(
  sheet: CharacterSheet,
  imp: Cyberimplant
): CharacterSheet {
  return {
    ...sheet,
    implants: sheet.implants.map((item) =>
      item.id === imp.id ? { ...item, isActive: false } : item
    ),
    implantHistory: appendImplantHistory(
      sheet,
      imp.id,
      imp.name,
      "deactivate",
      "Desativado. Modificadores temporários removidos."
    ),
  };
}

export function applyOverloadPatch(
  sheet: CharacterSheet,
  partial: Partial<OverloadConfig>
): CharacterSheet {
  return {
    ...sheet,
    overload: { ...sheet.overload, ...partial },
  };
}

export function applyOverloadDelta(
  sheet: CharacterSheet,
  delta: number
): CharacterSheet {
  return {
    ...sheet,
    overload: {
      ...sheet.overload,
      current: Math.max(0, (Number(sheet.overload.current) || 0) + delta),
    },
  };
}

export function applyAddOverloadThreshold(
  sheet: CharacterSheet,
  threshold: Omit<OverloadThreshold, "id">
): CharacterSheet {
  return {
    ...sheet,
    overload: {
      ...sheet.overload,
      thresholds: [
        ...sheet.overload.thresholds,
        { ...threshold, id: generateId("ovt") },
      ].sort((a, b) => a.level - b.level),
    },
  };
}

export function applyUpdateOverloadThreshold(
  sheet: CharacterSheet,
  id: string,
  partial: Partial<OverloadThreshold>
): CharacterSheet {
  return {
    ...sheet,
    overload: {
      ...sheet.overload,
      thresholds: sheet.overload.thresholds
        .map((t) => (t.id === id ? { ...t, ...partial } : t))
        .sort((a, b) => a.level - b.level),
    },
  };
}

export function applyDeleteOverloadThreshold(
  sheet: CharacterSheet,
  id: string
): CharacterSheet {
  return {
    ...sheet,
    overload: {
      ...sheet.overload,
      thresholds: sheet.overload.thresholds.filter((t) => t.id !== id),
    },
  };
}
