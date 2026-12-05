export type TabId =
  | "overview"
  | "identity"
  | "attributes"
  | "status"
  | "skills"
  | "abilities"
  | "attacks"
  | "quickhacks"
  | "inventory"
  | "cyberimplants";

export type AttributeKey =
  | "might"
  | "reflexes"
  | "presence"
  | "intellect"
  | "vigor";

export interface AttributeSource {
  base: number;
  otherModifier: number;
  notes?: string;
}

export interface CharacterIdentity {
  name: string;
  streetName: string;
  age: string;
  origin: string;
  occupation: string;
  faction: string;
  backstory: string;
  portrait: string; // base64 data URI or URL
}

export interface ResourcePool {
  current: number;
  baseMax: number;
  otherMaxModifier: number;
}

export interface DefenseConfig {
  base: number;
  armorBonus: number;
  otherModifier: number;
}

export type ConditionSeverity = "info" | "warning" | "critical";

export interface Condition {
  id: string;
  name: string;
  description: string;
  severity: ConditionSeverity;
  active: boolean;
  duration?: string;
  source?: string;
}

export type ResourceLogSourceType =
  | "manual"
  | "damage"
  | "heal"
  | "ability"
  | "quickhack"
  | "implant"
  | "attack";

export interface ResourceLogEntry {
  id: string;
  timestamp: string;
  resource: "hp" | "ep";
  delta: number;
  previousValue: number;
  resultingValue: number;
  reason: string;
  sourceType: ResourceLogSourceType;
}

export type SkillCategory =
  | "combat"
  | "technology"
  | "physical"
  | "social"
  | "knowledge";

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  linkedAttribute: AttributeKey;
  baseRank: number;
  otherModifier: number;
  isCustom?: boolean;
  notes?: string;
}

export interface Ability {
  id: string;
  name: string;
  icon: string;
  imageUrl?: string;
  description: string;
  epCost: number;
  damage: string;
  abilityType: string;
  range: string;
  duration: string;
  cooldown: string;
  specialEffects: string;
  requirements: string;
  pinnedToHud?: boolean;
}

export type AttackType =
  | "firearm"
  | "melee"
  | "unarmed"
  | "special"
  | "cyberimplant";

export interface Attack {
  id: string;
  name: string;
  attackType: AttackType;
  damage: string;
  range: string;
  epCost: number;
  linkedAttribute: AttributeKey;
  linkedSkillId: string | null;
  description: string;
  additionalEffects: string;
  pinnedToHud?: boolean;
}

export type QuickhackCategory =
  | "offensive"
  | "control"
  | "sabotage"
  | "distraction"
  | "defensive"
  | "breach";

export interface Quickhack {
  id: string;
  name: string;
  icon: string;
  category: QuickhackCategory;
  description: string;
  epCost: number;
  range: string;
  duration: string;
  executionTime: string;
  effects: string;
  requirements: string;
  consequences: string;
  pinnedToHud?: boolean;
}

export type InventoryCategory =
  | "weapons"
  | "ammunition"
  | "armor"
  | "tech"
  | "cyberimplants"
  | "consumables"
  | "medications"
  | "misc";

export interface InventoryItem {
  id: string;
  name: string;
  icon: string;
  imageUrl?: string;
  description: string;
  quantity: number;
  weight: number;
  category: InventoryCategory;
  specialEffects: string;
  equipped: boolean;
}

export interface CarryCapacityConfig {
  enabled: boolean;
  maxWeight: number;
}

export type EddiesTransactionCategory =
  | "manual"
  | "implant_purchase"
  | "implant_install"
  | "implant_removal"
  | "gear";

export interface EddiesTransaction {
  id: string;
  timestamp: string;
  type: "credit" | "debit";
  amount: number;
  resultingBalance: number;
  reason: string;
  category: EddiesTransactionCategory;
}

export type ImplantCategory =
  | "neural"
  | "ocular"
  | "upper_limbs"
  | "lower_limbs"
  | "dermal"
  | "internal"
  | "combat";

export type ImplantModifierTarget =
  | "attribute"
  | "skill"
  | "max_hp"
  | "max_ep"
  | "defense"
  | "max_capacity"
  | "custom";

export interface ImplantModifier {
  id: string;
  targetType: ImplantModifierTarget;
  targetKey?: string; // AttributeKey or Skill ID or custom target
  value: number; // positive for bonus, negative for penalty
  label?: string;
}

export type ImplantActivationMode = "passive" | "active";

export interface Cyberimplant {
  id: string;
  name: string;
  icon: string;
  imageUrl?: string;
  category: ImplantCategory;
  description: string;
  rarity: string;
  purchaseCost: number;
  installCost: number;
  removalCost: number;
  bonuses: ImplantModifier[];
  penalties: ImplantModifier[];
  sideEffectsText: string;
  requirements: string;
  capacityCost: number;
  weight: number;
  specialEffects: string;
  activationMode: ImplantActivationMode;
  epCost: number;
  duration: string;
  cooldown: string;
  activeEffects: string;
  installed: boolean;
  enabled: boolean; // Used for passive implants (can be toggled if disrupted/EMP)
  isActive: boolean; // Used for active implants (toggled via Activate/Deactivate)
  pinnedToHud?: boolean;
}

export type OverloadSeverity = "warning" | "danger" | "critical";

export interface OverloadThreshold {
  id: string;
  level: number;
  title: string;
  description: string;
  severity: OverloadSeverity;
  effects: string;
}

export interface OverloadConfig {
  current: number;
  limit: number;
  autoIncrementOnActiveImplant: boolean;
  autoIncrementAmount: number;
  thresholds: OverloadThreshold[];
}

export type ImplantHistoryAction =
  | "purchase"
  | "install"
  | "uninstall"
  | "activate"
  | "deactivate"
  | "enable"
  | "disable";

export interface ImplantHistoryEntry {
  id: string;
  timestamp: string;
  implantId: string;
  implantName: string;
  action: ImplantHistoryAction;
  details: string;
  eddiesCost?: number;
  epCost?: number;
}

export interface CharacterSheet {
  id: string;
  createdAt: string;
  updatedAt: string;
  identity: CharacterIdentity;
  attributes: Record<AttributeKey, AttributeSource>;
  hp: ResourcePool;
  ep: ResourcePool;
  defense: DefenseConfig;
  conditions: Condition[];
  resourceLogs: ResourceLogEntry[];
  skills: Skill[];
  abilities: Ability[];
  attacks: Attack[];
  quickhacks: Quickhack[];
  inventory: InventoryItem[];
  carryCapacity: CarryCapacityConfig;
  eddies: number;
  eddiesTransactions: EddiesTransaction[];
  implants: Cyberimplant[];
  baseMaxCyberneticCapacity: number;
  overload: OverloadConfig;
  implantHistory: ImplantHistoryEntry[];
}

export interface ModifierBreakdownItem {
  sourceId: string;
  sourceName: string;
  value: number;
  isPenalty: boolean;
  label?: string;
}

export interface DerivedAttribute {
  key: AttributeKey;
  base: number;
  implantBonus: number;
  otherModifiers: number;
  final: number;
  implantBreakdown: ModifierBreakdownItem[];
}

export interface DerivedSkill {
  skill: Skill;
  linkedAttributeFinal: number;
  implantBonus: number;
  otherModifier: number;
  total: number;
  implantBreakdown: ModifierBreakdownItem[];
}

export interface DerivedStats {
  attributes: Record<AttributeKey, DerivedAttribute>;
  skills: Record<string, DerivedSkill>;
  maxHp: {
    base: number;
    implantBonus: number;
    otherModifier: number;
    final: number;
    breakdown: ModifierBreakdownItem[];
  };
  maxEp: {
    base: number;
    implantBonus: number;
    otherModifier: number;
    final: number;
    breakdown: ModifierBreakdownItem[];
  };
  defense: {
    base: number;
    armorBonus: number;
    implantBonus: number;
    otherModifier: number;
    final: number;
    breakdown: ModifierBreakdownItem[];
  };
  cybernetics: {
    baseMaxCapacity: number;
    capacityBonus: number;
    effectiveMaxCapacity: number;
    usedCapacity: number;
    availableCapacity: number;
    occupancyPercent: number;
    installedCount: number;
    storedCount: number;
    activeImplantCount: number;
    activeBonuses: ModifierBreakdownItem[];
    activePenalties: ModifierBreakdownItem[];
    activeSideEffects: Array<{ implantId: string; implantName: string; text: string }>;
  };
  overload: {
    current: number;
    limit: number;
    percent: number;
    triggeredThresholds: OverloadThreshold[];
    highestSeverity: OverloadSeverity | "normal";
  };
  carryWeight: {
    inventoryWeight: number;
    storedImplantsWeight: number;
    totalWeight: number;
    maxWeight: number;
    enabled: boolean;
    overloaded: boolean;
  };
}

export interface AppStoragePayload {
  version: number;
  activeCharacterId: string;
  characters: CharacterSheet[];
}
