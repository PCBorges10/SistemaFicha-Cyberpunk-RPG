"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Copy,
  Cpu,
  Edit3,
  Eye,
  History,
  Plus,
  Power,
  ShieldAlert,
  ShoppingCart,
  Trash2,
  Zap,
} from "lucide-react";
import { Cyberimplant, ImplantCategory } from "@/types/rpg";
import { useSheet } from "@/context/SheetContext";
import {
  ATTRIBUTE_LABELS_PT,
  formatSignedNumber,
  isImplantApplyingEffects,
} from "@/lib/calculations";
import { AttributeKey } from "@/types/rpg";
import { IMPLANT_CATEGORY_META } from "@/lib/defaultData";
import { DynamicIcon, formatEddies, formatTimestampPt } from "@/lib/icons";
import {
  ConfirmModal,
  ProgressBar,
  SectionHeader,
} from "@/components/ui/CyberUi";
import { ImplantEditorModal } from "@/components/tabs/cyberimplants/ImplantEditorModal";
import { ImplantDetailsModal } from "@/components/tabs/cyberimplants/ImplantDetailsModal";
import { OverloadTrackerPanel } from "@/components/tabs/cyberimplants/OverloadTrackerPanel";

const CATEGORIES: ImplantCategory[] = [
  "neural",
  "ocular",
  "upper_limbs",
  "lower_limbs",
  "dermal",
  "internal",
  "combat",
];

const HISTORY_ACTION_LABELS: Record<string, { label: string; color: string }> = {
  purchase: { label: "COMPRA", color: "text-[#fcee0a]" },
  install: { label: "INSTALAÇÃO", color: "text-[#22c55e]" },
  uninstall: { label: "REMOÇÃO", color: "text-orange-400" },
  activate: { label: "ATIVAÇÃO", color: "text-[#00f0ff]" },
  deactivate: { label: "DESATIVAÇÃO", color: "text-slate-400" },
  enable: { label: "REABILITADO", color: "text-[#22c55e]" },
  disable: { label: "SUSPENSO", color: "text-[#ff8aa3]" },
};

export function CyberimplantsTab() {
  const {
    activeCharacter,
    derived,
    updateBaseMaxCapacity,
    duplicateImplant,
    deleteImplant,
    installImplant,
    uninstallImplant,
    togglePassiveImplantEnabled,
    activateImplant,
    deactivateImplant,
  } = useSheet();

  const [categoryFilter, setCategoryFilter] = useState<ImplantCategory | "all">(
    "all"
  );
  const [editorState, setEditorState] = useState<{
    open: boolean;
    mode: "create" | "edit" | "buy";
    implant: Cyberimplant | null;
  }>({ open: false, mode: "create", implant: null });

  const [detailsImplant, setDetailsImplant] = useState<Cyberimplant | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<Cyberimplant | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const filteredImplants = useMemo(() => {
    return activeCharacter.implants.filter((imp) =>
      categoryFilter === "all" ? true : imp.category === categoryFilter
    );
  }, [activeCharacter.implants, categoryFilter]);

  const installedImplants = useMemo(
    () => filteredImplants.filter((i) => i.installed),
    [filteredImplants]
  );

  const storedImplants = useMemo(
    () => filteredImplants.filter((i) => !i.installed),
    [filteredImplants]
  );

  const { cybernetics } = derived;

  const renderImplantCard = (imp: Cyberimplant) => {
    const catMeta = IMPLANT_CATEGORY_META[imp.category];
    const applying = isImplantApplyingEffects(imp);
    const canInstallCapacity =
      cybernetics.usedCapacity + imp.capacityCost <=
      cybernetics.effectiveMaxCapacity;
    const canAffordEp = activeCharacter.ep.current >= imp.epCost;

    return (
      <div
        key={imp.id}
        className={`cyber-panel cyber-panel-hover p-4 rounded-sm flex flex-col justify-between space-y-3.5 border-t-2 ${
          imp.installed
            ? imp.activationMode === "active" && imp.isActive
              ? "border-t-[#fcee0a] shadow-[0_0_24px_rgba(252,238,10,0.12)]"
              : applying
              ? "border-t-[#00f0ff]"
              : "border-t-slate-600 opacity-85"
            : "border-t-[#363d4f]"
        }`}
      >
        <div className="space-y-3">
          {/* Card Header */}
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2.5 min-w-0">
              <div
                className={`w-11 h-11 rounded-xs border overflow-hidden shrink-0 flex items-center justify-center ${
                  imp.installed && applying
                    ? "border-[#00f0ff]/60 bg-[#00f0ff]/10 text-[#00f0ff]"
                    : "border-[#2a303f] bg-[#0b0e15] text-slate-400"
                }`}
              >
                {imp.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imp.imageUrl}
                    alt={imp.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <DynamicIcon name={imp.icon} className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-mono-tech uppercase text-[#00f0ff]">
                    {catMeta.short}
                  </span>
                  <span className="text-[10px] text-slate-600">•</span>
                  <span className="text-[10px] font-mono-tech text-slate-400 truncate">
                    {imp.rarity}
                  </span>
                </div>
                <h4 className="font-bold text-base text-white leading-tight mt-0.5">
                  {imp.name}
                </h4>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1 shrink-0">
              <span className="px-2 py-0.5 rounded-xs bg-[#090b10] border border-[#2d3343] font-mono-tech text-[11px] font-bold text-[#fcee0a]">
                {imp.capacityCost} CAP
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-xs font-mono-tech text-[9px] uppercase font-bold ${
                  imp.activationMode === "active"
                    ? imp.isActive
                      ? "bg-[#fcee0a] text-black"
                      : "bg-[#fcee0a]/15 text-[#fcee0a] border border-[#fcee0a]/40"
                    : imp.enabled
                    ? "bg-[#00f0ff]/15 text-[#00f0ff] border border-[#00f0ff]/40"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                {imp.activationMode === "active"
                  ? imp.isActive
                    ? "ATIVO AGORA"
                    : `ATIVO • ${imp.epCost} PE`
                  : imp.enabled
                  ? "PASSIVO"
                  : "SUSPENSO"}
              </span>
            </div>
          </div>

          {imp.description && (
            <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
              {imp.description}
            </p>
          )}

          {/* Modifiers Preview Chips */}
          {(imp.bonuses.length > 0 || imp.penalties.length > 0) && (
            <div className="flex flex-wrap gap-1.5">
              {imp.bonuses.map((b) => (
                <span
                  key={b.id}
                  className="text-[10px] font-mono-tech px-2 py-0.5 rounded-xs bg-[#00f0ff]/10 border border-[#00f0ff]/35 text-[#67e8f9]"
                >
                  {formatSignedNumber(b.value)}{" "}
                  {b.targetType === "attribute"
                    ? ATTRIBUTE_LABELS_PT[b.targetKey as AttributeKey] ??
                      b.targetKey
                    : b.targetType === "skill"
                    ? activeCharacter.skills.find((s) => s.id === b.targetKey)
                        ?.name ?? "Perícia"
                    : b.targetType === "max_hp"
                    ? "PV Máx"
                    : b.targetType === "max_ep"
                    ? "PE Máx"
                    : b.targetType === "defense"
                    ? "Defesa"
                    : b.targetType === "max_capacity"
                    ? "Cap. Máx"
                    : b.label || "Especial"}
                </span>
              ))}
              {imp.penalties.map((p) => {
                const neg = p.value > 0 ? -p.value : p.value;
                return (
                  <span
                    key={p.id}
                    className="text-[10px] font-mono-tech px-2 py-0.5 rounded-xs bg-[#ff003c]/10 border border-[#ff003c]/35 text-[#ff8aa3]"
                  >
                    {formatSignedNumber(neg)}{" "}
                    {p.targetType === "attribute"
                      ? ATTRIBUTE_LABELS_PT[p.targetKey as AttributeKey] ??
                        p.targetKey
                      : p.targetType === "skill"
                      ? activeCharacter.skills.find((s) => s.id === p.targetKey)
                          ?.name ?? "Perícia"
                      : p.targetType === "max_hp"
                      ? "PV Máx"
                      : p.targetType === "max_ep"
                      ? "PE Máx"
                      : p.targetType === "defense"
                      ? "Defesa"
                      : p.targetType === "max_capacity"
                      ? "Cap. Máx"
                      : p.targetType === "custom"
                      ? p.label || "Penalidade"
                      : p.targetType}
                  </span>
                );
              })}
            </div>
          )}

          {imp.specialEffects && (
            <div className="text-[11px] text-slate-300 bg-[#0d111a] border-l-2 border-[#fcee0a] px-2.5 py-1.5">
              {imp.specialEffects}
            </div>
          )}
        </div>

        {/* Footer Primary & Utility Controls */}
        <div className="pt-3 border-t border-[#222733] space-y-2">
          <div className="flex items-center gap-2">
            {imp.installed ? (
              <>
                {imp.activationMode === "active" ? (
                  <button
                    type="button"
                    onClick={() =>
                      imp.isActive
                        ? deactivateImplant(imp.id)
                        : activateImplant(imp.id)
                    }
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xs font-mono-tech text-xs font-bold uppercase transition-colors cursor-pointer ${
                      imp.isActive
                        ? "bg-[#fcee0a] text-black hover:bg-[#e5d806]"
                        : canAffordEp
                        ? "bg-[#00f0ff] text-black hover:bg-[#3bf4ff]"
                        : "bg-[#ff003c]/15 text-[#ff8aa3] border border-[#ff003c]/40"
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    {imp.isActive
                      ? "Desativar"
                      : canAffordEp
                      ? `Ativar (${imp.epCost} PE)`
                      : "PE Insuficiente"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => togglePassiveImplantEnabled(imp.id)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xs font-mono-tech text-xs font-bold uppercase border transition-colors cursor-pointer ${
                      imp.enabled
                        ? "border-[#00f0ff]/40 bg-[#00f0ff]/10 text-[#67e8f9] hover:bg-[#00f0ff]/20"
                        : "border-slate-600 bg-slate-800/60 text-slate-300 hover:border-[#22c55e] hover:text-[#86efac]"
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    {imp.enabled ? "Suspender (EMP)" : "Reabilitar"}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => uninstallImplant(imp.id, true)}
                  className="px-2.5 py-2 rounded-xs border border-orange-500/40 bg-orange-500/10 text-orange-300 hover:bg-orange-500 hover:text-black font-mono-tech text-xs font-bold uppercase flex items-center gap-1 cursor-pointer transition-colors"
                  title={
                    imp.removalCost > 0
                      ? `Desinstalar (Taxa: ${formatEddies(imp.removalCost)})`
                      : "Desinstalar e mover para inventário"
                  }
                >
                  <ArrowUpFromLine className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Remover</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => installImplant(imp.id, true)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xs font-mono-tech text-xs font-bold uppercase transition-colors cursor-pointer ${
                  canInstallCapacity
                    ? "bg-[#fcee0a] text-black hover:bg-[#e5d806]"
                    : "bg-[#ff003c]/15 text-[#ff8aa3] border border-[#ff003c]/40"
                }`}
              >
                <ArrowDownToLine className="w-3.5 h-3.5" />
                {canInstallCapacity
                  ? `Instalar${imp.installCost > 0 ? ` (${formatEddies(imp.installCost)})` : ""}`
                  : "Sem Capacidade"}
              </button>
            )}
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono-tech">
            <button
              type="button"
              onClick={() => setDetailsImplant(imp)}
              className="text-slate-400 hover:text-[#00f0ff] flex items-center gap-1 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" /> Detalhes
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => duplicateImplant(imp.id)}
                className="p-1.5 text-slate-400 hover:text-[#00f0ff] cursor-pointer"
                title="Duplicar"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setEditorState({ open: true, mode: "edit", implant: imp })
                }
                className="p-1.5 text-slate-400 hover:text-[#fcee0a] cursor-pointer"
                title="Editar"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(imp)}
                className="p-1.5 text-slate-400 hover:text-[#ff003c] cursor-pointer"
                title="Excluir"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        tag="Módulo 09 // Engenharia Cibernética"
        title="Ciberimplantes"
        subtitle="Instale, remova, compre, ative e configure implantes. Todos os bônus e penalidades propagam automaticamente em tempo real pela ficha."
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-sm border border-[#363d4f] bg-[#10131b] text-slate-200 hover:border-[#00f0ff] hover:text-[#00f0ff] font-mono-tech text-xs uppercase cursor-pointer"
            >
              <History className="w-3.5 h-3.5" /> Histórico (
              {activeCharacter.implantHistory.length})
            </button>
            <button
              type="button"
              onClick={() =>
                setEditorState({ open: true, mode: "buy", implant: null })
              }
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-[#00f0ff] text-black font-mono-tech text-xs font-bold uppercase hover:bg-[#3bf4ff] cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" /> Comprar Implante
            </button>
            <button
              type="button"
              onClick={() =>
                setEditorState({ open: true, mode: "create", implant: null })
              }
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-[#fcee0a] text-black font-mono-tech text-xs font-bold uppercase hover:bg-[#e5d806] cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Criar Customizado
            </button>
          </>
        }
      />

      {/* Top Dashboard: Capacity Monitor + Active Modifiers Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Cybernetic Capacity Monitor */}
        <div className="lg:col-span-5 cyber-panel p-5 rounded-sm space-y-4 border-l-2 border-l-[#00f0ff]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[10px] font-mono-tech uppercase tracking-[0.2em] text-[#00f0ff] flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" /> Monitor de Capacidade Cibernética
              </div>
              <div className="text-3xl font-mono-tech font-extrabold text-white mt-1">
                {cybernetics.usedCapacity}
                <span className="text-slate-500 text-lg">
                  {" "}
                  / {cybernetics.effectiveMaxCapacity}
                </span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-mono-tech text-slate-500 block">
                DISPONÍVEL
              </span>
              <span
                className={`text-xl font-mono-tech font-bold ${
                  cybernetics.availableCapacity <= 0
                    ? "text-[#ff003c]"
                    : "text-[#22c55e]"
                }`}
              >
                {cybernetics.availableCapacity}
              </span>
            </div>
          </div>

          <ProgressBar
            value={cybernetics.usedCapacity}
            max={cybernetics.effectiveMaxCapacity}
            color={
              cybernetics.occupancyPercent >= 90
                ? "#ff003c"
                : cybernetics.occupancyPercent >= 70
                ? "#fcee0a"
                : "#00f0ff"
            }
            height="h-3"
          />

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#252a36] text-xs font-mono-tech">
            <div>
              <span className="text-[10px] text-slate-500 block">
                CAP. BASE (GM)
              </span>
              <input
                type="number"
                min={0}
                value={activeCharacter.baseMaxCyberneticCapacity}
                onChange={(e) =>
                  updateBaseMaxCapacity(parseInt(e.target.value, 10) || 0)
                }
                className="mt-1 w-full bg-[#090b10] border border-[#2a303f] rounded-xs px-2 py-1 text-white font-bold"
              />
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block">
                BÔNUS IMPL.
              </span>
              <div className="mt-1 px-2 py-1 bg-[#090b10] border border-[#252a36] rounded-xs text-[#00f0ff] font-bold">
                {formatSignedNumber(cybernetics.capacityBonus)}
              </div>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block">
                OCUPAÇÃO
              </span>
              <div className="mt-1 px-2 py-1 bg-[#090b10] border border-[#252a36] rounded-xs text-[#fcee0a] font-bold">
                {cybernetics.occupancyPercent}%
              </div>
            </div>
          </div>
        </div>

        {/* Aggregated Active Bonuses & Penalties */}
        <div className="lg:col-span-7 cyber-panel p-5 rounded-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono-tech uppercase tracking-wider text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#fcee0a]" />
              Resumo de Bônus & Penalidades em Vigor
            </h3>
            <span className="text-[11px] font-mono-tech text-slate-400">
              {cybernetics.installedCount} instalados •{" "}
              {cybernetics.activeImplantCount} ativos agora
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xs bg-[#090b10] border border-[#00f0ff]/25 space-y-1.5">
              <div className="text-[10px] font-mono-tech uppercase text-[#00f0ff] font-bold">
                Bônus Aplicados ({cybernetics.activeBonuses.length})
              </div>
              {cybernetics.activeBonuses.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Nenhum bônus de implante ativo no momento.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {cybernetics.activeBonuses.map((b, i) => (
                    <span
                      key={`${b.sourceId}-${i}`}
                      title={`Origem: ${b.sourceName}`}
                      className="text-[11px] font-mono-tech px-2 py-0.5 rounded-xs bg-[#00f0ff]/10 text-[#67e8f9] border border-[#00f0ff]/30"
                    >
                      {b.label}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="p-3 rounded-xs bg-[#090b10] border border-[#ff003c]/25 space-y-1.5">
              <div className="text-[10px] font-mono-tech uppercase text-[#ff8aa3] font-bold flex items-center gap-1">
                <ShieldAlert className="w-3 h-3" /> Penalidades Aplicadas (
                {cybernetics.activePenalties.length})
              </div>
              {cybernetics.activePenalties.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Nenhuma penalidade numérica ativa.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {cybernetics.activePenalties.map((p, i) => (
                    <span
                      key={`${p.sourceId}-${i}`}
                      title={`Origem: ${p.sourceName}`}
                      className="text-[11px] font-mono-tech px-2 py-0.5 rounded-xs bg-[#ff003c]/10 text-[#ff8aa3] border border-[#ff003c]/30"
                    >
                      {p.label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {cybernetics.activeSideEffects.length > 0 && (
            <div className="p-2.5 rounded-xs bg-[#181014] border border-[#ff003c]/25 space-y-1">
              <div className="text-[10px] font-mono-tech uppercase text-[#ff8aa3] flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" /> Efeitos Colaterais Ativos
              </div>
              {cybernetics.activeSideEffects.map((se) => (
                <div key={se.implantId} className="text-[11px] text-slate-300">
                  <strong className="text-slate-100">{se.implantName}:</strong>{" "}
                  {se.text}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Implant Audit History */}
      {showHistory && (
        <div className="cyber-panel p-4 rounded-sm space-y-3 animate-tab-in">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono-tech uppercase tracking-wider text-[#00f0ff] flex items-center gap-1.5">
              <History className="w-4 h-4" /> Histórico de Auditoria de Implantes
            </h3>
            <button
              type="button"
              onClick={() => setShowHistory(false)}
              className="text-xs font-mono-tech text-slate-400 hover:text-white cursor-pointer"
            >
              Ocultar
            </button>
          </div>
          {activeCharacter.implantHistory.length === 0 ? (
            <p className="text-xs font-mono-tech text-slate-500 py-3 text-center">
              Nenhuma operação registrada ainda.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
              {activeCharacter.implantHistory.map((h) => {
                const badge = HISTORY_ACTION_LABELS[h.action] ?? {
                  label: h.action.toUpperCase(),
                  color: "text-slate-300",
                };
                return (
                  <div
                    key={h.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xs bg-[#090b10] border border-[#222733] text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`font-mono-tech text-[10px] font-bold px-2 py-0.5 rounded-xs bg-white/5 border border-white/10 ${badge.color}`}
                      >
                        {badge.label}
                      </span>
                      <span className="font-bold text-white">
                        {h.implantName}
                      </span>
                      <span className="text-slate-400 truncate">
                        — {h.details}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono-tech text-slate-500">
                      {formatTimestampPt(h.timestamp)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Overload Tracker Panel */}
      <OverloadTrackerPanel />

      {/* Category Filter Bar (7 Extensible Categories) */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setCategoryFilter("all")}
          className={`px-3 py-1.5 rounded-xs text-xs font-mono-tech uppercase border cursor-pointer ${
            categoryFilter === "all"
              ? "bg-[#fcee0a] text-black border-[#fcee0a] font-bold"
              : "bg-[#10131b] text-slate-300 border-[#252a36]"
          }`}
        >
          Todas Categorias ({activeCharacter.implants.length})
        </button>
        {CATEGORIES.map((cat) => {
          const count = activeCharacter.implants.filter(
            (i) => i.category === cat
          ).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xs text-xs font-mono-tech uppercase border cursor-pointer ${
                categoryFilter === cat
                  ? "bg-[#fcee0a] text-black border-[#fcee0a] font-bold"
                  : "bg-[#10131b] text-slate-300 border-[#252a36]"
              }`}
            >
              {IMPLANT_CATEGORY_META[cat].label} ({count})
            </button>
          );
        })}
      </div>

      {/* Installed Implants Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-mono-tech uppercase tracking-wider text-[#00f0ff]">
            // Implantes Instalados ({installedImplants.length})
          </h3>
        </div>
        {installedImplants.length === 0 ? (
          <div className="cyber-panel p-8 rounded-sm text-center text-xs font-mono-tech text-slate-500">
            Nenhum implante instalado nesta categoria.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {installedImplants.map(renderImplantCard)}
          </div>
        )}
      </section>

      {/* Available / Stored Implants Section (Synced with Inventory) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-mono-tech uppercase tracking-wider text-[#fcee0a]">
            // Implantes Disponíveis / Armazenados no Inventário (
            {storedImplants.length})
          </h3>
        </div>
        {storedImplants.length === 0 ? (
          <div className="cyber-panel p-8 rounded-sm text-center text-xs font-mono-tech text-slate-500">
            Nenhum implante armazenado nesta categoria. Compre ou crie novos implantes para deixá-los prontos para instalação.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {storedImplants.map(renderImplantCard)}
          </div>
        )}
      </section>

      {/* Modals */}
      <ImplantEditorModal
        open={editorState.open}
        mode={editorState.mode}
        initialImplant={editorState.implant}
        onClose={() => setEditorState((s) => ({ ...s, open: false }))}
      />

      <ImplantDetailsModal
        implant={detailsImplant}
        onClose={() => setDetailsImplant(null)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteImplant(deleteTarget.id);
        }}
        title="Excluir Ciberimplante"
        description={`Tem certeza que deseja excluir permanentemente o implante "${deleteTarget?.name}"?${
          deleteTarget?.installed
            ? " Como ele está instalado, seus bônus e capacidade ocupada serão revertidos imediatamente."
            : ""
        }`}
      />
    </div>
  );
}
