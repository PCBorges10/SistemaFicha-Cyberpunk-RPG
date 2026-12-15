"use client";

import React from "react";
import { Cpu, Minus, Plus, Sliders } from "lucide-react";
import { useSheet } from "@/context/SheetContext";
import { ATTRIBUTE_KEYS, formatSignedNumber } from "@/lib/sheet/calculations";
import { ATTRIBUTE_META } from "@/lib/sheet/defaultData";
import { SectionHeader } from "@/components/ui/CyberUi";

export function AttributesTab() {
  const { activeCharacter, derived, updateAttribute } = useSheet();

  return (
    <div className="space-y-6">
      <SectionHeader
        tag="Módulo 02 // Núcleo Biométrico"
        title="Atributos Principais"
        subtitle="Os valores base nunca são sobrescritos por modificadores. Bônus de implantes ativos são recalculados automaticamente."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {ATTRIBUTE_KEYS.map((key) => {
          const meta = ATTRIBUTE_META[key];
          const source = activeCharacter.attributes[key];
          const stat = derived.attributes[key];

          return (
            <div
              key={key}
              className="cyber-panel rounded-sm p-5 flex flex-col justify-between space-y-4 border-t-2"
              style={{ borderTopColor: meta.accent }}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="text-[11px] font-mono-tech font-bold px-2 py-0.5 rounded-xs"
                      style={{
                        color: meta.accent,
                        backgroundColor: `${meta.accent}18`,
                        border: `1px solid ${meta.accent}44`,
                      }}
                    >
                      {meta.short}
                    </span>
                    <h3 className="text-lg font-bold uppercase tracking-wide text-white">
                      {meta.label}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    {meta.description}
                  </p>
                </div>

                {/* Final Computed Value */}
                <div className="shrink-0 text-right bg-[#090b10] border border-[#2d3343] px-3.5 py-2 rounded-sm min-w-[78px]">
                  <div className="text-[9px] font-mono-tech uppercase tracking-widest text-slate-500">
                    FINAL
                  </div>
                  <div
                    className="text-3xl font-mono-tech font-extrabold leading-none mt-1"
                    style={{ color: meta.accent }}
                  >
                    {stat.final}
                  </div>
                </div>
              </div>

              {/* 4 Distinct Calculation Components */}
              <div className="grid grid-cols-2 gap-2.5">
                {/* 1. Base Value */}
                <div className="p-3 rounded-sm bg-[#090b10] border border-[#252a36]">
                  <div className="text-[10px] font-mono-tech uppercase text-slate-400 mb-2">
                    1. Valor Base
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateAttribute(key, { base: source.base - 1 })
                      }
                      className="w-7 h-7 flex items-center justify-center rounded-xs border border-[#363d4f] text-slate-300 hover:border-[#fcee0a] hover:text-[#fcee0a] cursor-pointer"
                      aria-label={`Diminuir base de ${meta.label}`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      value={source.base}
                      onChange={(e) =>
                        updateAttribute(key, {
                          base: parseInt(e.target.value, 10) || 0,
                        })
                      }
                      className="w-full text-center bg-[#121620] border border-[#2a303f] rounded-xs py-1 font-mono-tech font-bold text-white text-sm focus:border-[#fcee0a] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateAttribute(key, { base: source.base + 1 })
                      }
                      className="w-7 h-7 flex items-center justify-center rounded-xs border border-[#363d4f] text-slate-300 hover:border-[#fcee0a] hover:text-[#fcee0a] cursor-pointer"
                      aria-label={`Aumentar base de ${meta.label}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* 2. Implant Bonuses (Read-only derived) */}
                <div className="p-3 rounded-sm bg-[#090b10] border border-[#252a36]">
                  <div className="text-[10px] font-mono-tech uppercase text-slate-400 mb-2 flex items-center gap-1">
                    <Cpu className="w-3 h-3 text-[#00f0ff]" />
                    2. Implantes
                  </div>
                  <div
                    className={`text-xl font-mono-tech font-bold text-center py-0.5 ${
                      stat.implantBonus > 0
                        ? "text-[#00f0ff]"
                        : stat.implantBonus < 0
                        ? "text-[#ff003c]"
                        : "text-slate-500"
                    }`}
                  >
                    {formatSignedNumber(stat.implantBonus)}
                  </div>
                </div>

                {/* 3. Other Modifiers */}
                <div className="p-3 rounded-sm bg-[#090b10] border border-[#252a36]">
                  <div className="text-[10px] font-mono-tech uppercase text-slate-400 mb-2 flex items-center gap-1">
                    <Sliders className="w-3 h-3 text-[#fcee0a]" />
                    3. Outros Mods
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateAttribute(key, {
                          otherModifier: source.otherModifier - 1,
                        })
                      }
                      className="w-7 h-7 flex items-center justify-center rounded-xs border border-[#363d4f] text-slate-300 hover:border-[#fcee0a] hover:text-[#fcee0a] cursor-pointer"
                      aria-label={`Diminuir modificador de ${meta.label}`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      value={source.otherModifier}
                      onChange={(e) =>
                        updateAttribute(key, {
                          otherModifier: parseInt(e.target.value, 10) || 0,
                        })
                      }
                      className="w-full text-center bg-[#121620] border border-[#2a303f] rounded-xs py-1 font-mono-tech font-bold text-[#fcee0a] text-sm focus:border-[#fcee0a] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateAttribute(key, {
                          otherModifier: source.otherModifier + 1,
                        })
                      }
                      className="w-7 h-7 flex items-center justify-center rounded-xs border border-[#363d4f] text-slate-300 hover:border-[#fcee0a] hover:text-[#fcee0a] cursor-pointer"
                      aria-label={`Aumentar modificador de ${meta.label}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* 4. Formula Summary */}
                <div className="p-3 rounded-sm bg-[#11141c] border border-[#2d3343] flex flex-col justify-between">
                  <div className="text-[10px] font-mono-tech uppercase text-slate-400">
                    4. Valor Final
                  </div>
                  <div className="text-xs font-mono-tech text-slate-300 mt-1">
                    {stat.base} {formatSignedNumber(stat.implantBonus)}{" "}
                    {formatSignedNumber(stat.otherModifiers)} ={" "}
                    <strong className="text-white text-sm">{stat.final}</strong>
                  </div>
                </div>
              </div>

              {/* Implant Breakdown Chips */}
              {stat.implantBreakdown.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {stat.implantBreakdown.map((item, idx) => (
                    <span
                      key={`${item.sourceId}-${idx}`}
                      className={`text-[10px] font-mono-tech px-2 py-0.5 rounded-xs border ${
                        item.value >= 0
                          ? "border-[#00f0ff]/40 bg-[#00f0ff]/10 text-[#67e8f9]"
                          : "border-[#ff003c]/40 bg-[#ff003c]/10 text-[#ff8aa3]"
                      }`}
                    >
                      {item.sourceName}: {formatSignedNumber(item.value)}
                    </span>
                  ))}
                </div>
              )}

              {/* Optional Attribute Notes */}
              <div>
                <input
                  type="text"
                  value={source.notes ?? ""}
                  onChange={(e) =>
                    updateAttribute(key, { notes: e.target.value })
                  }
                  placeholder="Notas ou observações de modificadores..."
                  className="w-full bg-[#090b10] border border-[#252a36] focus:border-[#fcee0a] focus:outline-none rounded-xs px-2.5 py-1.5 text-xs text-slate-300 placeholder:text-slate-600"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
