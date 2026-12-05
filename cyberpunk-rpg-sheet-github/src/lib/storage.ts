import { AppStoragePayload, CharacterSheet } from "@/types/rpg";
import { createDefaultSkills, createSampleCharacter } from "@/lib/defaultData";

const STORAGE_KEY = "cyberpunk_rpg_sheet_v1";
const CURRENT_VERSION = 1;

/**
 * Normalizes any loaded or imported character sheet so missing fields from
 * older backups or partial JSON imports never break the app.
 */
export function normalizeCharacterSheet(raw: Partial<CharacterSheet>): CharacterSheet {
  const fallback = createSampleCharacter();
  const now = new Date().toISOString();

  return {
    id: raw.id || `char_${Date.now().toString(36)}`,
    createdAt: raw.createdAt || now,
    updatedAt: raw.updatedAt || now,
    identity: {
      name: raw.identity?.name ?? "Sem Nome",
      streetName: raw.identity?.streetName ?? "",
      age: raw.identity?.age ?? "",
      origin: raw.identity?.origin ?? "",
      occupation: raw.identity?.occupation ?? "",
      faction: raw.identity?.faction ?? "",
      backstory: raw.identity?.backstory ?? "",
      portrait: raw.identity?.portrait ?? "",
    },
    attributes: {
      might: {
        base: Number(raw.attributes?.might?.base ?? 3),
        otherModifier: Number(raw.attributes?.might?.otherModifier ?? 0),
        notes: raw.attributes?.might?.notes ?? "",
      },
      reflexes: {
        base: Number(raw.attributes?.reflexes?.base ?? 3),
        otherModifier: Number(raw.attributes?.reflexes?.otherModifier ?? 0),
        notes: raw.attributes?.reflexes?.notes ?? "",
      },
      presence: {
        base: Number(raw.attributes?.presence?.base ?? 3),
        otherModifier: Number(raw.attributes?.presence?.otherModifier ?? 0),
        notes: raw.attributes?.presence?.notes ?? "",
      },
      intellect: {
        base: Number(raw.attributes?.intellect?.base ?? 3),
        otherModifier: Number(raw.attributes?.intellect?.otherModifier ?? 0),
        notes: raw.attributes?.intellect?.notes ?? "",
      },
      vigor: {
        base: Number(raw.attributes?.vigor?.base ?? 3),
        otherModifier: Number(raw.attributes?.vigor?.otherModifier ?? 0),
        notes: raw.attributes?.vigor?.notes ?? "",
      },
    },
    hp: {
      current: Number(raw.hp?.current ?? 30),
      baseMax: Number(raw.hp?.baseMax ?? 30),
      otherMaxModifier: Number(raw.hp?.otherMaxModifier ?? 0),
    },
    ep: {
      current: Number(raw.ep?.current ?? 15),
      baseMax: Number(raw.ep?.baseMax ?? 15),
      otherMaxModifier: Number(raw.ep?.otherMaxModifier ?? 0),
    },
    defense: {
      base: Number(raw.defense?.base ?? 10),
      armorBonus: Number(raw.defense?.armorBonus ?? 0),
      otherModifier: Number(raw.defense?.otherModifier ?? 0),
    },
    conditions: Array.isArray(raw.conditions) ? raw.conditions : [],
    resourceLogs: Array.isArray(raw.resourceLogs) ? raw.resourceLogs : [],
    skills:
      Array.isArray(raw.skills) && raw.skills.length > 0
        ? raw.skills
        : createDefaultSkills(),
    abilities: Array.isArray(raw.abilities) ? raw.abilities : [],
    attacks: Array.isArray(raw.attacks) ? raw.attacks : [],
    quickhacks: Array.isArray(raw.quickhacks) ? raw.quickhacks : [],
    inventory: Array.isArray(raw.inventory) ? raw.inventory : [],
    carryCapacity: {
      enabled: raw.carryCapacity?.enabled ?? true,
      maxWeight: Number(raw.carryCapacity?.maxWeight ?? 25),
    },
    eddies: Number(raw.eddies ?? 0),
    eddiesTransactions: Array.isArray(raw.eddiesTransactions)
      ? raw.eddiesTransactions
      : [],
    implants: Array.isArray(raw.implants)
      ? raw.implants.map((imp) => ({
          ...imp,
          bonuses: Array.isArray(imp.bonuses) ? imp.bonuses : [],
          penalties: Array.isArray(imp.penalties) ? imp.penalties : [],
          weight: Number(imp.weight ?? 0.5),
          purchaseCost: Number(imp.purchaseCost ?? 0),
          installCost: Number(imp.installCost ?? 0),
          removalCost: Number(imp.removalCost ?? 0),
          capacityCost: Number(imp.capacityCost ?? 0),
          epCost: Number(imp.epCost ?? 0),
          enabled: imp.enabled ?? true,
          isActive: imp.isActive ?? false,
          installed: imp.installed ?? false,
        }))
      : [],
    baseMaxCyberneticCapacity: Number(raw.baseMaxCyberneticCapacity ?? 12),
    overload: {
      current: Number(raw.overload?.current ?? 0),
      limit: Number(raw.overload?.limit ?? 10),
      autoIncrementOnActiveImplant:
        raw.overload?.autoIncrementOnActiveImplant ?? false,
      autoIncrementAmount: Number(raw.overload?.autoIncrementAmount ?? 1),
      thresholds: Array.isArray(raw.overload?.thresholds)
        ? raw.overload.thresholds
        : fallback.overload.thresholds,
    },
    implantHistory: Array.isArray(raw.implantHistory) ? raw.implantHistory : [],
  };
}

export function loadAppState(): AppStoragePayload {
  if (typeof window === "undefined") {
    const sample = createSampleCharacter();
    return {
      version: CURRENT_VERSION,
      activeCharacterId: sample.id,
      characters: [sample],
    };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const sample = createSampleCharacter();
      const initial: AppStoragePayload = {
        version: CURRENT_VERSION,
        activeCharacterId: sample.id,
        characters: [sample],
      };
      saveAppState(initial);
      return initial;
    }

    const parsed = JSON.parse(raw) as Partial<AppStoragePayload>;
    if (!Array.isArray(parsed.characters) || parsed.characters.length === 0) {
      const sample = createSampleCharacter();
      return {
        version: CURRENT_VERSION,
        activeCharacterId: sample.id,
        characters: [sample],
      };
    }

    const characters = parsed.characters.map((c) => normalizeCharacterSheet(c));
    const activeExists = characters.some(
      (c) => c.id === parsed.activeCharacterId
    );
    return {
      version: CURRENT_VERSION,
      activeCharacterId: activeExists
        ? (parsed.activeCharacterId as string)
        : characters[0].id,
      characters,
    };
  } catch {
    const sample = createSampleCharacter();
    return {
      version: CURRENT_VERSION,
      activeCharacterId: sample.id,
      characters: [sample],
    };
  }
}

export function saveAppState(payload: AppStoragePayload): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...payload,
        version: CURRENT_VERSION,
      })
    );
    return true;
  } catch (err) {
    console.error("Failed to save character sheets to localStorage:", err);
    return false;
  }
}

export function exportCharacterAsJson(character: CharacterSheet): string {
  return JSON.stringify(
    {
      format: "cyberpunk-rpg-character",
      version: CURRENT_VERSION,
      exportedAt: new Date().toISOString(),
      character,
    },
    null,
    2
  );
}

export function exportAllCharactersAsJson(payload: AppStoragePayload): string {
  return JSON.stringify(
    {
      ...payload,
      format: "cyberpunk-rpg-backup",
      version: CURRENT_VERSION,
      exportedAt: new Date().toISOString(),
    },
    null,
    2
  );
}

export function parseImportedJson(
  jsonText: string
):
  | { kind: "single"; character: CharacterSheet }
  | { kind: "backup"; characters: CharacterSheet[]; activeCharacterId?: string }
  | { kind: "error"; message: string } {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== "object") {
      return { kind: "error", message: "Arquivo JSON inválido." };
    }

    if (parsed.character && typeof parsed.character === "object") {
      return {
        kind: "single",
        character: normalizeCharacterSheet(parsed.character),
      };
    }

    if (Array.isArray(parsed.characters) && parsed.characters.length > 0) {
      return {
        kind: "backup",
        characters: parsed.characters.map((c: Partial<CharacterSheet>) =>
          normalizeCharacterSheet(c)
        ),
        activeCharacterId: parsed.activeCharacterId,
      };
    }

    if (parsed.identity && parsed.attributes) {
      return {
        kind: "single",
        character: normalizeCharacterSheet(parsed),
      };
    }

    return {
      kind: "error",
      message: "Estrutura JSON não reconhecida como ficha ou backup válido.",
    };
  } catch {
    return {
      kind: "error",
      message: "Não foi possível ler o arquivo JSON. Verifique a formatação.",
    };
  }
}
