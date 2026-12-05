import {
  AttributeKey,
  CharacterSheet,
  Cyberimplant,
  DerivedAttribute,
  DerivedSkill,
  DerivedStats,
  ImplantModifier,
  ModifierBreakdownItem,
  OverloadSeverity,
} from "@/types/rpg";

export const ATTRIBUTE_KEYS: AttributeKey[] = [
  "might",
  "reflexes",
  "presence",
  "intellect",
  "vigor",
];

/**
 * Determines whether a cyberimplant's modifiers are currently applying to the character.
 * - Must be installed.
 * - If passive: applies when `enabled` is true.
 * - If active: applies only when `isActive` is true.
 */
export function isImplantApplyingEffects(implant: Cyberimplant): boolean {
  if (!implant.installed) return false;
  if (implant.activationMode === "passive") {
    return implant.enabled;
  }
  return implant.isActive;
}

/**
 * Normalizes modifier value sign based on whether it belongs to bonuses or penalties.
 * Bonuses keep their numeric sign (usually positive); penalties are stored as negative
 * or explicitly coerced to negative if entered as a positive magnitude in the penalty list.
 */
export function getEffectiveModifierValue(
  mod: ImplantModifier,
  isPenaltyList: boolean
): number {
  if (!Number.isFinite(mod.value)) return 0;
  if (isPenaltyList) {
    return mod.value > 0 ? -mod.value : mod.value;
  }
  return mod.value;
}

/**
 * Pure, deterministic derived-state engine.
 * Computes all effective stats from immutable source data without ever mutating base stats.
 */
export function computeDerivedStats(sheet: CharacterSheet): DerivedStats {
  const activeBonuses: ModifierBreakdownItem[] = [];
  const activePenalties: ModifierBreakdownItem[] = [];
  const activeSideEffects: Array<{
    implantId: string;
    implantName: string;
    text: string;
  }> = [];

  const attrModMap: Record<AttributeKey, ModifierBreakdownItem[]> = {
    might: [],
    reflexes: [],
    presence: [],
    intellect: [],
    vigor: [],
  };

  const skillModMap: Record<string, ModifierBreakdownItem[]> = {};
  const maxHpBreakdown: ModifierBreakdownItem[] = [];
  const maxEpBreakdown: ModifierBreakdownItem[] = [];
  const defenseBreakdown: ModifierBreakdownItem[] = [];
  const capacityBreakdown: ModifierBreakdownItem[] = [];

  let usedCapacity = 0;
  let installedCount = 0;
  let storedCount = 0;
  let activeImplantCount = 0;
  let storedImplantsWeight = 0;

  for (const implant of sheet.implants) {
    if (implant.installed) {
      installedCount += 1;
      usedCapacity += Math.max(0, Number(implant.capacityCost) || 0);
    } else {
      storedCount += 1;
      storedImplantsWeight += Math.max(0, Number(implant.weight) || 0);
    }

    if (!isImplantApplyingEffects(implant)) {
      continue;
    }

    if (implant.activationMode === "active" && implant.isActive) {
      activeImplantCount += 1;
    }

    if (implant.sideEffectsText.trim().length > 0) {
      activeSideEffects.push({
        implantId: implant.id,
        implantName: implant.name,
        text: implant.sideEffectsText.trim(),
      });
    }

    const collectModifiers = (
      modifiers: ImplantModifier[],
      isPenaltyList: boolean
    ) => {
      for (const mod of modifiers) {
        const val = getEffectiveModifierValue(mod, isPenaltyList);
        const item: ModifierBreakdownItem = {
          sourceId: implant.id,
          sourceName: implant.name,
          value: val,
          isPenalty: isPenaltyList || val < 0,
          label: mod.label,
        };

        if (item.isPenalty) {
          activePenalties.push({
            ...item,
            label: formatModifierSummary(mod, val, sheet),
          });
        } else {
          activeBonuses.push({
            ...item,
            label: formatModifierSummary(mod, val, sheet),
          });
        }

        switch (mod.targetType) {
          case "attribute": {
            const key = mod.targetKey as AttributeKey | undefined;
            if (key && key in attrModMap) {
              attrModMap[key].push(item);
            }
            break;
          }
          case "skill": {
            if (mod.targetKey) {
              if (!skillModMap[mod.targetKey]) {
                skillModMap[mod.targetKey] = [];
              }
              skillModMap[mod.targetKey].push(item);
            }
            break;
          }
          case "max_hp":
            maxHpBreakdown.push(item);
            break;
          case "max_ep":
            maxEpBreakdown.push(item);
            break;
          case "defense":
            defenseBreakdown.push(item);
            break;
          case "max_capacity":
            capacityBreakdown.push(item);
            break;
          case "custom":
            break;
        }
      }
    };

    collectModifiers(implant.bonuses, false);
    collectModifiers(implant.penalties, true);
  }

  // 1. Attributes
  const derivedAttributes = {} as Record<AttributeKey, DerivedAttribute>;
  for (const key of ATTRIBUTE_KEYS) {
    const source = sheet.attributes[key] ?? { base: 0, otherModifier: 0 };
    const breakdown = attrModMap[key];
    const implantBonus = breakdown.reduce((sum, m) => sum + m.value, 0);
    const base = Number(source.base) || 0;
    const otherModifiers = Number(source.otherModifier) || 0;

    derivedAttributes[key] = {
      key,
      base,
      implantBonus,
      otherModifiers,
      final: base + implantBonus + otherModifiers,
      implantBreakdown: breakdown,
    };
  }

  // 2. Skills
  const derivedSkills: Record<string, DerivedSkill> = {};
  for (const skill of sheet.skills) {
    const breakdown = skillModMap[skill.id] ?? [];
    const implantBonus = breakdown.reduce((sum, m) => sum + m.value, 0);
    const linkedAttributeFinal =
      derivedAttributes[skill.linkedAttribute]?.final ?? 0;
    const baseRank = Number(skill.baseRank) || 0;
    const otherModifier = Number(skill.otherModifier) || 0;

    derivedSkills[skill.id] = {
      skill,
      linkedAttributeFinal,
      implantBonus,
      otherModifier,
      total: baseRank + linkedAttributeFinal + implantBonus + otherModifier,
      implantBreakdown: breakdown,
    };
  }

  // 3. Resources & Defense
  const hpImplantBonus = maxHpBreakdown.reduce((sum, m) => sum + m.value, 0);
  const hpBase = Number(sheet.hp.baseMax) || 0;
  const hpOther = Number(sheet.hp.otherMaxModifier) || 0;
  const maxHpFinal = Math.max(1, hpBase + hpImplantBonus + hpOther);

  const epImplantBonus = maxEpBreakdown.reduce((sum, m) => sum + m.value, 0);
  const epBase = Number(sheet.ep.baseMax) || 0;
  const epOther = Number(sheet.ep.otherMaxModifier) || 0;
  const maxEpFinal = Math.max(0, epBase + epImplantBonus + epOther);

  const defImplantBonus = defenseBreakdown.reduce((sum, m) => sum + m.value, 0);
  const defBase = Number(sheet.defense.base) || 0;
  const defArmor = Number(sheet.defense.armorBonus) || 0;
  const defOther = Number(sheet.defense.otherModifier) || 0;
  const defenseFinal = defBase + defArmor + defImplantBonus + defOther;

  // 4. Cybernetic Capacity
  const capacityBonus = capacityBreakdown.reduce((sum, m) => sum + m.value, 0);
  const baseMaxCapacity = Math.max(0, Number(sheet.baseMaxCyberneticCapacity) || 0);
  const effectiveMaxCapacity = Math.max(0, baseMaxCapacity + capacityBonus);
  const availableCapacity = effectiveMaxCapacity - usedCapacity;
  const occupancyPercent =
    effectiveMaxCapacity > 0
      ? Math.min(100, Math.round((usedCapacity / effectiveMaxCapacity) * 100))
      : usedCapacity > 0
      ? 100
      : 0;

  // 5. Cybernetic Overload
  const overloadCurrent = Math.max(0, Number(sheet.overload.current) || 0);
  const overloadLimit = Math.max(1, Number(sheet.overload.limit) || 1);
  const overloadPercent = Math.min(
    100,
    Math.round((overloadCurrent / overloadLimit) * 100)
  );
  const triggeredThresholds = [...sheet.overload.thresholds]
    .filter((t) => overloadCurrent >= t.level)
    .sort((a, b) => a.level - b.level);

  let highestSeverity: OverloadSeverity | "normal" = "normal";
  for (const t of triggeredThresholds) {
    if (t.severity === "critical") {
      highestSeverity = "critical";
    } else if (t.severity === "danger" && highestSeverity !== "critical") {
      highestSeverity = "danger";
    } else if (t.severity === "warning" && highestSeverity === "normal") {
      highestSeverity = "warning";
    }
  }
  if (overloadCurrent >= overloadLimit) {
    highestSeverity = "critical";
  }

  // 6. Carry Weight
  const inventoryWeight = sheet.inventory.reduce(
    (sum, item) =>
      sum + Math.max(0, Number(item.weight) || 0) * Math.max(0, Number(item.quantity) || 0),
    0
  );
  const totalWeight = Number((inventoryWeight + storedImplantsWeight).toFixed(2));
  const maxWeight = Math.max(0, Number(sheet.carryCapacity.maxWeight) || 0);

  return {
    attributes: derivedAttributes,
    skills: derivedSkills,
    maxHp: {
      base: hpBase,
      implantBonus: hpImplantBonus,
      otherModifier: hpOther,
      final: maxHpFinal,
      breakdown: maxHpBreakdown,
    },
    maxEp: {
      base: epBase,
      implantBonus: epImplantBonus,
      otherModifier: epOther,
      final: maxEpFinal,
      breakdown: maxEpBreakdown,
    },
    defense: {
      base: defBase,
      armorBonus: defArmor,
      implantBonus: defImplantBonus,
      otherModifier: defOther,
      final: defenseFinal,
      breakdown: defenseBreakdown,
    },
    cybernetics: {
      baseMaxCapacity,
      capacityBonus,
      effectiveMaxCapacity,
      usedCapacity,
      availableCapacity,
      occupancyPercent,
      installedCount,
      storedCount,
      activeImplantCount,
      activeBonuses,
      activePenalties,
      activeSideEffects,
    },
    overload: {
      current: overloadCurrent,
      limit: overloadLimit,
      percent: overloadPercent,
      triggeredThresholds,
      highestSeverity,
    },
    carryWeight: {
      inventoryWeight: Number(inventoryWeight.toFixed(2)),
      storedImplantsWeight: Number(storedImplantsWeight.toFixed(2)),
      totalWeight,
      maxWeight,
      enabled: sheet.carryCapacity.enabled,
      overloaded: sheet.carryCapacity.enabled && maxWeight > 0 && totalWeight > maxWeight,
    },
  };
}

export const ATTRIBUTE_LABELS_PT: Record<AttributeKey, string> = {
  might: "Potência",
  reflexes: "Reflexos",
  presence: "Presença",
  intellect: "Intelecto",
  vigor: "Vigor",
};

function formatModifierSummary(
  mod: ImplantModifier,
  val: number,
  sheet: CharacterSheet
): string {
  const sign = val >= 0 ? `+${val}` : `${val}`;
  switch (mod.targetType) {
    case "attribute": {
      const key = mod.targetKey as AttributeKey;
      return `${sign} ${ATTRIBUTE_LABELS_PT[key] ?? mod.targetKey ?? "Atributo"}`;
    }
    case "skill": {
      const skill = sheet.skills.find((s) => s.id === mod.targetKey);
      return `${sign} ${skill?.name ?? "Perícia"}`;
    }
    case "max_hp":
      return `${sign} PV Máx`;
    case "max_ep":
      return `${sign} PE Máx`;
    case "defense":
      return `${sign} Defesa`;
    case "max_capacity":
      return `${sign} Cap. Cibernética`;
    case "custom":
      return mod.label ? `${mod.value !== 0 ? `${sign} ` : ""}${mod.label}` : `${sign} Especial`;
  }
}

export function formatSignedNumber(n: number): string {
  if (n > 0) return `+${n}`;
  return `${n}`;
}
