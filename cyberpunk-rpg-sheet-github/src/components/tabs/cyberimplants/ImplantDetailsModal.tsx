"use client";

import React from "react";
import { AlertTriangle, Cpu, ShieldAlert, Sparkles, Zap } from "lucide-react";
import { AttributeKey, Cyberimplant, ImplantModifier } from "@/types/rpg";
import { useSheet } from "@/context/SheetContext";
import { ATTRIBUTE_LABELS_PT, formatSignedNumber } from "@/lib/calculations";
import { IMPLANT_CATEGORY_META } from "@/lib/defaultData";
import { DynamicIcon, formatEddies } from "@/lib/icons";
import { CyberModal } from "@/components/ui/CyberUi";

export function ImplantDetailsModal({
  implant,
  onClose,
}: {
  implant: Cyberimplant | null;
  onClose: () => void;
}) {
  const { activeCharacter } = useSheet();

  if (!implant) return null;

  const formatMod = (mod: ImplantModifier, isPenalty: boolean) => {
    const val = isPenalty && mod.value > 0 ? -mod.value : mod.value;
    const sign = formatSignedNumber(val);
    switch (mod.targetType) {
      case "attribute":
        return `${sign} ${ATTRIBUTE_LABELS_PT[mod.targetKey as AttributeKey] ?? mod.targetKey}`;
      case "skill": {
        const sk = activeCharacter.skills.find((s) => s.id === mod.targetKey);
        return `${sign} ${sk?.name ?? "Perícia"}`;
      }
      case "max_hp":
        return `${sign} PV Máximo`;
      case "max_ep":
        return `${sign} PE Máximo`;
      case "defense":
        return `${sign} Defesa`;
      case "max_capacity":
        return `${sign} Capacidade Cibernética`;
      case "custom":
        return mod.label
          ? `${val !== 0 ? `${sign} ` : ""}${mod.label}`
          : `${sign} Especial`;
    }
  };

  return (
    <CyberModal
      open={Boolean(implant)}
      onClose={onClose}
      title={implant.name}
      subtitle={`${IMPLANT_CATEGORY_META[implant.category].label} • ${implant.rarity}`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Header Summary */}
        <div className="flex flex-col sm:flex-row gap-4 items-start">
          <div className="w-20 h-20 rounded-sm bg-[#090b10] border border-[#2d3343] overflow-hidden shrink-0 flex items-center justify-center text-[#00f0ff]">
            {implant.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={implant.imageUrl}
                alt={implant.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <DynamicIcon name={implant.icon} className="w-9 h-9" />
            )}
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap gap-2 text-[11px] font-mono-tech">
              <span
                className={`px-2 py-0.5 rounded-xs border ${
                  implant.installed
                    ? "border-[#22c55e]/50 bg-[#22c55e]/10 text-[#86efac]"
                    : "border-slate-600 bg-slate-800/50 text-slate-300"
                }`}
              >
                {implant.installed ? "INSTALADO" : "ARMAZENADO"}
              </span>
              <span
                className={`px-2 py-0.5 rounded-xs border ${
                  implant.activationMode === "active"
                    ? "border-[#fcee0a]/50 bg-[#fcee0a]/10 text-[#fcee0a]"
                    : "border-[#00f0ff]/50 bg-[#00f0ff]/10 text-[#00f0ff]"
                }`}
              >
                {implant.activationMode === "active"
                  ? `ATIVO (${implant.epCost} PE)`
                  : "PASSIVO"}
              </span>
              <span className="px-2 py-0.5 rounded-xs border border-[#363d4f] bg-[#10131b] text-slate-200">
                {implant.capacityCost} CAPACIDADE
              </span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {implant.description || "Sem descrição detalhada."}
            </p>
          </div>
        </div>

        {/* Economics & Specs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-[#090b10] border border-[#252a36] p-3 rounded-sm font-mono-tech text-xs">
          <div>
            <span className="text-[10px] text-slate-500 block">COMPRA</span>
            <span className="text-[#fcee0a] font-bold">
              {formatEddies(implant.purchaseCost)}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 block">INSTALAÇÃO</span>
            <span className="text-slate-200">
              {formatEddies(implant.installCost)}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 block">REMOÇÃO</span>
            <span className="text-slate-200">
              {formatEddies(implant.removalCost)}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 block">PESO</span>
            <span className="text-slate-200">{implant.weight} kg</span>
          </div>
        </div>

        {/* Active Mode Specs */}
        {implant.activationMode === "active" && (
          <div className="p-3.5 rounded-sm bg-[#16150a] border border-[#fcee0a]/35 space-y-2">
            <div className="text-xs font-mono-tech uppercase font-bold text-[#fcee0a] flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" /> Parâmetros de Ativação
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs font-mono-tech">
              <div>
                <span className="text-[10px] text-slate-500 block">CUSTO</span>
                <span className="text-[#00f0ff] font-bold">
                  {implant.epCost} PE
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">DURAÇÃO</span>
                <span className="text-slate-200">{implant.duration || "—"}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">RECARGA</span>
                <span className="text-slate-200">{implant.cooldown || "—"}</span>
              </div>
            </div>
            {implant.activeEffects && (
              <p className="text-xs text-slate-200 pt-1">
                {implant.activeEffects}
              </p>
            )}
          </div>
        )}

        {/* Bonuses & Penalties */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-sm bg-[#090b10] border border-[#00f0ff]/30 space-y-2">
            <div className="text-xs font-mono-tech uppercase font-bold text-[#00f0ff] flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" /> Bônus Estruturados
            </div>
            {implant.bonuses.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhum bônus numérico.</p>
            ) : (
              <ul className="space-y-1">
                {implant.bonuses.map((b) => (
                  <li
                    key={b.id}
                    className="text-xs font-mono-tech text-[#67e8f9]"
                  >
                    • {formatMod(b, false)}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="p-3.5 rounded-sm bg-[#090b10] border border-[#ff003c]/30 space-y-2">
            <div className="text-xs font-mono-tech uppercase font-bold text-[#ff8aa3] flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5" /> Penalidades Numéricas
            </div>
            {implant.penalties.length === 0 ? (
              <p className="text-xs text-slate-500">
                Nenhuma penalidade numérica.
              </p>
            ) : (
              <ul className="space-y-1">
                {implant.penalties.map((p) => (
                  <li
                    key={p.id}
                    className="text-xs font-mono-tech text-[#ff8aa3]"
                  >
                    • {formatMod(p, true)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {implant.specialEffects && (
          <div className="p-3 rounded-sm bg-[#10131b] border-l-2 border-[#fcee0a] text-xs text-slate-200">
            <div className="text-[10px] font-mono-tech uppercase text-[#fcee0a] flex items-center gap-1 mb-1">
              <Sparkles className="w-3 h-3" /> Efeitos Especiais
            </div>
            {implant.specialEffects}
          </div>
        )}

        {implant.sideEffectsText && (
          <div className="p-3 rounded-sm bg-[#ff003c]/10 border border-[#ff003c]/30 text-xs text-[#ff8aa3] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="text-[10px] font-mono-tech uppercase font-bold mb-0.5">
                Efeitos Colaterais & Instabilidades
              </div>
              {implant.sideEffectsText}
            </div>
          </div>
        )}

        {implant.requirements && (
          <div className="text-xs font-mono-tech text-slate-400">
            <strong className="text-slate-500 uppercase">Requisitos:</strong>{" "}
            {implant.requirements}
          </div>
        )}
      </div>
    </CyberModal>
  );
}
