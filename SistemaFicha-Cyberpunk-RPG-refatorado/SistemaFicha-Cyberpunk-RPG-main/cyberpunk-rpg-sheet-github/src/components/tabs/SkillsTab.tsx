"use client";

import React, { useMemo, useState } from "react";
import { Cpu, Plus, Search, Trash2 } from "lucide-react";
import { AttributeKey, Skill, SkillCategory } from "@/types/rpg";
import { useSheet } from "@/context/SheetContext";
import { ATTRIBUTE_KEYS, formatSignedNumber } from "@/lib/sheet/calculations";
import { ATTRIBUTE_META, SKILL_CATEGORY_META } from "@/lib/sheet/defaultData";
import {
  ConfirmModal,
  CyberModal,
  INPUT_CLASS,
  LABEL_CLASS,
  SectionHeader,
} from "@/components/ui/CyberUi";

const CATEGORIES: SkillCategory[] = [
  "combat",
  "technology",
  "physical",
  "social",
  "knowledge",
];

export function SkillsTab() {
  const { activeCharacter, derived, updateSkill, addSkill, deleteSkill } =
    useSheet();

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    SkillCategory | "all"
  >("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Skill | null>(null);

  const [newSkill, setNewSkill] = useState<{
    name: string;
    category: SkillCategory;
    linkedAttribute: AttributeKey;
    baseRank: number;
    otherModifier: number;
    notes: string;
  }>({
    name: "",
    category: "combat",
    linkedAttribute: "reflexes",
    baseRank: 0,
    otherModifier: 0,
    notes: "",
  });

  const filteredSkills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeCharacter.skills.filter((sk) => {
      if (selectedCategory !== "all" && sk.category !== selectedCategory) {
        return false;
      }
      if (q && !sk.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [activeCharacter.skills, search, selectedCategory]);

  const groupedSkills = useMemo(() => {
    const map: Record<SkillCategory, Skill[]> = {
      combat: [],
      technology: [],
      physical: [],
      social: [],
      knowledge: [],
    };
    for (const sk of filteredSkills) {
      map[sk.category].push(sk);
    }
    return map;
  }, [filteredSkills]);

  const handleCreateSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkill.name.trim()) return;
    addSkill({
      name: newSkill.name.trim(),
      category: newSkill.category,
      linkedAttribute: newSkill.linkedAttribute,
      baseRank: Number(newSkill.baseRank) || 0,
      otherModifier: Number(newSkill.otherModifier) || 0,
      notes: newSkill.notes.trim(),
    });
    setNewSkill({
      name: "",
      category: "combat",
      linkedAttribute: "reflexes",
      baseRank: 0,
      otherModifier: 0,
      notes: "",
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        tag="Módulo 04 // Especializações"
        title="Perícias"
        subtitle="Total Efetivo = Atributo Vinculado (Final) + Graduação Base + Bônus de Implantes + Outros Modificadores."
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-[#fcee0a] text-black font-mono-tech text-xs font-bold uppercase hover:bg-[#e8db05] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nova Perícia Customizada
          </button>
        }
      />

      {/* Search & Category Filter */}
      <div className="space-y-3">
        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar perícia pelo nome..."
            className={`${INPUT_CLASS} pl-9`}
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`px-3 py-1.5 rounded-xs text-xs font-mono-tech uppercase border transition-colors cursor-pointer ${
              selectedCategory === "all"
                ? "bg-[#fcee0a] text-black border-[#fcee0a] font-bold"
                : "bg-[#10131b] text-slate-300 border-[#252a36] hover:border-slate-500"
            }`}
          >
            Todas ({activeCharacter.skills.length})
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xs text-xs font-mono-tech uppercase border transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? "bg-[#fcee0a] text-black border-[#fcee0a] font-bold"
                  : "bg-[#10131b] text-slate-300 border-[#252a36] hover:border-slate-500"
              }`}
            >
              {SKILL_CATEGORY_META[cat].label}
            </button>
          ))}
        </div>
      </div>

      {/* Categorized Skill Panels */}
      <div className="space-y-5">
        {CATEGORIES.map((cat) => {
          const items = groupedSkills[cat];
          if (items.length === 0) return null;
          const meta = SKILL_CATEGORY_META[cat];

          return (
            <div key={cat} className="cyber-panel rounded-sm overflow-hidden">
              <div className="px-4 py-3 bg-[#11141c] border-b border-[#252a36] flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#fcee0a]">
                    {meta.label}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {meta.description}
                  </p>
                </div>
                <span className="text-[11px] font-mono-tech text-slate-500">
                  {items.length} perícias
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#222733] text-[10px] font-mono-tech uppercase text-slate-500 bg-[#0b0d13]">
                      <th className="py-2.5 px-4">Perícia</th>
                      <th className="py-2.5 px-3">Atributo</th>
                      <th className="py-2.5 px-3 text-center">Base</th>
                      <th className="py-2.5 px-3 text-center">Implantes</th>
                      <th className="py-2.5 px-3 text-center">Outros</th>
                      <th className="py-2.5 px-4 text-right">Total Efetivo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1c202b]">
                    {items.map((sk) => {
                      const d = derived.skills[sk.id];
                      const attrMeta = ATTRIBUTE_META[sk.linkedAttribute];
                      return (
                        <tr
                          key={sk.id}
                          className="hover:bg-white/[0.025] transition-colors"
                        >
                          <td className="py-2.5 px-4">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-slate-100">
                                {sk.name}
                              </span>
                              {sk.isCustom && (
                                <span className="text-[9px] font-mono-tech px-1.5 py-0.5 rounded-xs bg-[#00f0ff]/10 text-[#00f0ff] border border-[#00f0ff]/30">
                                  CUSTOM
                                </span>
                              )}
                              {sk.isCustom && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(sk)}
                                  className="text-slate-500 hover:text-[#ff003c] cursor-pointer"
                                  title="Excluir perícia customizada"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                            {d && d.implantBreakdown.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {d.implantBreakdown.map((b, idx) => (
                                  <span
                                    key={`${b.sourceId}-${idx}`}
                                    className={`text-[10px] font-mono-tech inline-flex items-center gap-1 px-1.5 py-0.2 rounded-xs ${
                                      b.value >= 0
                                        ? "bg-[#00f0ff]/10 text-[#67e8f9]"
                                        : "bg-[#ff003c]/10 text-[#ff8aa3]"
                                    }`}
                                  >
                                    <Cpu className="w-2.5 h-2.5" />
                                    {b.sourceName}: {formatSignedNumber(b.value)}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>

                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-1.5">
                              <select
                                value={sk.linkedAttribute}
                                onChange={(e) =>
                                  updateSkill(sk.id, {
                                    linkedAttribute: e.target
                                      .value as AttributeKey,
                                  })
                                }
                                className="bg-[#090b10] border border-[#2a303f] rounded-xs px-2 py-1 text-xs font-mono-tech text-slate-200 focus:border-[#fcee0a] focus:outline-none"
                              >
                                {ATTRIBUTE_KEYS.map((ak) => (
                                  <option key={ak} value={ak}>
                                    {ATTRIBUTE_META[ak].short}
                                  </option>
                                ))}
                              </select>
                              <span
                                className="text-xs font-mono-tech font-bold"
                                style={{ color: attrMeta.accent }}
                              >
                                ({d?.linkedAttributeFinal ?? 0})
                              </span>
                            </div>
                          </td>

                          <td className="py-2.5 px-3 text-center">
                            <input
                              type="number"
                              value={sk.baseRank}
                              onChange={(e) =>
                                updateSkill(sk.id, {
                                  baseRank: parseInt(e.target.value, 10) || 0,
                                })
                              }
                              className="w-16 text-center bg-[#090b10] border border-[#2a303f] rounded-xs py-1 font-mono-tech text-sm font-bold text-white focus:border-[#fcee0a] focus:outline-none"
                            />
                          </td>

                          <td className="py-2.5 px-3 text-center font-mono-tech text-sm font-bold">
                            <span
                              className={
                                (d?.implantBonus ?? 0) > 0
                                  ? "text-[#00f0ff]"
                                  : (d?.implantBonus ?? 0) < 0
                                  ? "text-[#ff003c]"
                                  : "text-slate-600"
                              }
                            >
                              {formatSignedNumber(d?.implantBonus ?? 0)}
                            </span>
                          </td>

                          <td className="py-2.5 px-3 text-center">
                            <input
                              type="number"
                              value={sk.otherModifier}
                              onChange={(e) =>
                                updateSkill(sk.id, {
                                  otherModifier:
                                    parseInt(e.target.value, 10) || 0,
                                })
                              }
                              className="w-16 text-center bg-[#090b10] border border-[#2a303f] rounded-xs py-1 font-mono-tech text-sm text-[#fcee0a] focus:border-[#fcee0a] focus:outline-none"
                            />
                          </td>

                          <td className="py-2.5 px-4 text-right">
                            <span className="inline-block min-w-[44px] text-center px-2.5 py-1 rounded-xs bg-[#fcee0a]/10 border border-[#fcee0a]/40 font-mono-tech font-extrabold text-base text-[#fcee0a]">
                              {formatSignedNumber(d?.total ?? 0)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Custom Skill Modal */}
      <CyberModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Nova Perícia Customizada"
        subtitle="Crie qualquer perícia adicional exigida pelo seu sistema ou campanha."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateSkill} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Nome da Perícia *</label>
            <input
              type="text"
              required
              value={newSkill.name}
              onChange={(e) =>
                setNewSkill((s) => ({ ...s, name: e.target.value }))
              }
              placeholder="Ex: Demolições, Criptografia, Pilotagem de Drones..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Categoria</label>
              <select
                value={newSkill.category}
                onChange={(e) =>
                  setNewSkill((s) => ({
                    ...s,
                    category: e.target.value as SkillCategory,
                  }))
                }
                className={INPUT_CLASS}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {SKILL_CATEGORY_META[c].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Atributo Vinculado</label>
              <select
                value={newSkill.linkedAttribute}
                onChange={(e) =>
                  setNewSkill((s) => ({
                    ...s,
                    linkedAttribute: e.target.value as AttributeKey,
                  }))
                }
                className={INPUT_CLASS}
              >
                {ATTRIBUTE_KEYS.map((ak) => (
                  <option key={ak} value={ak}>
                    {ATTRIBUTE_META[ak].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Graduação Base</label>
              <input
                type="number"
                value={newSkill.baseRank}
                onChange={(e) =>
                  setNewSkill((s) => ({
                    ...s,
                    baseRank: parseInt(e.target.value, 10) || 0,
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Outros Modificadores</label>
              <input
                type="number"
                value={newSkill.otherModifier}
                onChange={(e) =>
                  setNewSkill((s) => ({
                    ...s,
                    otherModifier: parseInt(e.target.value, 10) || 0,
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-xs font-mono-tech uppercase border border-[#363d4f] text-slate-300 rounded-sm cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-mono-tech font-bold uppercase bg-[#fcee0a] text-black rounded-sm hover:bg-[#e5d806] cursor-pointer"
            >
              Criar Perícia
            </button>
          </div>
        </form>
      </CyberModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteSkill(deleteTarget.id);
        }}
        title="Excluir Perícia"
        description={`Tem certeza que deseja excluir a perícia "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
