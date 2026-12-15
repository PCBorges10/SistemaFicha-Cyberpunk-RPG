"use client";

import React, { useState } from "react";
import {
  Clock,
  Copy,
  Edit3,
  Pin,
  Play,
  Plus,
  Search,
  Sparkles,
  Target,
  Trash2,
  Zap,
} from "lucide-react";
import { Ability } from "@/types/rpg";
import { useSheet } from "@/context/SheetContext";
import { DynamicIcon } from "@/lib/icons";
import { SafeCyberImage } from "@/components/ui/CharacterAvatar";
import { validateImageUrl } from "@/lib/validation/imageUrl";
import {
  ConfirmModal,
  CyberModal,
  IconPicker,
  INPUT_CLASS,
  LABEL_CLASS,
  SectionHeader,
} from "@/components/ui/CyberUi";

const EMPTY_ABILITY: Omit<Ability, "id"> = {
  name: "",
  icon: "sparkles",
  imageUrl: "",
  description: "",
  epCost: 2,
  damage: "",
  abilityType: "Combate",
  range: "Pessoal",
  duration: "Instantâneo",
  cooldown: "",
  specialEffects: "",
  requirements: "",
  pinnedToHud: false,
};

export function AbilitiesTab() {
  const {
    activeCharacter,
    addAbility,
    updateAbility,
    duplicateAbility,
    deleteAbility,
    activateAbility,
  } = useSheet();

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Ability | null>(null);
  const [form, setForm] = useState<Omit<Ability, "id">>(EMPTY_ABILITY);
  const [deleteTarget, setDeleteTarget] = useState<Ability | null>(null);

  const filtered = activeCharacter.abilities.filter((ab) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      ab.name.toLowerCase().includes(q) ||
      ab.description.toLowerCase().includes(q) ||
      ab.abilityType.toLowerCase().includes(q)
    );
  });

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_ABILITY);
    setModalOpen(true);
  };

  const openEdit = (ab: Ability) => {
    setEditing(ab);
    setForm({
      name: ab.name,
      icon: ab.icon,
      imageUrl: ab.imageUrl ?? "",
      description: ab.description,
      epCost: ab.epCost,
      damage: ab.damage,
      abilityType: ab.abilityType,
      range: ab.range,
      duration: ab.duration,
      cooldown: ab.cooldown,
      specialEffects: ab.specialEffects,
      requirements: ab.requirements,
      pinnedToHud: ab.pinnedToHud ?? false,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) {
      updateAbility(editing.id, form);
    } else {
      addAbility(form);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        tag="Módulo 05 // Técnicas & Protocolos"
        title="Habilidades"
        subtitle="Crie, edite, duplique e acione habilidades em combate com dedução automática de PE e registro no histórico."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-[#fcee0a] text-black font-mono-tech text-xs font-bold uppercase hover:bg-[#e5d806] cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Nova Habilidade
          </button>
        }
      />

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filtrar habilidades por nome ou tipo..."
          className={`${INPUT_CLASS} pl-9`}
        />
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="cyber-panel p-10 rounded-sm text-center space-y-3">
          <Sparkles className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">
            Nenhuma habilidade encontrada.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 rounded-sm bg-[#fcee0a] text-black font-mono-tech text-xs font-bold uppercase cursor-pointer"
          >
            Criar Primeira Habilidade
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((ab) => {
            const canAfford = activeCharacter.ep.current >= ab.epCost;
            return (
              <div
                key={ab.id}
                className="cyber-panel cyber-panel-hover rounded-sm p-4 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  {/* Top Bar */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-sm bg-[#0b0e15] border border-[#2c3345] overflow-hidden shrink-0 flex items-center justify-center text-[#fcee0a]">
                        <SafeCyberImage
                          src={ab.imageUrl}
                          alt={ab.name}
                          fallback={<DynamicIcon name={ab.icon} className="w-5 h-5" />}
                        />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-base text-white leading-tight">
                          {ab.name}
                        </h3>
                        <span className="inline-block mt-1 text-[10px] font-mono-tech uppercase px-1.5 py-0.5 rounded-xs bg-white/5 border border-[#2b3140] text-slate-300">
                          {ab.abilityType || "Geral"}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 px-2.5 py-1 rounded-xs bg-[#00f0ff]/10 border border-[#00f0ff]/40 text-[#00f0ff] font-mono-tech text-xs font-bold flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5" />
                      {ab.epCost} PE
                    </div>
                  </div>

                  {ab.description && (
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {ab.description}
                    </p>
                  )}

                  {/* Telemetry Specs */}
                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-tech bg-[#090b10] border border-[#222733] p-2.5 rounded-xs">
                    {ab.damage && (
                      <div>
                        <span className="text-slate-500 block text-[9px]">
                          DANO
                        </span>
                        <span className="text-[#ff8aa3] font-bold">
                          {ab.damage}
                        </span>
                      </div>
                    )}
                    <div>
                      <span className="text-slate-500 block text-[9px]">
                        ALCANCE
                      </span>
                      <span className="text-slate-200 flex items-center gap-1">
                        <Target className="w-3 h-3 text-slate-500" />
                        {ab.range || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[9px]">
                        DURAÇÃO
                      </span>
                      <span className="text-slate-200">
                        {ab.duration || "—"}
                      </span>
                    </div>
                    {ab.cooldown && (
                      <div>
                        <span className="text-slate-500 block text-[9px]">
                          RECARGA
                        </span>
                        <span className="text-[#fcee0a] flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {ab.cooldown}
                        </span>
                      </div>
                    )}
                  </div>

                  {ab.specialEffects && (
                    <div className="text-xs text-slate-300 bg-[#121620] border-l-2 border-[#fcee0a] px-2.5 py-1.5">
                      <span className="text-[10px] font-mono-tech uppercase text-[#fcee0a] block">
                        Efeitos Especiais
                      </span>
                      {ab.specialEffects}
                    </div>
                  )}

                  {ab.requirements && (
                    <div className="text-[11px] font-mono-tech text-slate-400">
                      <span className="text-slate-500">Requisitos:</span>{" "}
                      {ab.requirements}
                    </div>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="pt-3 border-t border-[#222733] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => activateAbility(ab.id)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xs font-mono-tech text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      canAfford
                        ? "bg-[#fcee0a] text-black hover:bg-[#e5d806]"
                        : "bg-[#ff003c]/15 text-[#ff8aa3] border border-[#ff003c]/40 hover:bg-[#ff003c]/25"
                    }`}
                  >
                    <Play className="w-3.5 h-3.5" />
                    {canAfford ? "Usar / Ativar" : "PE Insuficiente"}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateAbility(ab.id, { pinnedToHud: !ab.pinnedToHud })
                      }
                      className={`p-2 rounded-xs border transition-colors cursor-pointer ${
                        ab.pinnedToHud
                          ? "border-[#fcee0a] bg-[#fcee0a]/15 text-[#fcee0a]"
                          : "border-[#2a303f] text-slate-400 hover:text-white"
                      }`}
                      title={
                        ab.pinnedToHud
                          ? "Remover do HUD Rápido"
                          : "Fixar no HUD Rápido"
                      }
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateAbility(ab.id)}
                      className="p-2 rounded-xs border border-[#2a303f] text-slate-400 hover:text-[#00f0ff] hover:border-[#00f0ff]/50 cursor-pointer"
                      title="Duplicar"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(ab)}
                      className="p-2 rounded-xs border border-[#2a303f] text-slate-400 hover:text-[#fcee0a] hover:border-[#fcee0a]/50 cursor-pointer"
                      title="Editar"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(ab)}
                      className="p-2 rounded-xs border border-[#2a303f] text-slate-400 hover:text-[#ff003c] hover:border-[#ff003c]/50 cursor-pointer"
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

      {/* Create/Edit Modal */}
      <CyberModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Editar Habilidade" : "Nova Habilidade"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Nome *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Ex: Disparo em Rajada Precisa"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Tipo de Habilidade</label>
              <input
                type="text"
                value={form.abilityType}
                onChange={(e) =>
                  setForm((f) => ({ ...f, abilityType: e.target.value }))
                }
                placeholder="Ex: Combate, Tática, Furtividade, Suporte..."
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Ícone</label>
            <IconPicker
              value={form.icon}
              onChange={(key) => setForm((f) => ({ ...f, icon: key }))}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>URL de Imagem (Opcional — apenas https://)</label>
            <input
              type="text"
              inputMode="url"
              value={form.imageUrl ?? ""}
              onChange={(e) =>
                setForm((f) => ({ ...f, imageUrl: e.target.value }))
              }
              placeholder="https://... (se preenchido, substitui o ícone)"
              className={INPUT_CLASS}
            />
            {form.imageUrl && !validateImageUrl(form.imageUrl).valid && (
              <p className="text-[11px] font-mono-tech text-[#ff8aa3] mt-1">
                {validateImageUrl(form.imageUrl).error}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className={LABEL_CLASS}>Custo de PE</label>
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
            <div>
              <label className={LABEL_CLASS}>Dano (Opcional)</label>
              <input
                type="text"
                value={form.damage}
                onChange={(e) =>
                  setForm((f) => ({ ...f, damage: e.target.value }))
                }
                placeholder="Ex: 2d6 + 3"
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
                placeholder="Ex: 20m"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Duração</label>
              <input
                type="text"
                value={form.duration}
                onChange={(e) =>
                  setForm((f) => ({ ...f, duration: e.target.value }))
                }
                placeholder="Ex: 3 rodadas"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Recarga / Cooldown (Opcional)</label>
              <input
                type="text"
                value={form.cooldown}
                onChange={(e) =>
                  setForm((f) => ({ ...f, cooldown: e.target.value }))
                }
                placeholder="Ex: 2 rodadas, 1 cena..."
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Requisitos de Uso</label>
              <input
                type="text"
                value={form.requirements}
                onChange={(e) =>
                  setForm((f) => ({ ...f, requirements: e.target.value }))
                }
                placeholder="Ex: Arma equipada, Interface Neural..."
                className={INPUT_CLASS}
              />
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
            <label className={LABEL_CLASS}>Efeitos Especiais</label>
            <textarea
              rows={2}
              value={form.specialEffects}
              onChange={(e) =>
                setForm((f) => ({ ...f, specialEffects: e.target.value }))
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
              Salvar Habilidade
            </button>
          </div>
        </form>
      </CyberModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteAbility(deleteTarget.id);
        }}
        title="Excluir Habilidade"
        description={`Confirmar exclusão permanente da habilidade "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
