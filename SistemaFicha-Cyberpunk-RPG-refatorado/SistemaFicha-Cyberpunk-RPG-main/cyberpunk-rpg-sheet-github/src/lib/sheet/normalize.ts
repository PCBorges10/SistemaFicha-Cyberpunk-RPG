import { CharacterSheet } from "@/types/rpg";
import { createDefaultSkills, createSampleCharacter } from "@/lib/sheet/defaultData";
import { isBase64Image, sanitizeImageUrl } from "@/lib/validation/imageUrl";

const CURRENT_VERSION = 1;

/**
 * Normaliza qualquer ficha carregada do banco ou importada via JSON,
 * garantindo integridade estrutural e removendo qualquer resquício de Base64.
 */
export function normalizeCharacterSheet(
  raw: Partial<CharacterSheet> | null | undefined,
  avatarUrlFallback?: string | null
): CharacterSheet {
  const source = raw ?? {};
  const fallback = createSampleCharacter();
  const now = new Date().toISOString();

  const portrait =
    sanitizeImageUrl(source.identity?.portrait) ||
    sanitizeImageUrl(avatarUrlFallback);

  return {
    id: source.id || `char_${Date.now().toString(36)}`,
    createdAt: source.createdAt || now,
    updatedAt: source.updatedAt || now,
    identity: {
      name: source.identity?.name ?? "Sem Nome",
      streetName: source.identity?.streetName ?? "",
      age: source.identity?.age ?? "",
      origin: source.identity?.origin ?? "",
      occupation: source.identity?.occupation ?? "",
      faction: source.identity?.faction ?? "",
      backstory: source.identity?.backstory ?? "",
      portrait,
    },
    attributes: {
      might: {
        base: Number(source.attributes?.might?.base ?? 3),
        otherModifier: Number(source.attributes?.might?.otherModifier ?? 0),
        notes: source.attributes?.might?.notes ?? "",
      },
      reflexes: {
        base: Number(source.attributes?.reflexes?.base ?? 3),
        otherModifier: Number(source.attributes?.reflexes?.otherModifier ?? 0),
        notes: source.attributes?.reflexes?.notes ?? "",
      },
      presence: {
        base: Number(source.attributes?.presence?.base ?? 3),
        otherModifier: Number(source.attributes?.presence?.otherModifier ?? 0),
        notes: source.attributes?.presence?.notes ?? "",
      },
      intellect: {
        base: Number(source.attributes?.intellect?.base ?? 3),
        otherModifier: Number(source.attributes?.intellect?.otherModifier ?? 0),
        notes: source.attributes?.intellect?.notes ?? "",
      },
      vigor: {
        base: Number(source.attributes?.vigor?.base ?? 3),
        otherModifier: Number(source.attributes?.vigor?.otherModifier ?? 0),
        notes: source.attributes?.vigor?.notes ?? "",
      },
    },
    hp: {
      current: Number(source.hp?.current ?? 30),
      baseMax: Number(source.hp?.baseMax ?? 30),
      otherMaxModifier: Number(source.hp?.otherMaxModifier ?? 0),
    },
    ep: {
      current: Number(source.ep?.current ?? 15),
      baseMax: Number(source.ep?.baseMax ?? 15),
      otherMaxModifier: Number(source.ep?.otherMaxModifier ?? 0),
    },
    defense: {
      base: Number(source.defense?.base ?? 10),
      armorBonus: Number(source.defense?.armorBonus ?? 0),
      otherModifier: Number(source.defense?.otherModifier ?? 0),
    },
    conditions: Array.isArray(source.conditions) ? source.conditions : [],
    resourceLogs: Array.isArray(source.resourceLogs) ? source.resourceLogs : [],
    skills:
      Array.isArray(source.skills) && source.skills.length > 0
        ? source.skills
        : createDefaultSkills(),
    abilities: Array.isArray(source.abilities)
      ? source.abilities.map((ab) => ({
          ...ab,
          imageUrl: sanitizeImageUrl(ab.imageUrl) || undefined,
        }))
      : [],
    attacks: Array.isArray(source.attacks) ? source.attacks : [],
    quickhacks: Array.isArray(source.quickhacks) ? source.quickhacks : [],
    inventory: Array.isArray(source.inventory)
      ? source.inventory.map((item) => ({
          ...item,
          imageUrl: sanitizeImageUrl(item.imageUrl) || undefined,
        }))
      : [],
    carryCapacity: {
      enabled: source.carryCapacity?.enabled ?? true,
      maxWeight: Number(source.carryCapacity?.maxWeight ?? 25),
    },
    eddies: Number(source.eddies ?? 0),
    eddiesTransactions: Array.isArray(source.eddiesTransactions)
      ? source.eddiesTransactions
      : [],
    implants: Array.isArray(source.implants)
      ? source.implants.map((imp) => ({
          ...imp,
          imageUrl: sanitizeImageUrl(imp.imageUrl) || undefined,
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
    baseMaxCyberneticCapacity: Number(source.baseMaxCyberneticCapacity ?? 12),
    overload: {
      current: Number(source.overload?.current ?? 0),
      limit: Number(source.overload?.limit ?? 10),
      autoIncrementOnActiveImplant:
        source.overload?.autoIncrementOnActiveImplant ?? false,
      autoIncrementAmount: Number(source.overload?.autoIncrementAmount ?? 1),
      thresholds: Array.isArray(source.overload?.thresholds)
        ? source.overload.thresholds
        : fallback.overload.thresholds,
    },
    implantHistory: Array.isArray(source.implantHistory)
      ? source.implantHistory
      : [],
  };
}

export function exportCharacterAsJson(character: CharacterSheet): string {
  return JSON.stringify(
    {
      format: "cyberpunk-rpg-character",
      version: CURRENT_VERSION,
      exportedAt: new Date().toISOString(),
      character: normalizeCharacterSheet(character),
    },
    null,
    2
  );
}

export function downloadCharacterJson(character: CharacterSheet): void {
  const json = exportCharacterAsJson(character);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const safeName = (
    character.identity.streetName ||
    character.identity.name ||
    "operador"
  )
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, "-");
  a.download = `ficha-${safeName}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function sheetContainedBase64(raw: Partial<CharacterSheet>): boolean {
  if (isBase64Image(raw.identity?.portrait)) return true;
  if (raw.abilities?.some((a) => isBase64Image(a.imageUrl))) return true;
  if (raw.inventory?.some((i) => isBase64Image(i.imageUrl))) return true;
  if (raw.implants?.some((i) => isBase64Image(i.imageUrl))) return true;
  return false;
}

export function parseImportedJson(
  jsonText: string
):
  | { kind: "single"; character: CharacterSheet; strippedBase64: boolean }
  | { kind: "backup"; characters: CharacterSheet[]; strippedBase64: boolean }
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
        strippedBase64: sheetContainedBase64(parsed.character),
      };
    }

    if (Array.isArray(parsed.characters) && parsed.characters.length > 0) {
      const strippedBase64 = parsed.characters.some(
        (c: Partial<CharacterSheet>) => sheetContainedBase64(c)
      );
      return {
        kind: "backup",
        characters: parsed.characters.map((c: Partial<CharacterSheet>) =>
          normalizeCharacterSheet(c)
        ),
        strippedBase64,
      };
    }

    if (parsed.identity && parsed.attributes) {
      return {
        kind: "single",
        character: normalizeCharacterSheet(parsed),
        strippedBase64: sheetContainedBase64(parsed),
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
