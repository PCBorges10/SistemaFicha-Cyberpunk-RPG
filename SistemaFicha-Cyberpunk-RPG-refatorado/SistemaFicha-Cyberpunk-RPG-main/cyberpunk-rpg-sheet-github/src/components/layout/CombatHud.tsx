"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Cpu,
  Flame,
  Heart,
  Minus,
  Plus,
  Power,
  Shield,
  Terminal,
  Zap,
  Crosshair,
  AlertTriangle,
} from "lucide-react";
import { useSheet } from "@/context/SheetContext";
import { ProgressBar } from "@/components/ui/CyberUi";
import { DynamicIcon, formatEddies } from "@/lib/icons";

export function CombatHud() {
  const {
    activeCharacter,
    derived,
    isGmOverride,
    adjustHp,
    adjustEp,
    activateAbility,
    executeQuickhack,
    triggerAttack,
    activateImplant,
    deactivateImplant,
    setActiveTab,
  } = useSheet();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hpInput, setHpInput] = useState("5");
  const [hpReason, setHpReason] = useState("");
  const [epInput, setEpInput] = useState("3");
  const [epReason, setEpReason] = useState("");

  const pinnedAbilities = activeCharacter.abilities.filter((a) => a.pinnedToHud);
  const pinnedQuickhacks = activeCharacter.quickhacks.filter((q) => q.pinnedToHud);
  const pinnedAttacks = activeCharacter.attacks.filter((a) => a.pinnedToHud);
  const activeModeImplants = activeCharacter.implants.filter(
    (i) => i.installed && i.activationMode === "active"
  );

  const hpPct =
    derived.maxHp.final > 0
      ? Math.round((activeCharacter.hp.current / derived.maxHp.final) * 100)
      : 0;
  const hpColor = hpPct <= 25 ? "#ff003c" : hpPct <= 55 ? "#f59e0b" : "#ef4444";

  const overloadColor =
    derived.overload.highestSeverity === "critical"
      ? "text-[#ff003c] border-[#ff003c]/60 bg-[#ff003c]/10"
      : derived.overload.highestSeverity === "danger"
      ? "text-orange-400 border-orange-500/50 bg-orange-500/10"
      : derived.overload.highestSeverity === "warning"
      ? "text-[#fcee0a] border-[#fcee0a]/50 bg-[#fcee0a]/10"
      : "text-slate-300 border-[#2b3140] bg-[#12151e]";

  const handleCustomHp = (sign: 1 | -1) => {
    const val = Math.abs(parseInt(hpInput, 10) || 0);
    if (val <= 0) return;
    adjustHp(
      sign * val,
      hpReason.trim() || (sign < 0 ? "Dano rápido (HUD)" : "Cura rápida (HUD)"),
      sign < 0 ? "damage" : "heal"
    );
    setHpReason("");
  };

  const handleCustomEp = (sign: 1 | -1) => {
    const val = Math.abs(parseInt(epInput, 10) || 0);
    if (val <= 0) return;
    adjustEp(
      sign * val,
      epReason.trim() ||
        (sign < 0 ? "Gasto rápido de PE (HUD)" : "Recuperação rápida de PE (HUD)"),
      "manual"
    );
    setEpReason("");
  };

  return (
    <div
      className={`sticky z-30 border-b border-[#252a36] bg-[#080a0f]/95 backdrop-blur-md ${
        isGmOverride ? "top-[45px]" : "top-0"
      }`}
    >
      {/* Main Compact HUD Bar */}
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center gap-3 justify-between">
        {/* HP Quick Bar */}
        <div className="flex items-center gap-2.5 flex-1 min-w-[210px] max-w-xs bg-[#10131b] border border-[#252a36] px-3 py-1.5 rounded-sm">
          <Heart className="w-4 h-4 text-[#ff003c] shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between text-xs font-mono-tech mb-1">
              <span className="text-slate-400 font-semibold">PV</span>
              <span className="font-bold text-white">
                {activeCharacter.hp.current}
                <span className="text-slate-500"> / {derived.maxHp.final}</span>
              </span>
            </div>
            <ProgressBar
              value={activeCharacter.hp.current}
              max={derived.maxHp.final}
              color={hpColor}
              height="h-1.5"
            />
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => adjustHp(-1, "Dano rápido (-1 PV)", "damage")}
              className="w-6 h-6 flex items-center justify-center rounded-xs border border-[#363d4f] text-slate-300 hover:border-[#ff003c] hover:text-[#ff003c] cursor-pointer"
              title="-1 PV"
            >
              <Minus className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => adjustHp(1, "Cura rápida (+1 PV)", "heal")}
              className="w-6 h-6 flex items-center justify-center rounded-xs border border-[#363d4f] text-slate-300 hover:border-[#22c55e] hover:text-[#22c55e] cursor-pointer"
              title="+1 PV"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* EP Quick Bar */}
        <div className="flex items-center gap-2.5 flex-1 min-w-[210px] max-w-xs bg-[#10131b] border border-[#252a36] px-3 py-1.5 rounded-sm">
          <Zap className="w-4 h-4 text-[#00f0ff] shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between text-xs font-mono-tech mb-1">
              <span className="text-slate-400 font-semibold">PE</span>
              <span className="font-bold text-white">
                {activeCharacter.ep.current}
                <span className="text-slate-500"> / {derived.maxEp.final}</span>
              </span>
            </div>
            <ProgressBar
              value={activeCharacter.ep.current}
              max={derived.maxEp.final}
              color="#00f0ff"
              height="h-1.5"
            />
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => adjustEp(-1, "Gasto rápido (-1 PE)", "manual")}
              className="w-6 h-6 flex items-center justify-center rounded-xs border border-[#363d4f] text-slate-300 hover:border-[#00f0ff] hover:text-[#00f0ff] cursor-pointer"
              title="-1 PE"
            >
              <Minus className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => adjustEp(1, "Recuperação rápida (+1 PE)", "manual")}
              className="w-6 h-6 flex items-center justify-center rounded-xs border border-[#363d4f] text-slate-300 hover:border-[#00f0ff] hover:text-[#00f0ff] cursor-pointer"
              title="+1 PE"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Compact Combat Telemetry Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("status")}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm border border-[#fcee0a]/40 bg-[#fcee0a]/10 text-[#fcee0a] font-mono-tech text-xs hover:bg-[#fcee0a]/15 transition-colors cursor-pointer"
            title={`Base ${derived.defense.base} + Armadura ${derived.defense.armorBonus} + Implantes ${derived.defense.implantBonus} + Outros ${derived.defense.otherModifier}`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span className="text-slate-300">DEF</span>
            <span className="font-bold text-sm text-[#fcee0a]">
              {derived.defense.final}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("cyberimplants")}
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm border border-[#2b3140] bg-[#12151e] text-xs font-mono-tech text-slate-200 hover:border-[#00f0ff]/60 transition-colors cursor-pointer"
            title="Capacidade Cibernética Usada / Máxima"
          >
            <Cpu className="w-3.5 h-3.5 text-[#00f0ff]" />
            <span>
              {derived.cybernetics.usedCapacity}/{derived.cybernetics.effectiveMaxCapacity}
            </span>
            <span className="text-[10px] text-slate-500">CAP</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("cyberimplants")}
            className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm border text-xs font-mono-tech transition-colors cursor-pointer ${overloadColor}`}
            title="Sobrecarga Cibernética Atual / Limite"
          >
            <Flame className="w-3.5 h-3.5" />
            <span>
              {derived.overload.current}/{derived.overload.limit}
            </span>
            <span className="text-[10px] opacity-75">SOBR.</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("inventory")}
            className="hidden xl:flex items-center gap-1 px-2.5 py-1.5 rounded-sm border border-[#2b3140] bg-[#12151e] text-xs font-mono-tech text-[#fcee0a] hover:border-[#fcee0a]/60 transition-colors cursor-pointer"
            title="Saldo de Eddies"
          >
            {formatEddies(activeCharacter.eddies)}
          </button>

          {/* Toggle Quick Combat Drawer */}
          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-mono-tech font-bold uppercase tracking-wider border transition-all cursor-pointer ${
              drawerOpen
                ? "bg-[#fcee0a] text-black border-[#fcee0a]"
                : "bg-[#151821] text-[#fcee0a] border-[#fcee0a]/50 hover:bg-[#fcee0a]/10"
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Combate Rápido</span>
            {drawerOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Quick Combat Drawer */}
      {drawerOpen && (
        <div className="border-t border-[#252a36] bg-[#0b0d13] animate-tab-in">
          <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-4 grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* Custom Damage/Heal & EP Spend/Restore */}
            <div className="xl:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* HP Quick Form */}
              <div className="p-3 rounded-sm bg-[#11141c] border border-[#252a36] space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono-tech uppercase text-[#ff003c]">
                  <span>Ajuste Rápido de PV</span>
                  <span>
                    {activeCharacter.hp.current}/{derived.maxHp.final}
                  </span>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min={1}
                    value={hpInput}
                    onChange={(e) => setHpInput(e.target.value)}
                    className="w-16 shrink-0 bg-[#080a0f] border border-[#2d3343] rounded-xs px-2 py-1 text-xs font-mono-tech text-white focus:border-[#fcee0a] focus:outline-none"
                    placeholder="Valor"
                  />
                  <input
                    type="text"
                    value={hpReason}
                    onChange={(e) => setHpReason(e.target.value)}
                    className="flex-1 min-w-0 bg-[#080a0f] border border-[#2d3343] rounded-xs px-2 py-1 text-xs text-slate-200 focus:border-[#fcee0a] focus:outline-none"
                    placeholder="Motivo (opcional)"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCustomHp(-1)}
                    className="px-2 py-1.5 text-[11px] font-mono-tech font-bold uppercase whitespace-nowrap bg-[#ff003c]/15 text-[#ff5c82] border border-[#ff003c]/40 hover:bg-[#ff003c] hover:text-white rounded-xs transition-colors cursor-pointer"
                  >
                    - Dano
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCustomHp(1)}
                    className="px-2 py-1.5 text-[11px] font-mono-tech font-bold uppercase whitespace-nowrap bg-[#22c55e]/15 text-[#86efac] border border-[#22c55e]/40 hover:bg-[#22c55e] hover:text-black rounded-xs transition-colors cursor-pointer"
                  >
                    + Curar
                  </button>
                </div>
              </div>

              {/* EP Quick Form */}
              <div className="p-3 rounded-sm bg-[#11141c] border border-[#252a36] space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono-tech uppercase text-[#00f0ff]">
                  <span>Ajuste Rápido de PE</span>
                  <span>
                    {activeCharacter.ep.current}/{derived.maxEp.final}
                  </span>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min={1}
                    value={epInput}
                    onChange={(e) => setEpInput(e.target.value)}
                    className="w-16 shrink-0 bg-[#080a0f] border border-[#2d3343] rounded-xs px-2 py-1 text-xs font-mono-tech text-white focus:border-[#00f0ff] focus:outline-none"
                    placeholder="Valor"
                  />
                  <input
                    type="text"
                    value={epReason}
                    onChange={(e) => setEpReason(e.target.value)}
                    className="flex-1 min-w-0 bg-[#080a0f] border border-[#2d3343] rounded-xs px-2 py-1 text-xs text-slate-200 focus:border-[#00f0ff] focus:outline-none"
                    placeholder="Motivo (opcional)"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCustomEp(-1)}
                    className="px-2 py-1.5 text-[11px] font-mono-tech font-bold uppercase whitespace-nowrap bg-[#00f0ff]/15 text-[#67e8f9] border border-[#00f0ff]/40 hover:bg-[#00f0ff] hover:text-black rounded-xs transition-colors cursor-pointer"
                  >
                    - Gastar PE
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCustomEp(1)}
                    className="px-2 py-1.5 text-[11px] font-mono-tech font-bold uppercase whitespace-nowrap bg-[#fcee0a]/15 text-[#fcee0a] border border-[#fcee0a]/40 hover:bg-[#fcee0a] hover:text-black rounded-xs transition-colors cursor-pointer"
                  >
                    + Restaurar
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Action Triggers: Pinned Abilities, Quickhacks, Attacks, Active Implants */}
            <div className="xl:col-span-6 p-3 rounded-sm bg-[#11141c] border border-[#252a36] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono-tech uppercase tracking-wider text-[#fcee0a]">
                  // Atalhos Fixados & Implantes Ativos
                </span>
                <span className="text-[10px] font-mono-tech text-slate-500">
                  Fixe habilidades, ataques ou quickhacks nas respectivas abas
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {activeModeImplants.map((imp) => (
                  <button
                    key={imp.id}
                    type="button"
                    onClick={() =>
                      imp.isActive
                        ? deactivateImplant(imp.id)
                        : activateImplant(imp.id)
                    }
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xs border text-xs font-mono-tech transition-all cursor-pointer ${
                      imp.isActive
                        ? "bg-[#fcee0a] text-black border-[#fcee0a] font-bold"
                        : "bg-[#0a0c12] text-slate-200 border-[#fcee0a]/40 hover:border-[#fcee0a]"
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{imp.name}</span>
                    <span className="text-[10px] opacity-80">
                      {imp.isActive ? "[ATIVO]" : `${imp.epCost} PE`}
                    </span>
                  </button>
                ))}

                {pinnedAbilities.map((ab) => (
                  <button
                    key={ab.id}
                    type="button"
                    onClick={() => activateAbility(ab.id)}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xs border border-[#363d4f] bg-[#0a0c12] text-xs font-mono-tech text-slate-200 hover:border-[#fcee0a] hover:text-[#fcee0a] transition-colors cursor-pointer"
                  >
                    <DynamicIcon name={ab.icon} className="w-3.5 h-3.5 text-[#fcee0a]" />
                    <span>{ab.name}</span>
                    <span className="text-[10px] text-[#00f0ff]">
                      {ab.epCost} PE
                    </span>
                  </button>
                ))}

                {pinnedQuickhacks.map((qh) => (
                  <button
                    key={qh.id}
                    type="button"
                    onClick={() => executeQuickhack(qh.id)}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xs border border-[#00f0ff]/40 bg-[#00f0ff]/5 text-xs font-mono-tech text-[#67e8f9] hover:bg-[#00f0ff]/15 transition-colors cursor-pointer"
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>{qh.name}</span>
                    <span className="text-[10px] text-white/80">
                      {qh.epCost} PE
                    </span>
                  </button>
                ))}

                {pinnedAttacks.map((atk) => (
                  <button
                    key={atk.id}
                    type="button"
                    onClick={() => triggerAttack(atk.id)}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xs border border-[#ff003c]/40 bg-[#ff003c]/5 text-xs font-mono-tech text-[#ff8aa3] hover:bg-[#ff003c]/15 transition-colors cursor-pointer"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    <span>{atk.name}</span>
                    {atk.epCost > 0 && (
                      <span className="text-[10px] text-[#00f0ff]">
                        {atk.epCost} PE
                      </span>
                    )}
                  </button>
                ))}

                {activeModeImplants.length === 0 &&
                  pinnedAbilities.length === 0 &&
                  pinnedQuickhacks.length === 0 &&
                  pinnedAttacks.length === 0 && (
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-mono-tech py-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>
                        Nenhum atalho fixado ainda. Use o ícone de pin nas abas de Habilidades, Ataques ou Quickhacks.
                      </span>
                    </div>
                  )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
