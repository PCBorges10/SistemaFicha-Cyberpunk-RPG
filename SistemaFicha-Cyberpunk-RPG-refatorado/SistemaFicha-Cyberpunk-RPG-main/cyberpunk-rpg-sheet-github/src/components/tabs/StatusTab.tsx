"use client";

import React, { useState } from "react";
import {
  Activity,
  AlertTriangle,
  Check,
  Edit3,
  Heart,
  History,
  Minus,
  Plus,
  Shield,
  Trash2,
  Zap,
} from "lucide-react";
import { Condition, ConditionSeverity } from "@/types/rpg";
import { useSheet } from "@/context/SheetContext";
import { formatSignedNumber } from "@/lib/sheet/calculations";
import { formatTimestampPt } from "@/lib/icons";
import {
  ConfirmModal,
  CyberModal,
  INPUT_CLASS,
  LABEL_CLASS,
  ProgressBar,
  SectionHeader,
} from "@/components/ui/CyberUi";

export function StatusTab() {
  const {
    activeCharacter,
    derived,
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
  } = useSheet();

  const [hpAmount, setHpAmount] = useState("5");
  const [hpReason, setHpReason] = useState("");
  const [epAmount, setEpAmount] = useState("3");
  const [epReason, setEpReason] = useState("");
  const [logFilter, setLogFilter] = useState<"all" | "hp" | "ep">("all");

  // Condition modal state
  const [condModalOpen, setCondModalOpen] = useState(false);
  const [editingCond, setEditingCond] = useState<Condition | null>(null);
  const [condForm, setCondForm] = useState({
    name: "",
    description: "",
    severity: "warning" as ConditionSeverity,
    duration: "",
    source: "",
    active: true,
  });

  const [confirmDeleteCond, setConfirmDeleteCond] = useState<Condition | null>(
    null
  );
  const [confirmClearLogs, setConfirmClearLogs] = useState(false);

  const openNewCond = () => {
    setEditingCond(null);
    setCondForm({
      name: "",
      description: "",
      severity: "warning",
      duration: "",
      source: "",
      active: true,
    });
    setCondModalOpen(true);
  };

  const openEditCond = (cond: Condition) => {
    setEditingCond(cond);
    setCondForm({
      name: cond.name,
      description: cond.description,
      severity: cond.severity,
      duration: cond.duration ?? "",
      source: cond.source ?? "",
      active: cond.active,
    });
    setCondModalOpen(true);
  };

  const handleSaveCond = (e: React.FormEvent) => {
    e.preventDefault();
    if (!condForm.name.trim()) return;
    if (editingCond) {
      updateCondition(editingCond.id, condForm);
    } else {
      addCondition(condForm);
    }
    setCondModalOpen(false);
  };

  const filteredLogs = activeCharacter.resourceLogs.filter((l) =>
    logFilter === "all" ? true : l.resource === logFilter
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        tag="Módulo 03 // Telemetria Vital"
        title="Status, Recursos & Condições"
        subtitle="Gerencie PV, PE, Defesa, estados temporários e audite todo o histórico de alterações da sessão."
      />

      {/* HP, EP & Defense Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* HP Panel */}
        <div className="cyber-panel p-5 rounded-sm space-y-4 border-t-2 border-t-[#ff003c]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-[#ff003c]" />
              <h3 className="font-bold uppercase text-white">
                Pontos de Vida (PV)
              </h3>
            </div>
            <div className="font-mono-tech text-2xl font-extrabold text-white">
              {activeCharacter.hp.current}
              <span className="text-slate-500 text-base">
                /{derived.maxHp.final}
              </span>
            </div>
          </div>

          <ProgressBar
            value={activeCharacter.hp.current}
            max={derived.maxHp.final}
            color="#ff003c"
            height="h-3"
          />

          {/* Quick + / - */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {[-5, -1].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() => adjustHp(delta, `Dano (${delta} PV)`, "damage")}
                  className="px-2.5 py-1.5 rounded-xs border border-[#ff003c]/40 bg-[#ff003c]/10 text-[#ff8aa3] font-mono-tech text-xs font-bold hover:bg-[#ff003c] hover:text-white transition-colors cursor-pointer"
                >
                  {delta}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                adjustHp(
                  derived.maxHp.final - activeCharacter.hp.current,
                  "Recuperação completa de PV",
                  "heal"
                )
              }
              className="text-[11px] font-mono-tech text-slate-400 hover:text-[#22c55e] cursor-pointer"
            >
              Restaurar Máx
            </button>
            <div className="flex items-center gap-1">
              {[1, 5].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() => adjustHp(delta, `Cura (+${delta} PV)`, "heal")}
                  className="px-2.5 py-1.5 rounded-xs border border-[#22c55e]/40 bg-[#22c55e]/10 text-[#86efac] font-mono-tech text-xs font-bold hover:bg-[#22c55e] hover:text-black transition-colors cursor-pointer"
                >
                  +{delta}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Damage / Heal */}
          <div className="p-3 rounded-sm bg-[#090b10] border border-[#252a36] space-y-2">
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                value={hpAmount}
                onChange={(e) => setHpAmount(e.target.value)}
                className="w-20 bg-[#121620] border border-[#2a303f] rounded-xs px-2 py-1.5 font-mono-tech text-sm text-white focus:border-[#fcee0a] focus:outline-none"
              />
              <input
                type="text"
                value={hpReason}
                onChange={(e) => setHpReason(e.target.value)}
                placeholder="Origem (ex: Tiro, MaxDoc)..."
                className="flex-1 min-w-0 bg-[#121620] border border-[#2a303f] rounded-xs px-2.5 py-1.5 text-xs text-slate-200 focus:border-[#fcee0a] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const n = Math.abs(parseInt(hpAmount, 10) || 0);
                  if (n > 0) {
                    adjustHp(-n, hpReason || "Dano sofrido", "damage");
                    setHpReason("");
                  }
                }}
                className="py-1.5 rounded-xs bg-[#ff003c]/20 border border-[#ff003c]/50 text-[#ff8aa3] hover:bg-[#ff003c] hover:text-white font-mono-tech text-xs font-bold uppercase cursor-pointer transition-colors"
              >
                Aplicar Dano
              </button>
              <button
                type="button"
                onClick={() => {
                  const n = Math.abs(parseInt(hpAmount, 10) || 0);
                  if (n > 0) {
                    adjustHp(n, hpReason || "Cura aplicada", "heal");
                    setHpReason("");
                  }
                }}
                className="py-1.5 rounded-xs bg-[#22c55e]/20 border border-[#22c55e]/50 text-[#86efac] hover:bg-[#22c55e] hover:text-black font-mono-tech text-xs font-bold uppercase cursor-pointer transition-colors"
              >
                Aplicar Cura
              </button>
            </div>
          </div>

          {/* Configurable Max HP */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#252a36] text-xs font-mono-tech">
            <div>
              <span className="text-[10px] text-slate-500 block">PV BASE</span>
              <input
                type="number"
                value={activeCharacter.hp.baseMax}
                onChange={(e) =>
                  updateHpConfig({
                    baseMax: Math.max(1, parseInt(e.target.value, 10) || 1),
                  })
                }
                className="mt-1 w-full bg-[#090b10] border border-[#2a303f] rounded-xs px-2 py-1 text-white"
              />
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block">IMPLANTES</span>
              <div className="mt-1 px-2 py-1 bg-[#090b10] border border-[#252a36] rounded-xs text-[#00f0ff]">
                {formatSignedNumber(derived.maxHp.implantBonus)}
              </div>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block">OUTROS</span>
              <input
                type="number"
                value={activeCharacter.hp.otherMaxModifier}
                onChange={(e) =>
                  updateHpConfig({
                    otherMaxModifier: parseInt(e.target.value, 10) || 0,
                  })
                }
                className="mt-1 w-full bg-[#090b10] border border-[#2a303f] rounded-xs px-2 py-1 text-[#fcee0a]"
              />
            </div>
          </div>
        </div>

        {/* EP Panel */}
        <div className="cyber-panel p-5 rounded-sm space-y-4 border-t-2 border-t-[#00f0ff]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-[#00f0ff]" />
              <h3 className="font-bold uppercase text-white">
                Energia (PE)
              </h3>
            </div>
            <div className="font-mono-tech text-2xl font-extrabold text-white">
              {activeCharacter.ep.current}
              <span className="text-slate-500 text-base">
                /{derived.maxEp.final}
              </span>
            </div>
          </div>

          <ProgressBar
            value={activeCharacter.ep.current}
            max={derived.maxEp.final}
            color="#00f0ff"
            height="h-3"
          />

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {[-5, -1].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() => adjustEp(delta, `Gasto (${delta} PE)`, "manual")}
                  className="px-2.5 py-1.5 rounded-xs border border-[#00f0ff]/40 bg-[#00f0ff]/10 text-[#67e8f9] font-mono-tech text-xs font-bold hover:bg-[#00f0ff] hover:text-black transition-colors cursor-pointer"
                >
                  {delta}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                adjustEp(
                  derived.maxEp.final - activeCharacter.ep.current,
                  "Recarga completa de PE",
                  "manual"
                )
              }
              className="text-[11px] font-mono-tech text-slate-400 hover:text-[#00f0ff] cursor-pointer"
            >
              Recarregar Máx
            </button>
            <div className="flex items-center gap-1">
              {[1, 5].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() =>
                    adjustEp(delta, `Recuperação (+${delta} PE)`, "manual")
                  }
                  className="px-2.5 py-1.5 rounded-xs border border-[#fcee0a]/40 bg-[#fcee0a]/10 text-[#fcee0a] font-mono-tech text-xs font-bold hover:bg-[#fcee0a] hover:text-black transition-colors cursor-pointer"
                >
                  +{delta}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-sm bg-[#090b10] border border-[#252a36] space-y-2">
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                value={epAmount}
                onChange={(e) => setEpAmount(e.target.value)}
                className="w-20 bg-[#121620] border border-[#2a303f] rounded-xs px-2 py-1.5 font-mono-tech text-sm text-white focus:border-[#00f0ff] focus:outline-none"
              />
              <input
                type="text"
                value={epReason}
                onChange={(e) => setEpReason(e.target.value)}
                placeholder="Motivo (ex: Estimulante, Descanso)..."
                className="flex-1 min-w-0 bg-[#121620] border border-[#2a303f] rounded-xs px-2.5 py-1.5 text-xs text-slate-200 focus:border-[#00f0ff] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const n = Math.abs(parseInt(epAmount, 10) || 0);
                  if (n > 0) {
                    adjustEp(-n, epReason || "Consumo manual de PE", "manual");
                    setEpReason("");
                  }
                }}
                className="py-1.5 rounded-xs bg-[#00f0ff]/15 border border-[#00f0ff]/50 text-[#67e8f9] hover:bg-[#00f0ff] hover:text-black font-mono-tech text-xs font-bold uppercase cursor-pointer transition-colors"
              >
                Consumir PE
              </button>
              <button
                type="button"
                onClick={() => {
                  const n = Math.abs(parseInt(epAmount, 10) || 0);
                  if (n > 0) {
                    adjustEp(n, epReason || "Recuperação de PE", "manual");
                    setEpReason("");
                  }
                }}
                className="py-1.5 rounded-xs bg-[#fcee0a]/15 border border-[#fcee0a]/50 text-[#fcee0a] hover:bg-[#fcee0a] hover:text-black font-mono-tech text-xs font-bold uppercase cursor-pointer transition-colors"
              >
                Restaurar PE
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#252a36] text-xs font-mono-tech">
            <div>
              <span className="text-[10px] text-slate-500 block">PE BASE</span>
              <input
                type="number"
                value={activeCharacter.ep.baseMax}
                onChange={(e) =>
                  updateEpConfig({
                    baseMax: Math.max(0, parseInt(e.target.value, 10) || 0),
                  })
                }
                className="mt-1 w-full bg-[#090b10] border border-[#2a303f] rounded-xs px-2 py-1 text-white"
              />
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block">IMPLANTES</span>
              <div className="mt-1 px-2 py-1 bg-[#090b10] border border-[#252a36] rounded-xs text-[#00f0ff]">
                {formatSignedNumber(derived.maxEp.implantBonus)}
              </div>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block">OUTROS</span>
              <input
                type="number"
                value={activeCharacter.ep.otherMaxModifier}
                onChange={(e) =>
                  updateEpConfig({
                    otherMaxModifier: parseInt(e.target.value, 10) || 0,
                  })
                }
                className="mt-1 w-full bg-[#090b10] border border-[#2a303f] rounded-xs px-2 py-1 text-[#fcee0a]"
              />
            </div>
          </div>
        </div>

        {/* Defense Panel */}
        <div className="cyber-panel p-5 rounded-sm flex flex-col justify-between space-y-4 border-t-2 border-t-[#fcee0a]">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-[#fcee0a]" />
                <h3 className="font-bold uppercase text-white">Defesa Efetiva</h3>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Base + Armadura + Ciberimplantes + Outros
              </p>
            </div>
            <div className="px-4 py-2 rounded-sm bg-[#fcee0a]/10 border border-[#fcee0a]/50 text-center">
              <div className="text-3xl font-mono-tech font-extrabold text-[#fcee0a]">
                {derived.defense.final}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 text-xs font-mono-tech">
            <div className="flex items-center justify-between gap-3 p-2.5 bg-[#090b10] border border-[#252a36] rounded-xs">
              <span className="text-slate-400">DEFESA BASE</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updateDefense({ base: activeCharacter.defense.base - 1 })
                  }
                  className="p-1 border border-[#363d4f] rounded-xs text-slate-300 hover:text-[#fcee0a] cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <input
                  type="number"
                  value={activeCharacter.defense.base}
                  onChange={(e) =>
                    updateDefense({ base: parseInt(e.target.value, 10) || 0 })
                  }
                  className="w-14 text-center bg-[#141720] border border-[#2a303f] rounded-xs py-0.5 text-white font-bold"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateDefense({ base: activeCharacter.defense.base + 1 })
                  }
                  className="p-1 border border-[#363d4f] rounded-xs text-slate-300 hover:text-[#fcee0a] cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 p-2.5 bg-[#090b10] border border-[#252a36] rounded-xs">
              <span className="text-slate-400">BÔNUS DE ARMADURA</span>
              <input
                type="number"
                value={activeCharacter.defense.armorBonus}
                onChange={(e) =>
                  updateDefense({
                    armorBonus: parseInt(e.target.value, 10) || 0,
                  })
                }
                className="w-20 text-center bg-[#141720] border border-[#2a303f] rounded-xs py-0.5 text-white font-bold"
              />
            </div>

            <div className="flex items-center justify-between gap-3 p-2.5 bg-[#090b10] border border-[#252a36] rounded-xs">
              <span className="text-slate-400">BÔNUS DE IMPLANTES</span>
              <span className="font-bold text-[#00f0ff]">
                {formatSignedNumber(derived.defense.implantBonus)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 p-2.5 bg-[#090b10] border border-[#252a36] rounded-xs">
              <span className="text-slate-400">OUTROS MODIFICADORES</span>
              <input
                type="number"
                value={activeCharacter.defense.otherModifier}
                onChange={(e) =>
                  updateDefense({
                    otherModifier: parseInt(e.target.value, 10) || 0,
                  })
                }
                className="w-20 text-center bg-[#141720] border border-[#2a303f] rounded-xs py-0.5 text-[#fcee0a] font-bold"
              />
            </div>
          </div>

          {derived.defense.breakdown.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {derived.defense.breakdown.map((b, i) => (
                <span
                  key={`${b.sourceId}-${i}`}
                  className="text-[10px] font-mono-tech px-2 py-0.5 rounded-xs border border-[#00f0ff]/40 bg-[#00f0ff]/10 text-[#67e8f9]"
                >
                  {b.sourceName}: {formatSignedNumber(b.value)}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Conditions Tracker & Resource Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Conditions */}
        <div className="lg:col-span-5 cyber-panel p-5 rounded-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-mono-tech uppercase tracking-wider text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#fcee0a]" />
              Condições & Estados ({activeCharacter.conditions.length})
            </h3>
            <button
              type="button"
              onClick={openNewCond}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xs bg-[#fcee0a] text-black font-mono-tech text-xs font-bold uppercase hover:bg-[#e5d806] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Adicionar
            </button>
          </div>

          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {activeCharacter.conditions.length === 0 ? (
              <div className="text-xs font-mono-tech text-slate-500 text-center py-8 border border-dashed border-[#252a36] rounded-sm">
                Nenhuma condição registrada. Adicione sangramento, atordoamento, sobrecarga ou buffs temporários.
              </div>
            ) : (
              activeCharacter.conditions.map((cond) => {
                const borderCol =
                  !cond.active
                    ? "border-[#252a36] opacity-55"
                    : cond.severity === "critical"
                    ? "border-[#ff003c]/60 bg-[#ff003c]/10"
                    : cond.severity === "warning"
                    ? "border-[#fcee0a]/50 bg-[#fcee0a]/5"
                    : "border-[#00f0ff]/40 bg-[#00f0ff]/5";
                return (
                  <div
                    key={cond.id}
                    className={`p-3 rounded-sm border transition-all ${borderCol}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleCondition(cond.id)}
                        className="flex items-center gap-2 text-left cursor-pointer"
                      >
                        <span
                          className={`w-4 h-4 rounded-xs border flex items-center justify-center shrink-0 ${
                            cond.active
                              ? "bg-[#fcee0a] border-[#fcee0a] text-black"
                              : "border-slate-600"
                          }`}
                        >
                          {cond.active && <Check className="w-3 h-3" />}
                        </span>
                        <span className="font-bold text-sm text-white">
                          {cond.name}
                        </span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditCond(cond)}
                          className="p-1 text-slate-400 hover:text-[#fcee0a] cursor-pointer"
                          title="Editar condição"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCond(cond)}
                          className="p-1 text-slate-400 hover:text-[#ff003c] cursor-pointer"
                          title="Excluir condição"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {cond.description && (
                      <p className="text-xs text-slate-300 mt-1.5 pl-6">
                        {cond.description}
                      </p>
                    )}
                    {(cond.duration || cond.source) && (
                      <div className="flex flex-wrap gap-3 text-[10px] font-mono-tech text-slate-400 mt-1.5 pl-6">
                        {cond.duration && <span>Duração: {cond.duration}</span>}
                        {cond.source && <span>Origem: {cond.source}</span>}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Timestamped HP & EP History */}
        <div className="lg:col-span-7 cyber-panel p-5 rounded-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-mono-tech uppercase tracking-wider text-white flex items-center gap-2">
              <History className="w-4 h-4 text-[#00f0ff]" />
              Histórico de Alterações (PV & PE)
            </h3>

            <div className="flex items-center gap-2">
              <div className="flex rounded-xs border border-[#2b3140] overflow-hidden text-[11px] font-mono-tech">
                {(["all", "hp", "ep"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setLogFilter(f)}
                    className={`px-2.5 py-1 uppercase cursor-pointer ${
                      logFilter === f
                        ? "bg-[#fcee0a] text-black font-bold"
                        : "bg-[#0a0c12] text-slate-400 hover:text-white"
                    }`}
                  >
                    {f === "all" ? "Todos" : f === "hp" ? "PV" : "PE"}
                  </button>
                ))}
              </div>
              {activeCharacter.resourceLogs.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmClearLogs(true)}
                  className="text-xs font-mono-tech text-slate-500 hover:text-[#ff003c] cursor-pointer"
                >
                  Limpar
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {filteredLogs.length === 0 ? (
              <div className="text-xs font-mono-tech text-slate-500 text-center py-8 border border-dashed border-[#252a36] rounded-sm">
                Nenhuma movimentação registrada ainda. Alterações de PV, PE, Habilidades, Quickhacks e Implantes aparecem aqui automaticamente.
              </div>
            ) : (
              filteredLogs.map((entry) => {
                const isHp = entry.resource === "hp";
                const positive = entry.delta >= 0;
                return (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-xs bg-[#090b10] border border-[#222733] text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`px-2 py-0.5 rounded-xs font-mono-tech font-bold text-[10px] uppercase shrink-0 ${
                          isHp
                            ? "bg-[#ff003c]/15 text-[#ff8aa3] border border-[#ff003c]/40"
                            : "bg-[#00f0ff]/15 text-[#67e8f9] border border-[#00f0ff]/40"
                        }`}
                      >
                        {isHp ? "PV" : "PE"}
                      </span>
                      <div className="min-w-0">
                        <div className="text-slate-200 font-medium truncate">
                          {entry.reason}
                        </div>
                        <div className="text-[10px] font-mono-tech text-slate-500">
                          {formatTimestampPt(entry.timestamp)} •{" "}
                          {entry.previousValue} → {entry.resultingValue}
                        </div>
                      </div>
                    </div>

                    <div
                      className={`font-mono-tech font-bold text-sm shrink-0 ${
                        positive ? "text-[#22c55e]" : "text-[#ff003c]"
                      }`}
                    >
                      {formatSignedNumber(entry.delta)} {isHp ? "PV" : "PE"}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Add/Edit Condition Modal */}
      <CyberModal
        open={condModalOpen}
        onClose={() => setCondModalOpen(false)}
        title={editingCond ? "Editar Condição" : "Nova Condição / Estado"}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveCond} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Nome da Condição *</label>
            <input
              type="text"
              required
              value={condForm.name}
              onChange={(e) =>
                setCondForm((f) => ({ ...f, name: e.target.value }))
              }
              placeholder="Ex: Sangramento, Atordoado, Visão Térmica..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Severidade</label>
              <select
                value={condForm.severity}
                onChange={(e) =>
                  setCondForm((f) => ({
                    ...f,
                    severity: e.target.value as ConditionSeverity,
                  }))
                }
                className={INPUT_CLASS}
              >
                <option value="info">Informativo / Buff</option>
                <option value="warning">Alerta / Penalidade Leve</option>
                <option value="critical">Crítico / Negativo Severo</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Duração</label>
              <input
                type="text"
                value={condForm.duration}
                onChange={(e) =>
                  setCondForm((f) => ({ ...f, duration: e.target.value }))
                }
                placeholder="Ex: 3 rodadas, 1 cena..."
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Origem / Fonte</label>
            <input
              type="text"
              value={condForm.source}
              onChange={(e) =>
                setCondForm((f) => ({ ...f, source: e.target.value }))
              }
              placeholder="Ex: Quickhack inimigo, Implante, Combate..."
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Descrição & Efeitos</label>
            <textarea
              rows={3}
              value={condForm.description}
              onChange={(e) =>
                setCondForm((f) => ({ ...f, description: e.target.value }))
              }
              placeholder="Descreva os efeitos mecânicos ou narrativos..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCondModalOpen(false)}
              className="px-4 py-2 text-xs font-mono-tech uppercase border border-[#363d4f] text-slate-300 rounded-sm cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-mono-tech font-bold uppercase bg-[#fcee0a] text-black rounded-sm hover:bg-[#e5d806] cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5 inline mr-1" />
              Salvar Condição
            </button>
          </div>
        </form>
      </CyberModal>

      <ConfirmModal
        open={Boolean(confirmDeleteCond)}
        onClose={() => setConfirmDeleteCond(null)}
        onConfirm={() => {
          if (confirmDeleteCond) deleteCondition(confirmDeleteCond.id);
        }}
        title="Excluir Condição"
        description={`Remover a condição "${confirmDeleteCond?.name}" da ficha?`}
      />

      <ConfirmModal
        open={confirmClearLogs}
        onClose={() => setConfirmClearLogs(false)}
        onConfirm={clearResourceLogs}
        title="Limpar Histórico de PV/PE"
        description="Tem certeza que deseja limpar todos os registros de alterações de PV e PE deste personagem?"
        confirmLabel="Limpar Histórico"
      />
    </div>
  );
}
