"use client";

import React, { useState } from "react";
import {
  Copy,
  Crosshair,
  Edit3,
  Pin,
  Plus,
  Swords,
  Trash2,
  Zap,
} from "lucide-react";
import { Attack, AttackType, AttributeKey } from "@/types/rpg";
import { useSheet } from "@/context/SheetContext";
import { ATTRIBUTE_KEYS, formatSignedNumber } from "@/lib/sheet/calculations";
import { ATTACK_TYPE_LABELS, ATTRIBUTE_META } from "@/lib/sheet/defaultData";
import {
  ConfirmModal,
  CyberModal,
  INPUT_CLASS,
  LABEL_CLASS,
  SectionHeader,
} from "@/components/ui/CyberUi";

const ATTACK_TYPES: AttackType[] = [
  "firearm",
  "melee",
  "unarmed",
  "special",
  "cyberimplant",
];

const EMPTY_ATTACK: Omit<Attack, "id"> = {
  name: "",
  attackType: "firearm",
  damage: "2d6",
  range: "20m",
  epCost: 0,
  linkedAttribute: "reflexes",
  linkedSkillId: "sk_firearms",
  description: "",
  additionalEffects: "",
  pinnedToHud: false,
};

export function AttacksTab() {
  const {
    activeCharacter,
    derived,
    addAttack,
    updateAttack,
    duplicateAttack,
    deleteAttack,
    triggerAttack,
  } = useSheet();

  const [filterType, setFilterType] = useState<AttackType | "all">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Attack | null>(null);
  const [form, setForm] = useState<Omit<Attack, "id">>(EMPTY_ATTACK);
  const [deleteTarget, setDeleteTarget] = useState<Attack | null>(null);

  const filtered = activeCharacter.attacks.filter((a) =>
    filterType === "all" ? true : a.attackType === filterType
  );

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_ATTACK);
    setModalOpen(true);
  };

  const openEdit = (atk: Attack) => {
    setEditing(atk);
    setForm({
      name: atk.name,
      attackType: atk.attackType,
      damage: atk.damage,
      range: atk.range,
      epCost: atk.epCost,
      linkedAttribute: atk.linkedAttribute,
      linkedSkillId: atk.linkedSkillId,
      description: atk.description,
      additionalEffects: atk.additionalEffects,
      pinnedToHud: atk.pinnedToHud ?? false,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) {
      updateAttack(editing.id, form);
    } else {
      addAttack(form);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        tag="Módulo 06 // Arsenal Ofensivo"
        title="Ataques"
        subtitle="Cadastre armas de fogo, armas brancas, ataques desarmados, especiais ou de ciberimplantes com cálculo automático do atributo e perícia vinculados."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-[#fcee0a] text-black font-mono-tech text-xs font-bold uppercase hover:bg-[#e5d806] cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Novo Ataque
          </button>
        }
      />

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setFilterType("all")}
          className={`px-3 py-1.5 rounded-xs text-xs font-mono-tech uppercase border cursor-pointer ${
            filterType === "all"
              ? "bg-[#fcee0a] text-black border-[#fcee0a] font-bold"
              : "bg-[#10131b] text-slate-300 border-[#252a36]"
          }`}
        >
          Todos ({activeCharacter.attacks.length})
        </button>
        {ATTACK_TYPES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilterType(t)}
            className={`px-3 py-1.5 rounded-xs text-xs font-mono-tech uppercase border cursor-pointer ${
              filterType === t
                ? "bg-[#fcee0a] text-black border-[#fcee0a] font-bold"
                : "bg-[#10131b] text-slate-300 border-[#252a36]"
            }`}
          >
            {ATTACK_TYPE_LABELS[t]}
          </button>
        ))}
      </div>

      {/* Attack Cards */}
      {filtered.length === 0 ? (
        <div className="cyber-panel p-10 rounded-sm text-center space-y-3">
          <Swords className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">
            Nenhum ataque cadastrado nesta categoria.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((atk) => {
            const attrDerived = derived.attributes[atk.linkedAttribute];
            const attrMeta = ATTRIBUTE_META[atk.linkedAttribute];
            const skillDerived = atk.linkedSkillId
              ? derived.skills[atk.linkedSkillId]
              : undefined;
            const canAfford = activeCharacter.ep.current >= atk.epCost;

            return (
              <div
                key={atk.id}
                className="cyber-panel cyber-panel-hover p-5 rounded-sm flex flex-col justify-between space-y-4 border-l-2 border-l-[#ff003c]"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-mono-tech uppercase px-2 py-0.5 rounded-xs bg-[#ff003c]/15 text-[#ff8aa3] border border-[#ff003c]/40">
                        {ATTACK_TYPE_LABELS[atk.attackType]}
                      </span>
                      <h3 className="text-lg font-bold text-white mt-1.5">
                        {atk.name}
                      </h3>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-[10px] font-mono-tech uppercase text-slate-500">
                        DANO
                      </div>
                      <div className="text-base font-mono-tech font-extrabold text-[#fcee0a]">
                        {atk.damage || "—"}
                      </div>
                    </div>
                  </div>

                  {/* Live Calculated Reference Values */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#090b10] border border-[#222733] p-3 rounded-xs font-mono-tech text-xs">
                    <div>
                      <span className="text-[9px] text-slate-500 block">
                        ATRIBUTO ({attrMeta.short})
                      </span>
                      <span
                        className="font-bold text-sm"
                        style={{ color: attrMeta.accent }}
                      >
                        {attrDerived.final}
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 block">
                        PERÍCIA TOTAL
                      </span>
                      <span className="font-bold text-sm text-[#00f0ff]">
                        {skillDerived
                          ? `${formatSignedNumber(skillDerived.total)}`
                          : "—"}
                      </span>
                      {skillDerived && (
                        <span className="block text-[9px] text-slate-400 truncate">
                          {skillDerived.skill.name}
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 block">
                        ALCANCE
                      </span>
                      <span className="text-slate-200">{atk.range || "—"}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 block">
                        CUSTO PE
                      </span>
                      <span
                        className={
                          atk.epCost > 0
                            ? "text-[#00f0ff] font-bold"
                            : "text-slate-400"
                        }
                      >
                        {atk.epCost > 0 ? `${atk.epCost} PE` : "0 PE"}
                      </span>
                    </div>
                  </div>

                  {atk.description && (
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {atk.description}
                    </p>
                  )}

                  {atk.additionalEffects && (
                    <div className="text-xs text-slate-300 bg-[#121620] border-l-2 border-[#00f0ff] px-2.5 py-1.5">
                      <span className="text-[10px] font-mono-tech uppercase text-[#00f0ff] block">
                        Efeitos Adicionais
                      </span>
                      {atk.additionalEffects}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-[#222733] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => triggerAttack(atk.id)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xs font-mono-tech text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                      atk.epCost > 0 && !canAfford
                        ? "bg-[#ff003c]/15 text-[#ff8aa3] border border-[#ff003c]/40"
                        : "bg-[#ff003c] text-white hover:bg-[#e10035]"
                    }`}
                  >
                    {atk.epCost > 0 ? (
                      <>
                        <Zap className="w-3.5 h-3.5" />
                        {canAfford
                          ? `Executar (-${atk.epCost} PE)`
                          : "PE Insuficiente"}
                      </>
                    ) : (
                      <>
                        <Crosshair className="w-3.5 h-3.5" /> Acionar Ataque
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateAttack(atk.id, { pinnedToHud: !atk.pinnedToHud })
                      }
                      className={`p-2 rounded-xs border cursor-pointer ${
                        atk.pinnedToHud
                          ? "border-[#fcee0a] bg-[#fcee0a]/15 text-[#fcee0a]"
                          : "border-[#2a303f] text-slate-400 hover:text-white"
                      }`}
                      title="Fixar no HUD Rápido"
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateAttack(atk.id)}
                      className="p-2 rounded-xs border border-[#2a303f] text-slate-400 hover:text-[#00f0ff] cursor-pointer"
                      title="Duplicar"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(atk)}
                      className="p-2 rounded-xs border border-[#2a303f] text-slate-400 hover:text-[#fcee0a] cursor-pointer"
                      title="Editar"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(atk)}
                      className="p-2 rounded-xs border border-[#2a303f] text-slate-400 hover:text-[#ff003c] cursor-pointer"
                      title="Excluir"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <CyberModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Editar Ataque" : "Novo Ataque"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Nome do Ataque / Arma *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Ex: Rifle de Precisão Nekomata"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Tipo de Ataque</label>
              <select
                value={form.attackType}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    attackType: e.target.value as AttackType,
                  }))
                }
                className={INPUT_CLASS}
              >
                {ATTACK_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {ATTACK_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={LABEL_CLASS}>Dano</label>
              <input
                type="text"
                value={form.damage}
                onChange={(e) =>
                  setForm((f) => ({ ...f, damage: e.target.value }))
                }
                placeholder="Ex: 2d8 + 4 Balístico"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Alcance</label>
              <input
                type="text"
                value={form.range}
                onChange={(e) =>
                  setForm((f) => ({ ...f, range: e.target.value }))
                }
                placeholder="Ex: 30m / Corpo a corpo"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Custo de PE (se houver)</label>
              <input
                type="number"
                min={0}
                value={form.epCost}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    epCost: Math.max(0, parseInt(e.target.value, 10) || 0),
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Atributo Vinculado</label>
              <select
                value={form.linkedAttribute}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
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
            <div>
              <label className={LABEL_CLASS}>Perícia Vinculada</label>
              <select
                value={form.linkedSkillId ?? ""}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    linkedSkillId: e.target.value || null,
                  }))
                }
                className={INPUT_CLASS}
              >
                <option value="">Nenhuma</option>
                {activeCharacter.skills.map((sk) => (
                  <option key={sk.id} value={sk.id}>
                    {sk.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Descrição</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Efeitos Adicionais</label>
            <textarea
              rows={2}
              value={form.additionalEffects}
              onChange={(e) =>
                setForm((f) => ({ ...f, additionalEffects: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.pinnedToHud)}
              onChange={(e) =>
                setForm((f) => ({ ...f, pinnedToHud: e.target.checked }))
              }
              className="accent-[#fcee0a]"
            />
            Fixar nos Atalhos de Combate Rápido (HUD superior)
          </label>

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
              Salvar Ataque
            </button>
          </div>
        </form>
      </CyberModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteAttack(deleteTarget.id);
        }}
        title="Excluir Ataque"
        description={`Remover permanentemente o ataque "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
