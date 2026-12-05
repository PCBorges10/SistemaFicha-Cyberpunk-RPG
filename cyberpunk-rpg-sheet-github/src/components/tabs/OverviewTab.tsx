"use client";

import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  Backpack,
  Cpu,
  Flame,
  Heart,
  Power,
  Shield,
  User,
  Zap,
  Coins,
} from "lucide-react";
import { useSheet } from "@/context/SheetContext";
import {
  ATTRIBUTE_KEYS,
  formatSignedNumber,
  isImplantApplyingEffects,
} from "@/lib/calculations";
import {
  ATTRIBUTE_META,
  IMPLANT_CATEGORY_META,
  INVENTORY_CATEGORY_LABELS,
} from "@/lib/defaultData";
import { DynamicIcon, formatEddies } from "@/lib/icons";
import { ProgressBar } from "@/components/ui/CyberUi";

export function OverviewTab() {
  const {
    activeCharacter,
    derived,
    setActiveTab,
    toggleCondition,
    activateImplant,
    deactivateImplant,
  } = useSheet();

  const { identity } = activeCharacter;
  const activeConditions = activeCharacter.conditions.filter((c) => c.active);
  const installedImplants = activeCharacter.implants.filter((i) => i.installed);
  const equippedGear = activeCharacter.inventory.filter((i) => i.equipped);

  return (
    <div className="space-y-6">
      {/* Top Hero Dossier Banner */}
      <div className="cyber-panel rounded-sm p-5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-44 h-44 bg-[#fcee0a]/5 blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row gap-5 items-start md:items-center">
          {/* Portrait */}
          <button
            type="button"
            onClick={() => setActiveTab("identity")}
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-sm border-2 border-[#fcee0a]/60 bg-[#0c0e14] overflow-hidden shrink-0 flex items-center justify-center group relative cursor-pointer"
            title="Clique para editar identidade e foto"
          >
            {identity.portrait ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={identity.portrait}
                alt={identity.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-500 group-hover:text-[#fcee0a] transition-colors">
                <User className="w-9 h-9" />
                <span className="text-[10px] font-mono-tech mt-1 uppercase">
                  Sem Foto
                </span>
              </div>
            )}
          </button>

          {/* Identity Summary */}
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono-tech uppercase tracking-[0.2em] px-2 py-0.5 bg-[#fcee0a] text-black font-bold">
                DOSSIÊ ATIVO
              </span>
              {identity.streetName && (
                <span className="text-xs font-mono-tech uppercase px-2 py-0.5 border border-[#00f0ff]/40 bg-[#00f0ff]/10 text-[#00f0ff]">
                  CODINOME // {identity.streetName}
                </span>
              )}
              {identity.age && (
                <span className="text-xs font-mono-tech text-slate-400">
                  {identity.age} anos
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white uppercase">
              {identity.name || "Personagem Sem Nome"}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
              <span>
                <strong className="text-slate-500 font-mono-tech uppercase">
                  Ocupação:
                </strong>{" "}
                {identity.occupation || "—"}
              </span>
              <span>
                <strong className="text-slate-500 font-mono-tech uppercase">
                  Facção:
                </strong>{" "}
                {identity.faction || "—"}
              </span>
              <span>
                <strong className="text-slate-500 font-mono-tech uppercase">
                  Origem:
                </strong>{" "}
                {identity.origin || "—"}
              </span>
            </div>
          </div>

          {/* Executive Key Numbers */}
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 gap-2.5 w-full md:w-auto shrink-0">
            <div className="px-3.5 py-2.5 rounded-sm bg-[#090b10] border border-[#252a36] min-w-[125px]">
              <div className="flex items-center justify-between text-[10px] font-mono-tech text-slate-400 uppercase">
                <span>Defesa</span>
                <Shield className="w-3.5 h-3.5 text-[#fcee0a]" />
              </div>
              <div className="text-2xl font-mono-tech font-bold text-[#fcee0a] mt-0.5">
                {derived.defense.final}
              </div>
            </div>

            <div className="px-3.5 py-2.5 rounded-sm bg-[#090b10] border border-[#252a36] min-w-[125px]">
              <div className="flex items-center justify-between text-[10px] font-mono-tech text-slate-400 uppercase">
                <span>Eddies</span>
                <Coins className="w-3.5 h-3.5 text-[#fcee0a]" />
              </div>
              <div className="text-lg font-mono-tech font-bold text-white mt-1 truncate">
                {formatEddies(activeCharacter.eddies)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Vital Telemetry Row: HP, EP, Capacity, Overload */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div
          onClick={() => setActiveTab("status")}
          className="cyber-panel cyber-panel-hover p-4 rounded-sm cursor-pointer space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono-tech uppercase text-slate-400 flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-[#ff003c]" /> Pontos de Vida (PV)
            </span>
            <span className="font-mono-tech text-lg font-bold text-white">
              {activeCharacter.hp.current}
              <span className="text-slate-500 text-sm">
                /{derived.maxHp.final}
              </span>
            </span>
          </div>
          <ProgressBar
            value={activeCharacter.hp.current}
            max={derived.maxHp.final}
            color="#ff003c"
          />
          <div className="text-[11px] font-mono-tech text-slate-500 flex justify-between">
            <span>Base: {derived.maxHp.base}</span>
            <span>
              Implantes: {formatSignedNumber(derived.maxHp.implantBonus)}
            </span>
          </div>
        </div>

        <div
          onClick={() => setActiveTab("status")}
          className="cyber-panel cyber-panel-hover p-4 rounded-sm cursor-pointer space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono-tech uppercase text-slate-400 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#00f0ff]" /> Energia (PE)
            </span>
            <span className="font-mono-tech text-lg font-bold text-white">
              {activeCharacter.ep.current}
              <span className="text-slate-500 text-sm">
                /{derived.maxEp.final}
              </span>
            </span>
          </div>
          <ProgressBar
            value={activeCharacter.ep.current}
            max={derived.maxEp.final}
            color="#00f0ff"
          />
          <div className="text-[11px] font-mono-tech text-slate-500 flex justify-between">
            <span>Base: {derived.maxEp.base}</span>
            <span>
              Implantes: {formatSignedNumber(derived.maxEp.implantBonus)}
            </span>
          </div>
        </div>

        <div
          onClick={() => setActiveTab("cyberimplants")}
          className="cyber-panel cyber-panel-hover p-4 rounded-sm cursor-pointer space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono-tech uppercase text-slate-400 flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-[#fcee0a]" /> Cap. Cibernética
            </span>
            <span className="font-mono-tech text-lg font-bold text-white">
              {derived.cybernetics.usedCapacity}
              <span className="text-slate-500 text-sm">
                /{derived.cybernetics.effectiveMaxCapacity}
              </span>
            </span>
          </div>
          <ProgressBar
            value={derived.cybernetics.usedCapacity}
            max={derived.cybernetics.effectiveMaxCapacity}
            color={
              derived.cybernetics.occupancyPercent >= 90 ? "#ff003c" : "#fcee0a"
            }
          />
          <div className="text-[11px] font-mono-tech text-slate-500 flex justify-between">
            <span>Instalados: {derived.cybernetics.installedCount}</span>
            <span>Livre: {derived.cybernetics.availableCapacity}</span>
          </div>
        </div>

        <div
          onClick={() => setActiveTab("cyberimplants")}
          className="cyber-panel cyber-panel-hover p-4 rounded-sm cursor-pointer space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono-tech uppercase text-slate-400 flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-orange-400" /> Sobrecarga
            </span>
            <span className="font-mono-tech text-lg font-bold text-white">
              {derived.overload.current}
              <span className="text-slate-500 text-sm">
                /{derived.overload.limit}
              </span>
            </span>
          </div>
          <ProgressBar
            value={derived.overload.current}
            max={derived.overload.limit}
            color={
              derived.overload.highestSeverity === "critical"
                ? "#ff003c"
                : derived.overload.highestSeverity === "danger"
                ? "#fb923c"
                : "#fcee0a"
            }
          />
          <div className="text-[11px] font-mono-tech text-slate-500 flex justify-between">
            <span>
              Alertas ativos: {derived.overload.triggeredThresholds.length}
            </span>
            <span className="uppercase">{derived.overload.highestSeverity}</span>
          </div>
        </div>
      </div>

      {/* 5 Core Attributes Strip */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-mono-tech uppercase tracking-[0.2em] text-[#fcee0a]">
            // Atributos Principais
          </h2>
          <button
            type="button"
            onClick={() => setActiveTab("attributes")}
            className="text-xs font-mono-tech text-slate-400 hover:text-[#fcee0a] flex items-center gap-1 cursor-pointer"
          >
            Editar Atributos <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {ATTRIBUTE_KEYS.map((key) => {
            const meta = ATTRIBUTE_META[key];
            const stat = derived.attributes[key];
            return (
              <div
                key={key}
                onClick={() => setActiveTab("attributes")}
                className="cyber-panel cyber-panel-hover p-4 rounded-sm cursor-pointer flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-200">
                    {meta.label}
                  </span>
                  <span
                    className="text-[10px] font-mono-tech font-bold px-1.5 py-0.5 rounded-xs"
                    style={{
                      color: meta.accent,
                      backgroundColor: `${meta.accent}18`,
                      border: `1px solid ${meta.accent}44`,
                    }}
                  >
                    {meta.short}
                  </span>
                </div>
                <div className="my-3 text-4xl font-mono-tech font-extrabold text-white">
                  {stat.final}
                </div>
                <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[10px] font-mono-tech text-slate-400 border-t border-[#252a36] pt-2">
                  <span>Base {stat.base}</span>
                  {stat.implantBonus !== 0 && (
                    <span
                      className={
                        stat.implantBonus > 0
                          ? "text-[#00f0ff]"
                          : "text-[#ff003c]"
                      }
                    >
                      Imp {formatSignedNumber(stat.implantBonus)}
                    </span>
                  )}
                  {stat.otherModifiers !== 0 && (
                    <span className="text-[#fcee0a]">
                      Mod {formatSignedNumber(stat.otherModifiers)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom 3-column Summary: Active Conditions, Installed Implants, Equipped Gear */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Active Conditions */}
        <div className="cyber-panel p-4 rounded-sm flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-[#252a36]">
            <h3 className="text-xs font-mono-tech uppercase tracking-wider text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#ff003c]" />
              Condições Ativas ({activeConditions.length})
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab("status")}
              className="text-[11px] font-mono-tech text-slate-400 hover:text-[#fcee0a] cursor-pointer"
            >
              Gerenciar
            </button>
          </div>

          <div className="mt-3 space-y-2 flex-1">
            {activeConditions.length === 0 ? (
              <p className="text-xs text-slate-500 font-mono-tech py-4 text-center">
                Nenhuma condição negativa ou estado temporário ativo.
              </p>
            ) : (
              activeConditions.map((cond) => {
                const badgeStyle =
                  cond.severity === "critical"
                    ? "border-[#ff003c]/60 bg-[#ff003c]/10 text-[#ff8aa3]"
                    : cond.severity === "warning"
                    ? "border-[#fcee0a]/50 bg-[#fcee0a]/10 text-[#fcee0a]"
                    : "border-[#00f0ff]/40 bg-[#00f0ff]/10 text-[#67e8f9]";
                return (
                  <div
                    key={cond.id}
                    className={`p-2.5 rounded-sm border ${badgeStyle}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">{cond.name}</span>
                      <button
                        type="button"
                        onClick={() => toggleCondition(cond.id)}
                        className="text-[10px] font-mono-tech underline opacity-75 hover:opacity-100 cursor-pointer"
                      >
                        Desativar
                      </button>
                    </div>
                    {cond.description && (
                      <p className="text-[11px] text-slate-300 mt-1">
                        {cond.description}
                      </p>
                    )}
                    {cond.duration && (
                      <div className="text-[10px] font-mono-tech text-slate-400 mt-1">
                        Duração: {cond.duration}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Installed Cyberimplants */}
        <div className="cyber-panel p-4 rounded-sm flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-[#252a36]">
            <h3 className="text-xs font-mono-tech uppercase tracking-wider text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#00f0ff]" />
              Ciberimplantes Instalados ({installedImplants.length})
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab("cyberimplants")}
              className="text-[11px] font-mono-tech text-slate-400 hover:text-[#fcee0a] cursor-pointer"
            >
              Ver Todos
            </button>
          </div>

          <div className="mt-3 space-y-2 flex-1">
            {installedImplants.length === 0 ? (
              <p className="text-xs text-slate-500 font-mono-tech py-4 text-center">
                Nenhum implante instalado no momento.
              </p>
            ) : (
              installedImplants.map((imp) => {
                const applying = isImplantApplyingEffects(imp);
                return (
                  <div
                    key={imp.id}
                    className="p-2.5 rounded-sm bg-[#0c0e14] border border-[#252a36] flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`p-2 rounded-xs border ${
                          applying
                            ? "border-[#00f0ff]/50 bg-[#00f0ff]/10 text-[#00f0ff]"
                            : "border-[#2a303f] bg-[#141720] text-slate-500"
                        }`}
                      >
                        <DynamicIcon name={imp.icon} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {imp.name}
                        </div>
                        <div className="text-[10px] font-mono-tech text-slate-400 flex items-center gap-2">
                          <span>{IMPLANT_CATEGORY_META[imp.category].short}</span>
                          <span>•</span>
                          <span>{imp.capacityCost} CAP</span>
                          <span>•</span>
                          <span
                            className={
                              imp.activationMode === "active"
                                ? "text-[#fcee0a]"
                                : "text-[#00f0ff]"
                            }
                          >
                            {imp.activationMode === "active"
                              ? imp.isActive
                                ? "ATIVO"
                                : `ATIVO (${imp.epCost} PE)`
                              : imp.enabled
                              ? "PASSIVO"
                              : "SUSPENSO"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {imp.activationMode === "active" && (
                      <button
                        type="button"
                        onClick={() =>
                          imp.isActive
                            ? deactivateImplant(imp.id)
                            : activateImplant(imp.id)
                        }
                        className={`shrink-0 px-2 py-1 rounded-xs text-[10px] font-mono-tech font-bold uppercase flex items-center gap-1 cursor-pointer transition-colors ${
                          imp.isActive
                            ? "bg-[#fcee0a] text-black"
                            : "border border-[#fcee0a]/50 text-[#fcee0a] hover:bg-[#fcee0a]/10"
                        }`}
                      >
                        <Power className="w-3 h-3" />
                        {imp.isActive ? "Desligar" : "Ativar"}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Equipped Gear */}
        <div className="cyber-panel p-4 rounded-sm flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-[#252a36]">
            <h3 className="text-xs font-mono-tech uppercase tracking-wider text-white flex items-center gap-2">
              <Backpack className="w-4 h-4 text-[#fcee0a]" />
              Equipamento Ativo ({equippedGear.length})
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab("inventory")}
              className="text-[11px] font-mono-tech text-slate-400 hover:text-[#fcee0a] cursor-pointer"
            >
              Inventário
            </button>
          </div>

          <div className="mt-3 space-y-2 flex-1">
            {equippedGear.length === 0 ? (
              <p className="text-xs text-slate-500 font-mono-tech py-4 text-center">
                Nenhum equipamento marcado como equipado.
              </p>
            ) : (
              equippedGear.map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-sm bg-[#0c0e14] border border-[#252a36] flex items-center gap-2.5"
                >
                  <div className="p-2 rounded-xs bg-[#141720] border border-[#2a303f] text-[#fcee0a]">
                    <DynamicIcon name={item.icon} className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white truncate">
                        {item.name}
                      </span>
                      <span className="text-[10px] font-mono-tech text-slate-400 shrink-0">
                        x{item.quantity}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono-tech text-slate-400 truncate">
                      {INVENTORY_CATEGORY_LABELS[item.category]}
                      {item.specialEffects ? ` • ${item.specialEffects}` : ""}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
