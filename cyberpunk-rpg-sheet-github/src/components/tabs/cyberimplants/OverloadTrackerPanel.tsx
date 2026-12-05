"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Edit3,
  Flame,
  Minus,
  Plus,
  Settings2,
  Trash2,
} from "lucide-react";
import { OverloadSeverity, OverloadThreshold } from "@/types/rpg";
import { useSheet } from "@/context/SheetContext";
import {
  ConfirmModal,
  CyberModal,
  INPUT_CLASS,
  LABEL_CLASS,
  ProgressBar,
} from "@/components/ui/CyberUi";

export function OverloadTrackerPanel() {
  const {
    activeCharacter,
    derived,
    updateOverloadConfig,
    adjustOverload,
    addOverloadThreshold,
    updateOverloadThreshold,
    deleteOverloadThreshold,
  } = useSheet();

  const { overload } = activeCharacter;
  const [showConfig, setShowConfig] = useState(false);
  const [thresholdModalOpen, setThresholdModalOpen] = useState(false);
  const [editingThreshold, setEditingThreshold] =
    useState<OverloadThreshold | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OverloadThreshold | null>(
    null
  );

  const [tForm, setTForm] = useState<{
    level: number;
    title: string;
    description: string;
    severity: OverloadSeverity;
    effects: string;
  }>({
    level: 5,
    title: "",
    description: "",
    severity: "warning",
    effects: "",
  });

  const openNewThreshold = () => {
    setEditingThreshold(null);
    setTForm({
      level: Math.max(1, Math.round(overload.limit / 2)),
      title: "",
      description: "",
      severity: "warning",
      effects: "",
    });
    setThresholdModalOpen(true);
  };

  const openEditThreshold = (t: OverloadThreshold) => {
    setEditingThreshold(t);
    setTForm({
      level: t.level,
      title: t.title,
      description: t.description,
      severity: t.severity,
      effects: t.effects,
    });
    setThresholdModalOpen(true);
  };

  const handleSaveThreshold = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tForm.title.trim()) return;
    if (editingThreshold) {
      updateOverloadThreshold(editingThreshold.id, tForm);
    } else {
      addOverloadThreshold(tForm);
    }
    setThresholdModalOpen(false);
  };

  const gaugeColor =
    derived.overload.highestSeverity === "critical"
      ? "#ff003c"
      : derived.overload.highestSeverity === "danger"
      ? "#fb923c"
      : derived.overload.highestSeverity === "warning"
      ? "#fcee0a"
      : "#00f0ff";

  return (
    <div className="cyber-panel p-5 rounded-sm space-y-4 border-t-2" style={{ borderTopColor: gaugeColor }}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5" style={{ color: gaugeColor }} />
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Rastreador de Sobrecarga Cibernética
            </h3>
            <span className="text-[10px] font-mono-tech px-2 py-0.5 rounded-xs border border-[#363d4f] text-slate-400">
              CONFIGURÁVEL PELO MESTRE
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Monitore estresse neural, superaquecimento e limiares de consequência definidos para a campanha.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowConfig((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xs border text-xs font-mono-tech uppercase cursor-pointer ${
              showConfig
                ? "border-[#fcee0a] bg-[#fcee0a]/15 text-[#fcee0a]"
                : "border-[#363d4f] text-slate-300 hover:border-slate-400"
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" /> Regras do Mestre
          </button>
          <button
            type="button"
            onClick={openNewThreshold}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xs bg-[#141822] border border-[#363d4f] text-xs font-mono-tech uppercase text-slate-200 hover:border-[#fcee0a] hover:text-[#fcee0a] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Novo Limiar
          </button>
        </div>
      </div>

      {/* Main Gauge & Manual Counter */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-8 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono-tech">
            <span className="text-slate-400">
              SOBRECARGA ACUMULADA ({derived.overload.percent}%)
            </span>
            <span className="text-base font-bold" style={{ color: gaugeColor }}>
              {overload.current} / {overload.limit}
            </span>
          </div>
          <ProgressBar
            value={overload.current}
            max={overload.limit}
            color={gaugeColor}
            height="h-3"
          />
        </div>

        <div className="md:col-span-4 flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => adjustOverload(-1)}
            className="w-8 h-8 flex items-center justify-center rounded-xs border border-[#363d4f] bg-[#0b0e14] text-slate-200 hover:border-[#00f0ff] hover:text-[#00f0ff] cursor-pointer"
            title="Diminuir sobrecarga"
          >
            <Minus className="w-4 h-4" />
          </button>
          <input
            type="number"
            min={0}
            value={overload.current}
            onChange={(e) =>
              updateOverloadConfig({
                current: Math.max(0, parseInt(e.target.value, 10) || 0),
              })
            }
            className="w-16 text-center bg-[#090b10] border border-[#2a303f] rounded-xs py-1.5 font-mono-tech font-bold text-sm text-white"
          />
          <button
            type="button"
            onClick={() => adjustOverload(1)}
            className="w-8 h-8 flex items-center justify-center rounded-xs border border-[#363d4f] bg-[#0b0e14] text-slate-200 hover:border-[#ff003c] hover:text-[#ff003c] cursor-pointer"
            title="Aumentar sobrecarga"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => updateOverloadConfig({ current: 0 })}
            className="px-2.5 h-8 rounded-xs border border-[#363d4f] text-[11px] font-mono-tech text-slate-400 hover:text-white cursor-pointer"
          >
            Zerar
          </button>
        </div>
      </div>

      {/* GM Rules Config Drawer */}
      {showConfig && (
        <div className="p-3.5 rounded-sm bg-[#090b10] border border-[#fcee0a]/30 grid grid-cols-1 sm:grid-cols-3 gap-3 animate-tab-in">
          <div>
            <label className={LABEL_CLASS}>Limite Máximo de Sobrecarga</label>
            <input
              type="number"
              min={1}
              value={overload.limit}
              onChange={(e) =>
                updateOverloadConfig({
                  limit: Math.max(1, parseInt(e.target.value, 10) || 1),
                })
              }
              className={`${INPUT_CLASS} font-mono-tech`}
            />
          </div>
          <div className="flex flex-col justify-center">
            <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={overload.autoIncrementOnActiveImplant}
                onChange={(e) =>
                  updateOverloadConfig({
                    autoIncrementOnActiveImplant: e.target.checked,
                  })
                }
                className="accent-[#fcee0a]"
              />
              Incrementar ao ativar implantes ativos
            </label>
            <span className="text-[10px] text-slate-500 mt-1">
              Opcional: soma sobrecarga automaticamente quando um implante ativo é ligado.
            </span>
          </div>
          <div>
            <label className={LABEL_CLASS}>Incremento por Ativação</label>
            <input
              type="number"
              min={0}
              disabled={!overload.autoIncrementOnActiveImplant}
              value={overload.autoIncrementAmount}
              onChange={(e) =>
                updateOverloadConfig({
                  autoIncrementAmount: Math.max(
                    0,
                    parseInt(e.target.value, 10) || 0
                  ),
                })
              }
              className={`${INPUT_CLASS} font-mono-tech disabled:opacity-40`}
            />
          </div>
        </div>
      )}

      {/* Threshold Levels List */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {overload.thresholds.map((t) => {
          const triggered = overload.current >= t.level;
          const style = !triggered
            ? "border-[#252a36] bg-[#0a0d13] opacity-70"
            : t.severity === "critical"
            ? "border-[#ff003c] bg-[#ff003c]/15"
            : t.severity === "danger"
            ? "border-orange-500 bg-orange-500/15"
            : "border-[#fcee0a] bg-[#fcee0a]/10";

          return (
            <div
              key={t.id}
              className={`p-3 rounded-sm border transition-all flex flex-col justify-between space-y-2 ${style}`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {triggered && (
                      <AlertTriangle className="w-3.5 h-3.5 text-[#ff003c] shrink-0" />
                    )}
                    <span className="text-[10px] font-mono-tech font-bold px-1.5 py-0.5 rounded-xs bg-black/50 text-white">
                      NÍVEL ≥ {t.level}
                    </span>
                    {triggered && (
                      <span className="text-[9px] font-mono-tech uppercase text-[#fcee0a] font-bold">
                        ATIVADO
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditThreshold(t)}
                      className="p-1 text-slate-400 hover:text-[#fcee0a] cursor-pointer"
                      title="Editar limiar"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(t)}
                      className="p-1 text-slate-400 hover:text-[#ff003c] cursor-pointer"
                      title="Remover limiar"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="font-bold text-xs text-white mt-1.5">
                  {t.title}
                </div>
                {t.description && (
                  <p className="text-[11px] text-slate-300 mt-1">
                    {t.description}
                  </p>
                )}
              </div>
              {t.effects && (
                <div className="text-[10px] font-mono-tech text-slate-200 bg-black/35 p-2 rounded-xs border border-white/10">
                  {t.effects}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Threshold Modal */}
      <CyberModal
        open={thresholdModalOpen}
        onClose={() => setThresholdModalOpen(false)}
        title={
          editingThreshold
            ? "Editar Limiar de Sobrecarga"
            : "Novo Limiar de Sobrecarga"
        }
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveThreshold} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Nível de Disparo *</label>
              <input
                type="number"
                required
                min={1}
                value={tForm.level}
                onChange={(e) =>
                  setTForm((f) => ({
                    ...f,
                    level: Math.max(1, parseInt(e.target.value, 10) || 1),
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Severidade</label>
              <select
                value={tForm.severity}
                onChange={(e) =>
                  setTForm((f) => ({
                    ...f,
                    severity: e.target.value as OverloadSeverity,
                  }))
                }
                className={INPUT_CLASS}
              >
                <option value="warning">Aviso (Amarelo)</option>
                <option value="danger">Perigo (Laranja)</option>
                <option value="critical">Crítico (Vermelho)</option>
              </select>
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Título do Limiar *</label>
            <input
              type="text"
              required
              value={tForm.title}
              onChange={(e) =>
                setTForm((f) => ({ ...f, title: e.target.value }))
              }
              placeholder="Ex: Estática Neural, Superaquecimento..."
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Descrição Narrativa</label>
            <textarea
              rows={2}
              value={tForm.description}
              onChange={(e) =>
                setTForm((f) => ({ ...f, description: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Efeitos / Consequências</label>
            <textarea
              rows={2}
              value={tForm.effects}
              onChange={(e) =>
                setTForm((f) => ({ ...f, effects: e.target.value }))
              }
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setThresholdModalOpen(false)}
              className="px-4 py-2 text-xs font-mono-tech uppercase border border-[#363d4f] text-slate-300 rounded-sm cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-mono-tech font-bold uppercase bg-[#fcee0a] text-black rounded-sm cursor-pointer"
            >
              Salvar Limiar
            </button>
          </div>
        </form>
      </CyberModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteOverloadThreshold(deleteTarget.id);
        }}
        title="Excluir Limiar de Sobrecarga"
        description={`Remover o limiar "${deleteTarget?.title}"?`}
      />
    </div>
  );
}
