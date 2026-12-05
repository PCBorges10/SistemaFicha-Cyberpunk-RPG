"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Coins,
  Cpu,
  Edit3,
  Flame,
  Heart,
  LayoutGrid,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  Users,
  Zap,
} from "lucide-react";
import { ConditionSeverity } from "@/types/rpg";
import { CharacterRowWithOwner } from "@/types/database";
import { useAuth } from "@/context/AuthContext";
import { useGMRealtimeRoster } from "@/hooks/useGMRealtimeRoster";
import { computeDerivedStats } from "@/lib/calculations";
import { generateId } from "@/lib/defaultData";
import { formatEddies, formatTimestampPt } from "@/lib/icons";
import {
  PresenceDot,
  TopPlatformNav,
} from "@/components/layout/TopPlatformNav";
import {
  CyberModal,
  INPUT_CLASS,
  LABEL_CLASS,
  ProgressBar,
} from "@/components/ui/CyberUi";

type CriticalFilter =
  | "all"
  | "online"
  | "low_hp"
  | "high_overload"
  | "has_conditions";

export default function GMCommandCenterPage() {
  const { profile, isGM, loading: authLoading } = useAuth();
  const {
    characters,
    profiles,
    loading,
    error,
    realtimeStatus,
    onlineUserIds,
    pulsingIds,
    telemetry,
    reload,
    applyGmQuickMutation,
  } = useGMRealtimeRoster();

  const [search, setSearch] = useState("");
  const [criticalFilter, setCriticalFilter] = useState<CriticalFilter>("all");
  const [viewMode, setViewMode] = useState<"grid" | "grouped">("grid");
  const [feedOpen, setFeedOpen] = useState(true);

  // Quick GM action modals
  const [quickModal, setQuickModal] = useState<{
    type: "hp" | "eddies" | "condition";
    character: CharacterRowWithOwner;
  } | null>(null);
  const [quickAmount, setQuickAmount] = useState("5");
  const [quickReason, setQuickReason] = useState("");
  const [quickCondName, setQuickCondName] = useState("");
  const [quickCondSeverity, setQuickCondSeverity] =
    useState<ConditionSeverity>("warning");
  const [quickCondDesc, setQuickCondDesc] = useState("");
  const [quickCondDuration, setQuickCondDuration] = useState("");

  const filteredCharacters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return characters.filter((char) => {
      const sheet = char.sheet_data;
      const derived = computeDerivedStats(sheet);
      const ownerName = char.owner?.display_name ?? "";
      const isOnline = onlineUserIds.has(char.owner_id);

      if (q) {
        const haystack = [
          char.name,
          char.street_name,
          ownerName,
          sheet.identity.faction,
          sheet.identity.occupation,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (criticalFilter === "online" && !isOnline) return false;
      if (criticalFilter === "low_hp") {
        const ratio =
          derived.maxHp.final > 0 ? sheet.hp.current / derived.maxHp.final : 1;
        if (ratio > 0.4) return false;
      }
      if (criticalFilter === "high_overload") {
        if (derived.overload.percent < 65) return false;
      }
      if (criticalFilter === "has_conditions") {
        if (!sheet.conditions.some((c) => c.active)) return false;
      }

      return true;
    });
  }, [characters, criticalFilter, onlineUserIds, search]);

  const groupedByPlayer = useMemo(() => {
    const groups = new Map<
      string,
      {
        ownerId: string;
        ownerName: string;
        ownerEmail: string;
        online: boolean;
        characters: CharacterRowWithOwner[];
      }
    >();

    for (const char of filteredCharacters) {
      const existing = groups.get(char.owner_id);
      if (existing) {
        existing.characters.push(char);
      } else {
        groups.set(char.owner_id, {
          ownerId: char.owner_id,
          ownerName: char.owner?.display_name ?? "Operador",
          ownerEmail: char.owner?.email ?? "",
          online: onlineUserIds.has(char.owner_id),
          characters: [char],
        });
      }
    }

    return Array.from(groups.values()).sort((a, b) =>
      a.ownerName.localeCompare(b.ownerName)
    );
  }, [filteredCharacters, onlineUserIds]);

  const onlinePlayersCount = useMemo(() => {
    return profiles.filter((p) => onlineUserIds.has(p.id)).length;
  }, [onlineUserIds, profiles]);

  const handleQuickHp = async (sign: 1 | -1) => {
    if (!quickModal || quickModal.type !== "hp") return;
    const val = Math.abs(parseInt(quickAmount, 10) || 0);
    if (val <= 0) return;
    const char = quickModal.character;
    const prevHp = char.sheet_data.hp.current;
    const derived = computeDerivedStats(char.sheet_data);
    const nextHp =
      sign > 0
        ? Math.min(derived.maxHp.final, prevHp + val)
        : Math.max(0, prevHp - val);
    const reason =
      quickReason.trim() ||
      (sign < 0 ? "Dano aplicado pelo Mestre" : "Cura aplicada pelo Mestre");

    await applyGmQuickMutation(
      char.id,
      (s) => {
        const d = computeDerivedStats(s);
        const curPrev = s.hp.current;
        const curNext =
          sign > 0
            ? Math.min(d.maxHp.final, curPrev + val)
            : Math.max(0, curPrev - val);
        return {
          ...s,
          hp: { ...s.hp, current: curNext },
          resourceLogs: [
            {
              id: generateId("rlog"),
              timestamp: new Date().toISOString(),
              resource: "hp" as const,
              delta: curNext - curPrev,
              previousValue: curPrev,
              resultingValue: curNext,
              reason: `[GM] ${reason}`,
              sourceType: sign < 0 ? ("damage" as const) : ("heal" as const),
            },
            ...s.resourceLogs,
          ].slice(0, 120),
        };
      },
      `[GM] PV: ${prevHp} → ${nextHp} (${reason})`
    );
    setQuickModal(null);
    setQuickReason("");
  };

  const handleQuickEddies = async (type: "credit" | "debit") => {
    if (!quickModal || quickModal.type !== "eddies") return;
    const val = Math.abs(parseInt(quickAmount, 10) || 0);
    if (val <= 0) return;
    const char = quickModal.character;
    const prev = char.sheet_data.eddies;
    const next = type === "credit" ? prev + val : Math.max(0, prev - val);
    const reason =
      quickReason.trim() ||
      (type === "credit"
        ? "Recompensa concedida pelo Mestre"
        : "Dedução aplicada pelo Mestre");

    await applyGmQuickMutation(
      char.id,
      (s) => {
        const nextBal =
          type === "credit" ? s.eddies + val : Math.max(0, s.eddies - val);
        return {
          ...s,
          eddies: nextBal,
          eddiesTransactions: [
            {
              id: generateId("tx"),
              timestamp: new Date().toISOString(),
              type,
              amount: val,
              resultingBalance: nextBal,
              reason: `[GM] ${reason}`,
              category: "manual" as const,
            },
            ...s.eddiesTransactions,
          ].slice(0, 150),
        };
      },
      `[GM] Eddies: ${formatEddies(prev)} → ${formatEddies(next)}`
    );
    setQuickModal(null);
    setQuickReason("");
  };

  const handleQuickCondition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickModal || quickModal.type !== "condition" || !quickCondName.trim()) {
      return;
    }
    const char = quickModal.character;
    const name = quickCondName.trim();

    await applyGmQuickMutation(
      char.id,
      (s) => ({
        ...s,
        conditions: [
          {
            id: generateId("cond"),
            name,
            description: quickCondDesc.trim(),
            severity: quickCondSeverity,
            duration: quickCondDuration.trim(),
            source: "Mestre (GM)",
            active: true,
          },
          ...s.conditions,
        ],
      }),
      `[GM] Condição aplicada: ${name}`
    );

    setQuickCondName("");
    setQuickCondDesc("");
    setQuickCondDuration("");
    setQuickModal(null);
  };

  // Defense-in-depth UI check (Middleware + PostgreSQL RLS also block non-GMs)
  if (!authLoading && profile && !isGM) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="cyber-panel p-8 rounded-sm border border-[#ff003c] max-w-md text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-[#ff003c] mx-auto" />
          <h1 className="text-xl font-bold uppercase text-white">
            403 // Acesso Restrito ao Mestre
          </h1>
          <Link
            href="/characters"
            className="inline-block px-4 py-2 rounded-sm bg-[#fcee0a] text-black font-mono-tech text-xs font-bold uppercase"
          >
            Ir para Meus Personagens
          </Link>
        </div>
      </div>
    );
  }

  const renderTacticalCard = (char: CharacterRowWithOwner) => {
    const sheet = char.sheet_data;
    const derived = computeDerivedStats(sheet);
    const isOnline = onlineUserIds.has(char.owner_id);
    const isPulsing = pulsingIds.has(char.id);
    const activeConditions = sheet.conditions.filter((c) => c.active);
    const activeImplants = sheet.implants.filter(
      (i) => i.installed && i.activationMode === "active" && i.isActive
    );

    const hpRatio =
      derived.maxHp.final > 0 ? sheet.hp.current / derived.maxHp.final : 1;
    const hpColor = hpRatio <= 0.3 ? "#ff003c" : hpRatio <= 0.6 ? "#f59e0b" : "#ef4444";

    return (
      <div
        key={char.id}
        className={`cyber-panel rounded-sm p-4 flex flex-col justify-between space-y-3.5 border-t-2 transition-all ${
          isPulsing
            ? "animate-remote-pulse border-t-[#00f0ff]"
            : hpRatio <= 0.3 || derived.overload.highestSeverity === "critical"
            ? "border-t-[#ff003c]"
            : "border-t-amber-400"
        }`}
      >
        <div className="space-y-3">
          {/* Owner & Online Presence */}
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#222733]">
            <span className="text-[11px] font-mono-tech text-slate-300 truncate">
              JOGADOR:{" "}
              <strong className="text-[#fcee0a]">
                {char.owner?.display_name ?? "Operador"}
              </strong>
            </span>
            <PresenceDot online={isOnline} />
          </div>

          {/* Portrait + Character Identity */}
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-sm bg-[#090b10] border border-[#2d3343] overflow-hidden shrink-0 flex items-center justify-center font-mono-tech font-bold text-xs text-amber-400">
              {sheet.identity.portrait ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={sheet.identity.portrait}
                  alt={char.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                (char.street_name || char.name || "?").slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h3 className="font-extrabold text-base text-white truncate">
                  {char.name}
                </h3>
                {char.street_name && (
                  <span className="text-[10px] font-mono-tech px-1.5 py-0.2 rounded-xs bg-[#00f0ff]/10 text-[#00f0ff] border border-[#00f0ff]/35 shrink-0">
                    {char.street_name}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {sheet.identity.occupation || "—"} •{" "}
                {sheet.identity.faction || "Independente"}
              </p>
            </div>
          </div>

          {/* Real-time Vitals Grid */}
          <div className="space-y-2 bg-[#090b10] border border-[#222733] p-2.5 rounded-xs">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-mono-tech">
                <span className="text-[#ff8aa3] flex items-center gap-1">
                  <Heart className="w-3 h-3 text-[#ff003c]" /> PV
                </span>
                <span className="font-bold text-white">
                  {sheet.hp.current}/{derived.maxHp.final}
                </span>
              </div>
              <ProgressBar
                value={sheet.hp.current}
                max={derived.maxHp.final}
                color={hpColor}
                height="h-1.5"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-mono-tech">
                <span className="text-[#67e8f9] flex items-center gap-1">
                  <Zap className="w-3 h-3 text-[#00f0ff]" /> PE
                </span>
                <span className="font-bold text-white">
                  {sheet.ep.current}/{derived.maxEp.final}
                </span>
              </div>
              <ProgressBar
                value={sheet.ep.current}
                max={derived.maxEp.final}
                color="#00f0ff"
                height="h-1.5"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <div className="flex justify-between text-[10px] font-mono-tech text-slate-400 mb-0.5">
                  <span className="flex items-center gap-1">
                    <Cpu className="w-2.5 h-2.5 text-[#fcee0a]" /> CAP
                  </span>
                  <span>
                    {derived.cybernetics.usedCapacity}/
                    {derived.cybernetics.effectiveMaxCapacity}
                  </span>
                </div>
                <ProgressBar
                  value={derived.cybernetics.usedCapacity}
                  max={derived.cybernetics.effectiveMaxCapacity}
                  color="#fcee0a"
                  height="h-1"
                />
              </div>

              <div>
                <div className="flex justify-between text-[10px] font-mono-tech text-slate-400 mb-0.5">
                  <span className="flex items-center gap-1">
                    <Flame className="w-2.5 h-2.5 text-orange-400" /> SOBR.
                  </span>
                  <span>
                    {derived.overload.current}/{derived.overload.limit}
                  </span>
                </div>
                <ProgressBar
                  value={derived.overload.current}
                  max={derived.overload.limit}
                  color={
                    derived.overload.highestSeverity === "critical"
                      ? "#ff003c"
                      : "#fb923c"
                  }
                  height="h-1"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1.5 border-t border-[#1d222e] text-[11px] font-mono-tech">
              <span className="text-[#fcee0a] flex items-center gap-1 font-bold">
                <Shield className="w-3 h-3" /> DEF {derived.defense.final}
              </span>
              <span className="text-slate-200 font-bold">
                {formatEddies(sheet.eddies)}
              </span>
            </div>
          </div>

          {/* Active Conditions & Active Cyberimplants Chips */}
          {(activeConditions.length > 0 || activeImplants.length > 0) && (
            <div className="flex flex-wrap gap-1">
              {activeImplants.map((imp) => (
                <span
                  key={imp.id}
                  className="text-[10px] font-mono-tech px-1.5 py-0.5 rounded-xs bg-[#fcee0a]/15 border border-[#fcee0a]/50 text-[#fcee0a]"
                >
                  ⚡ {imp.name}
                </span>
              ))}
              {activeConditions.map((cond) => (
                <span
                  key={cond.id}
                  className={`text-[10px] font-mono-tech px-1.5 py-0.5 rounded-xs border ${
                    cond.severity === "critical"
                      ? "bg-[#ff003c]/15 border-[#ff003c]/50 text-[#ff8aa3]"
                      : cond.severity === "warning"
                      ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
                      : "bg-[#00f0ff]/10 border-[#00f0ff]/40 text-[#67e8f9]"
                  }`}
                >
                  {cond.name}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Inline GM Quick Controls + Full Sheet Override */}
        <div className="pt-3 border-t border-[#222733] space-y-2">
          <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono-tech">
            <button
              type="button"
              onClick={() => {
                setQuickAmount("5");
                setQuickReason("");
                setQuickModal({ type: "hp", character: char });
              }}
              className="py-1.5 px-2 rounded-xs border border-[#ff003c]/40 bg-[#ff003c]/10 text-[#ff8aa3] hover:bg-[#ff003c] hover:text-white uppercase font-bold cursor-pointer transition-colors"
            >
              ± PV
            </button>
            <button
              type="button"
              onClick={() => {
                setQuickAmount("500");
                setQuickReason("");
                setQuickModal({ type: "eddies", character: char });
              }}
              className="py-1.5 px-2 rounded-xs border border-[#fcee0a]/40 bg-[#fcee0a]/10 text-[#fcee0a] hover:bg-[#fcee0a] hover:text-black uppercase font-bold cursor-pointer transition-colors"
            >
              ± €$
            </button>
            <button
              type="button"
              onClick={() => {
                setQuickCondName("");
                setQuickCondDesc("");
                setQuickCondDuration("");
                setQuickCondSeverity("warning");
                setQuickModal({ type: "condition", character: char });
              }}
              className="py-1.5 px-2 rounded-xs border border-[#00f0ff]/40 bg-[#00f0ff]/10 text-[#67e8f9] hover:bg-[#00f0ff] hover:text-black uppercase font-bold cursor-pointer transition-colors"
            >
              + Cond.
            </button>
          </div>

          <Link
            href={`/sheet/${char.id}`}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xs bg-[#ff003c] text-white font-mono-tech text-xs font-extrabold uppercase tracking-wider hover:bg-[#e00035] transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Inspecionar / Editar Ficha
          </Link>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopPlatformNav realtimeStatus={realtimeStatus} />

      <div className="flex-1 max-w-[1540px] w-full mx-auto px-4 sm:px-6 py-6 flex flex-col xl:flex-row gap-6 animate-tab-in">
        {/* Main GM Tactical Workspace */}
        <div className="flex-1 min-w-0 space-y-5">
          {/* Crimson/Amber GM Clearance Header */}
          <div className="cyber-panel rounded-sm p-5 border-l-4 border-l-[#ff003c] bg-gradient-to-r from-[#1c0b11] via-[#11131a] to-[#17120a]">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-[10px] font-mono-tech uppercase tracking-[0.24em] text-[#ff8aa3] font-bold">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#ff003c]" />
                  CLEARANCE // GAME MASTER COMMAND CENTER
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold uppercase text-white mt-1">
                  Central de Comando do Mestre
                </h1>
                <p className="text-xs text-slate-300 mt-1">
                  Monitoramento ao vivo de todos os jogadores e fichas com edição bidirecional em tempo real.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="px-3 py-2 rounded-xs bg-[#090b10] border border-[#2d3343] text-center min-w-[82px]">
                  <div className="text-[9px] font-mono-tech text-slate-500">
                    JOGADORES
                  </div>
                  <div className="text-lg font-mono-tech font-bold text-white">
                    {profiles.length}
                  </div>
                </div>
                <div className="px-3 py-2 rounded-xs bg-[#090b10] border border-[#22c55e]/40 text-center min-w-[82px]">
                  <div className="text-[9px] font-mono-tech text-[#86efac]">
                    ONLINE
                  </div>
                  <div className="text-lg font-mono-tech font-bold text-[#22c55e]">
                    {onlinePlayersCount}
                  </div>
                </div>
                <div className="px-3 py-2 rounded-xs bg-[#090b10] border border-amber-400/40 text-center min-w-[82px]">
                  <div className="text-[9px] font-mono-tech text-amber-300">
                    FICHAS
                  </div>
                  <div className="text-lg font-mono-tech font-bold text-amber-400">
                    {characters.length}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void reload()}
                  className="p-2.5 rounded-xs border border-[#363d4f] bg-[#10131b] text-slate-300 hover:border-[#fcee0a] hover:text-[#fcee0a] cursor-pointer"
                  title="Recarregar dados"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setFeedOpen((v) => !v)}
                  className="flex items-center gap-1.5 px-3 py-2.5 rounded-xs border border-[#00f0ff]/40 bg-[#00f0ff]/10 text-[#00f0ff] font-mono-tech text-xs uppercase cursor-pointer"
                >
                  {feedOpen ? (
                    <PanelRightClose className="w-4 h-4" />
                  ) : (
                    <PanelRightOpen className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">Telemetria</span>
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-sm bg-[#ff003c]/15 border border-[#ff003c]/50 text-xs font-mono-tech text-[#ff8aa3]">
              {error}
            </div>
          )}

          {/* Filter & View Controls */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filtrar por jogador, personagem, codinome ou facção..."
                  className={`${INPUT_CLASS} pl-9`}
                />
              </div>

              <div className="flex rounded-xs border border-[#2b3140] overflow-hidden text-xs font-mono-tech shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`flex items-center gap-1.5 px-3 py-2 uppercase cursor-pointer ${
                    viewMode === "grid"
                      ? "bg-[#fcee0a] text-black font-bold"
                      : "bg-[#10131b] text-slate-300"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Grade Tática
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grouped")}
                  className={`flex items-center gap-1.5 px-3 py-2 uppercase cursor-pointer ${
                    viewMode === "grouped"
                      ? "bg-[#fcee0a] text-black font-bold"
                      : "bg-[#10131b] text-slate-300"
                  }`}
                >
                  <Users className="w-3.5 h-3.5" /> Por Jogador
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: `Todos (${characters.length})` },
                  { id: "online", label: "Jogadores Online" },
                  { id: "low_hp", label: "PV Crítico (≤40%)" },
                  { id: "high_overload", label: "Sobrecarga Alta (≥65%)" },
                  { id: "has_conditions", label: "Com Condições Ativas" },
                ] as Array<{ id: CriticalFilter; label: string }>
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCriticalFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xs text-[11px] font-mono-tech uppercase border cursor-pointer ${
                    criticalFilter === f.id
                      ? "bg-[#ff003c] text-white border-[#ff003c] font-bold"
                      : "bg-[#10131b] text-slate-300 border-[#252a36] hover:border-slate-500"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Characters Display */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="cyber-panel h-72 rounded-sm animate-pulse bg-[#11141c]"
                />
              ))}
            </div>
          ) : filteredCharacters.length === 0 ? (
            <div className="cyber-panel p-12 rounded-sm text-center space-y-2">
              <AlertTriangle className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-sm text-slate-400">
                Nenhuma ficha encontrada para o filtro selecionado.
              </p>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
              {filteredCharacters.map(renderTacticalCard)}
            </div>
          ) : (
            <div className="space-y-6">
              {groupedByPlayer.map((group) => (
                <section key={group.ownerId} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#252a36]">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-bold text-white uppercase">
                        {group.ownerName}
                      </span>
                      <span className="text-xs font-mono-tech text-slate-500">
                        {group.ownerEmail}
                      </span>
                      <PresenceDot online={group.online} />
                    </div>
                    <span className="text-[11px] font-mono-tech text-slate-400">
                      {group.characters.length} personagem(ns)
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
                    {group.characters.map(renderTacticalCard)}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* Collapsible Live Campaign Telemetry Feed */}
        {feedOpen && (
          <aside className="xl:w-80 2xl:w-96 shrink-0">
            <div className="cyber-panel rounded-sm p-4 sticky top-20 space-y-3 border-t-2 border-t-[#00f0ff]">
              <div className="flex items-center justify-between border-b border-[#252a36] pb-3">
                <div className="flex items-center gap-2">
                  <Radio className="w-4 h-4 text-[#00f0ff] animate-pulse" />
                  <h2 className="text-xs font-mono-tech font-bold uppercase tracking-wider text-white">
                    Feed de Telemetria ao Vivo
                  </h2>
                </div>
                <span className="text-[10px] font-mono-tech text-slate-500">
                  {telemetry.length} eventos
                </span>
              </div>

              <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
                {telemetry.length === 0 ? (
                  <div className="text-xs font-mono-tech text-slate-500 text-center py-8">
                    Aguardando ações dos jogadores em tempo real...
                  </div>
                ) : (
                  telemetry.map((ev) => (
                    <Link
                      key={ev.id}
                      href={
                        ev.eventType === "delete"
                          ? "#"
                          : `/sheet/${ev.characterId}`
                      }
                      className="block p-2.5 rounded-xs bg-[#090b10] border border-[#222733] hover:border-[#00f0ff]/50 transition-colors space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tech">
                        <span className="text-[#fcee0a] font-bold truncate">
                          {ev.characterName}{" "}
                          <span className="text-slate-500 font-normal">
                            ({ev.ownerName})
                          </span>
                        </span>
                        <span className="text-slate-500 shrink-0">
                          {formatTimestampPt(ev.timestamp).slice(-8)}
                        </span>
                      </div>
                      <div className="text-xs text-slate-200 leading-snug">
                        {ev.summary}
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Inline Quick GM Modals */}
      <CyberModal
        open={quickModal?.type === "hp"}
        onClose={() => setQuickModal(null)}
        title={`Ajuste Rápido de PV // ${quickModal?.character.name ?? ""}`}
        subtitle={`Jogador: ${quickModal?.character.owner?.display_name ?? ""}`}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Quantidade de PV</label>
            <input
              type="number"
              min={1}
              value={quickAmount}
              onChange={(e) => setQuickAmount(e.target.value)}
              className={`${INPUT_CLASS} font-mono-tech text-lg`}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Motivo / Origem</label>
            <input
              type="text"
              value={quickReason}
              onChange={(e) => setQuickReason(e.target.value)}
              placeholder="Ex: Dano de explosão, trauma team..."
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={() => void handleQuickHp(-1)}
              className="py-2 rounded-sm bg-[#ff003c] text-white font-mono-tech text-xs font-bold uppercase cursor-pointer"
            >
              - Aplicar Dano
            </button>
            <button
              type="button"
              onClick={() => void handleQuickHp(1)}
              className="py-2 rounded-sm bg-[#22c55e] text-black font-mono-tech text-xs font-bold uppercase cursor-pointer"
            >
              + Curar PV
            </button>
          </div>
        </div>
      </CyberModal>

      <CyberModal
        open={quickModal?.type === "eddies"}
        onClose={() => setQuickModal(null)}
        title={`Eddies (€$) // ${quickModal?.character.name ?? ""}`}
        subtitle={`Saldo atual: ${formatEddies(quickModal?.character.sheet_data.eddies ?? 0)}`}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Valor em Eddies (€$)</label>
            <input
              type="number"
              min={1}
              value={quickAmount}
              onChange={(e) => setQuickAmount(e.target.value)}
              className={`${INPUT_CLASS} font-mono-tech text-lg`}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Motivo da Transação</label>
            <input
              type="text"
              value={quickReason}
              onChange={(e) => setQuickReason(e.target.value)}
              placeholder="Ex: Recompensa de missão, multa, suborno..."
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={() => void handleQuickEddies("credit")}
              className="flex items-center justify-center gap-1 py-2 rounded-sm bg-[#22c55e] text-black font-mono-tech text-xs font-bold uppercase cursor-pointer"
            >
              <Coins className="w-3.5 h-3.5" /> + Conceder
            </button>
            <button
              type="button"
              onClick={() => void handleQuickEddies("debit")}
              className="flex items-center justify-center gap-1 py-2 rounded-sm bg-[#ff003c] text-white font-mono-tech text-xs font-bold uppercase cursor-pointer"
            >
              <Coins className="w-3.5 h-3.5" /> - Deduzir
            </button>
          </div>
        </div>
      </CyberModal>

      <CyberModal
        open={quickModal?.type === "condition"}
        onClose={() => setQuickModal(null)}
        title={`Aplicar Condição // ${quickModal?.character.name ?? ""}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleQuickCondition} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Nome da Condição *</label>
            <input
              type="text"
              required
              value={quickCondName}
              onChange={(e) => setQuickCondName(e.target.value)}
              placeholder="Ex: Sangramento, Atordoado, Hackeado..."
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Severidade</label>
              <select
                value={quickCondSeverity}
                onChange={(e) =>
                  setQuickCondSeverity(e.target.value as ConditionSeverity)
                }
                className={INPUT_CLASS}
              >
                <option value="info">Informativo</option>
                <option value="warning">Alerta</option>
                <option value="critical">Crítico</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Duração</label>
              <input
                type="text"
                value={quickCondDuration}
                onChange={(e) => setQuickCondDuration(e.target.value)}
                placeholder="Ex: 2 rodadas"
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>Descrição</label>
            <textarea
              rows={2}
              value={quickCondDesc}
              onChange={(e) => setQuickCondDesc(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setQuickModal(null)}
              className="px-4 py-2 text-xs font-mono-tech uppercase border border-[#363d4f] text-slate-300 rounded-sm cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex items-center gap-1 px-4 py-2 text-xs font-mono-tech font-bold uppercase bg-[#fcee0a] text-black rounded-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Aplicar Condição
            </button>
          </div>
        </form>
      </CyberModal>
    </div>
  );
}
