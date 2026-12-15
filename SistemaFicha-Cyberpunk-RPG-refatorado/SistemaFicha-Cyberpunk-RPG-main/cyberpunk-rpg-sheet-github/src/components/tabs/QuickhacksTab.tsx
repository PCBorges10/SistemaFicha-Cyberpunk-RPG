"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Copy,
  Edit3,
  Pin,
  Plus,
  Search,
  Terminal,
  Trash2,
  Zap,
} from "lucide-react";
import { Quickhack, QuickhackCategory } from "@/types/rpg";
import { useSheet } from "@/context/SheetContext";
import { QUICKHACK_CATEGORY_META } from "@/lib/sheet/defaultData";
import { DynamicIcon } from "@/lib/icons";
import {
  ConfirmModal,
  CyberModal,
  IconPicker,
  INPUT_CLASS,
  LABEL_CLASS,
  SectionHeader,
} from "@/components/ui/CyberUi";

const CATEGORIES: QuickhackCategory[] = [
  "offensive",
  "control",
  "sabotage",
  "distraction",
  "defensive",
  "breach",
];

const EMPTY_QH: Omit<Quickhack, "id"> = {
  name: "",
  icon: "terminal",
  category: "offensive",
  description: "",
  epCost: 3,
  range: "20 metros",
  duration: "Instantâneo",
  executionTime: "1 Ação",
  effects: "",
  requirements: "",
  consequences: "",
  pinnedToHud: false,
};

export function QuickhacksTab() {
  const {
    activeCharacter,
    addQuickhack,
    updateQuickhack,
    duplicateQuickhack,
    deleteQuickhack,
    executeQuickhack,
  } = useSheet();

  const [categoryFilter, setCategoryFilter] = useState<
    QuickhackCategory | "all"
  >("all");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Quickhack | null>(null);
  const [form, setForm] = useState<Omit<Quickhack, "id">>(EMPTY_QH);
  const [deleteTarget, setDeleteTarget] = useState<Quickhack | null>(null);

  const filtered = activeCharacter.quickhacks.filter((qh) => {
    if (categoryFilter !== "all" && qh.category !== categoryFilter) return false;
    const q = search.trim().toLowerCase();
    if (
      q &&
      !qh.name.toLowerCase().includes(q) &&
      !qh.effects.toLowerCase().includes(q) &&
      !qh.description.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_QH);
    setModalOpen(true);
  };

  const openEdit = (qh: Quickhack) => {
    setEditing(qh);
    setForm({
      name: qh.name,
      icon: qh.icon,
      category: qh.category,
      description: qh.description,
      epCost: qh.epCost,
      range: qh.range,
      duration: qh.duration,
      executionTime: qh.executionTime,
      effects: qh.effects,
      requirements: qh.requirements,
      consequences: qh.consequences,
      pinnedToHud: qh.pinnedToHud ?? false,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) {
      updateQuickhack(editing.id, form);
    } else {
      addQuickhack(form);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        tag="Módulo 07 // Cyberdeck & Invasão"
        title="Quickhacks"
        subtitle="Gerencie daemons e scripts de invasão. Executar um Quickhack valida e consome PE automaticamente."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-[#00f0ff] text-black font-mono-tech text-xs font-bold uppercase hover:bg-[#38f5ff] neon-cyan-glow cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Novo Quickhack
          </button>
        }
      />

      {/* Search & Category Pills */}
      <div className="space-y-3">
        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar quickhack..."
            className={`${INPUT_CLASS} pl-9`}
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`px-3 py-1.5 rounded-xs text-xs font-mono-tech uppercase border cursor-pointer ${
              categoryFilter === "all"
                ? "bg-[#00f0ff] text-black border-[#00f0ff] font-bold"
                : "bg-[#10131b] text-slate-300 border-[#252a36]"
            }`}
          >
            Todos ({activeCharacter.quickhacks.length})
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xs text-xs font-mono-tech uppercase border cursor-pointer ${
                categoryFilter === cat
                  ? "bg-[#00f0ff] text-black border-[#00f0ff] font-bold"
                  : "bg-[#10131b] text-slate-300 border-[#252a36]"
              }`}
            >
              {QUICKHACK_CATEGORY_META[cat].label}
            </button>
          ))}
        </div>
      </div>

      {/* Cards */}
      {filtered.length === 0 ? (
        <div className="cyber-panel p-10 rounded-sm text-center space-y-3">
          <Terminal className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">
            Nenhum Quickhack cadastrado para o filtro atual.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((qh) => {
            const meta = QUICKHACK_CATEGORY_META[qh.category];
            const canAfford = activeCharacter.ep.current >= qh.epCost;
            return (
              <div
                key={qh.id}
                className="cyber-panel cyber-panel-hover rounded-sm p-4 flex flex-col justify-between space-y-4 border-t-2"
                style={{ borderTopColor: meta.color }}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="p-2.5 rounded-xs border shrink-0"
                        style={{
                          color: meta.color,
                          borderColor: `${meta.color}55`,
                          backgroundColor: `${meta.color}15`,
                        }}
                      >
                        <DynamicIcon name={qh.icon} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <span
                          className="text-[10px] font-mono-tech font-bold uppercase tracking-wider"
                          style={{ color: meta.color }}
                        >
                          {meta.label}
                        </span>
                        <h3 className="font-bold text-base text-white leading-tight truncate">
                          {qh.name}
                        </h3>
                      </div>
                    </div>

                    <div className="shrink-0 px-2.5 py-1 rounded-xs bg-[#00f0ff]/15 border border-[#00f0ff]/50 text-[#00f0ff] font-mono-tech text-xs font-bold flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5" />
                      {qh.epCost} PE
                    </div>
                  </div>

                  {qh.description && (
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {qh.description}
                    </p>
                  )}

                  <div className="grid grid-cols-3 gap-2 text-[11px] font-mono-tech bg-[#090b10] border border-[#222733] p-2.5 rounded-xs">
                    <div>
                      <span className="text-[9px] text-slate-500 block">
                        ALCANCE
                      </span>
                      <span className="text-slate-200">{qh.range || "—"}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 block">
                        DURAÇÃO
                      </span>
                      <span className="text-slate-200">{qh.duration || "—"}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 block">
                        EXECUÇÃO
                      </span>
                      <span className="text-[#fcee0a]">
                        {qh.executionTime || "—"}
                      </span>
                    </div>
                  </div>

                  {qh.effects && (
                    <div className="text-xs text-slate-200 bg-[#0d161b] border-l-2 border-[#00f0ff] px-2.5 py-1.5">
                      <span className="text-[10px] font-mono-tech uppercase text-[#00f0ff] block">
                        Efeitos do Upload
                      </span>
                      {qh.effects}
                    </div>
                  )}

                  {qh.requirements && (
                    <div className="text-[11px] font-mono-tech text-slate-400">
                      <span className="text-slate-500">Requisitos:</span>{" "}
                      {qh.requirements}
                    </div>
                  )}

                  {qh.consequences && (
                    <div className="text-[11px] text-[#ff8aa3] bg-[#ff003c]/10 border border-[#ff003c]/25 px-2.5 py-1.5 rounded-xs flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        <strong className="font-mono-tech uppercase text-[10px]">
                          Consequências:
                        </strong>{" "}
                        {qh.consequences}
                      </span>
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="pt-3 border-t border-[#222733] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => executeQuickhack(qh.id)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xs font-mono-tech text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      canAfford
                        ? "bg-[#00f0ff] text-black hover:bg-[#3bf4ff]"
                        : "bg-[#ff003c]/15 text-[#ff8aa3] border border-[#ff003c]/40"
                    }`}
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    {canAfford ? "Executar Hack" : "PE Insuficiente"}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateQuickhack(qh.id, { pinnedToHud: !qh.pinnedToHud })
                      }
                      className={`p-2 rounded-xs border cursor-pointer ${
                        qh.pinnedToHud
                          ? "border-[#fcee0a] bg-[#fcee0a]/15 text-[#fcee0a]"
                          : "border-[#2a303f] text-slate-400 hover:text-white"
                      }`}
                      title="Fixar no HUD Rápido"
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateQuickhack(qh.id)}
                      className="p-2 rounded-xs border border-[#2a303f] text-slate-400 hover:text-[#00f0ff] cursor-pointer"
                      title="Duplicar"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(qh)}
                      className="p-2 rounded-xs border border-[#2a303f] text-slate-400 hover:text-[#fcee0a] cursor-pointer"
                      title="Editar"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(qh)}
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
        title={editing ? "Editar Quickhack" : "Novo Quickhack"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Nome do Quickhack *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Ex: Superaquecimento Neural"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Categoria</label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    category: e.target.value as QuickhackCategory,
                  }))
                }
                className={INPUT_CLASS}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {QUICKHACK_CATEGORY_META[c].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Ícone</label>
            <IconPicker
              value={form.icon}
              onChange={(key) => setForm((f) => ({ ...f, icon: key }))}
            />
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
              <label className={LABEL_CLASS}>Alcance</label>
              <input
                type="text"
                value={form.range}
                onChange={(e) =>
                  setForm((f) => ({ ...f, range: e.target.value }))
                }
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
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Tempo de Execução</label>
              <input
                type="text"
                value={form.executionTime}
                onChange={(e) =>
                  setForm((f) => ({ ...f, executionTime: e.target.value }))
                }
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
            <label className={LABEL_CLASS}>Efeitos</label>
            <textarea
              rows={2}
              value={form.effects}
              onChange={(e) =>
                setForm((f) => ({ ...f, effects: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Requisitos</label>
              <input
                type="text"
                value={form.requirements}
                onChange={(e) =>
                  setForm((f) => ({ ...f, requirements: e.target.value }))
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Possíveis Consequências</label>
              <input
                type="text"
                value={form.consequences}
                onChange={(e) =>
                  setForm((f) => ({ ...f, consequences: e.target.value }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.pinnedToHud)}
              onChange={(e) =>
                setForm((f) => ({ ...f, pinnedToHud: e.target.checked }))
              }
              className="accent-[#00f0ff]"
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
              className="px-4 py-2 text-xs font-mono-tech font-bold uppercase bg-[#00f0ff] text-black rounded-sm hover:bg-[#3bf4ff] cursor-pointer"
            >
              Salvar Quickhack
            </button>
          </div>
        </form>
      </CyberModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteQuickhack(deleteTarget.id);
        }}
        title="Excluir Quickhack"
        description={`Remover permanentemente o Quickhack "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
