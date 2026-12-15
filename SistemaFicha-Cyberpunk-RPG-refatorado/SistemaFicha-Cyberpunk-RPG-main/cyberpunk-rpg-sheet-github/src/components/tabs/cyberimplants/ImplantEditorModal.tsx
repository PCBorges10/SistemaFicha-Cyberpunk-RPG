"use client";

import React, { useEffect, useState } from "react";
import { Plus, ShoppingCart, Trash2 } from "lucide-react";
import {
  Cyberimplant,
  ImplantActivationMode,
  ImplantCategory,
  ImplantModifier,
  ImplantModifierTarget,
} from "@/types/rpg";
import { useSheet } from "@/context/SheetContext";
import { ATTRIBUTE_KEYS } from "@/lib/sheet/calculations";
import {
  ATTRIBUTE_META,
  generateId,
  IMPLANT_CATEGORY_META,
  IMPLANT_RARITY_PRESETS,
} from "@/lib/sheet/defaultData";
import { formatEddies } from "@/lib/icons";
import { validateImageUrl } from "@/lib/validation/imageUrl";
import {
  CyberModal,
  IconPicker,
  INPUT_CLASS,
  LABEL_CLASS,
} from "@/components/ui/CyberUi";

const IMPLANT_CATEGORIES: ImplantCategory[] = [
  "neural",
  "ocular",
  "upper_limbs",
  "lower_limbs",
  "dermal",
  "internal",
  "combat",
];

const MODIFIER_TARGET_LABELS: Record<ImplantModifierTarget, string> = {
  attribute: "Atributo",
  skill: "Perícia",
  max_hp: "PV Máximo",
  max_ep: "PE Máximo",
  defense: "Defesa",
  max_capacity: "Cap. Cibernética Máx.",
  custom: "Personalizado",
};

const EMPTY_IMPLANT: Omit<Cyberimplant, "id"> = {
  name: "",
  icon: "cpu",
  imageUrl: "",
  category: "neural",
  description: "",
  rarity: IMPLANT_RARITY_PRESETS[1],
  purchaseCost: 2500,
  installCost: 400,
  removalCost: 250,
  bonuses: [],
  penalties: [],
  sideEffectsText: "",
  requirements: "",
  capacityCost: 2,
  weight: 0.5,
  specialEffects: "",
  activationMode: "passive",
  epCost: 3,
  duration: "2 rodadas",
  cooldown: "2 rodadas",
  activeEffects: "",
  installed: false,
  enabled: true,
  isActive: false,
  pinnedToHud: false,
};

export function ImplantEditorModal({
  open,
  mode,
  initialImplant,
  onClose,
}: {
  open: boolean;
  mode: "create" | "edit" | "buy";
  initialImplant: Cyberimplant | null;
  onClose: () => void;
}) {
  const { activeCharacter, addImplant, updateImplant, buyImplant } = useSheet();
  const [form, setForm] = useState<Omit<Cyberimplant, "id">>(EMPTY_IMPLANT);

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initialImplant) {
      const { id: _ignored, ...rest } = initialImplant;
      void _ignored;
      setForm(JSON.parse(JSON.stringify(rest)));
    } else {
      setForm({
        ...EMPTY_IMPLANT,
        bonuses: [],
        penalties: [],
        installed: false,
      });
    }
  }, [open, mode, initialImplant]);

  const addModifierRow = (listKey: "bonuses" | "penalties") => {
    const mod: ImplantModifier = {
      id: generateId("mod"),
      targetType: "attribute",
      targetKey: "reflexes",
      value: listKey === "bonuses" ? 1 : -1,
      label: "",
    };
    setForm((f) => ({ ...f, [listKey]: [...f[listKey], mod] }));
  };

  const updateModifierRow = (
    listKey: "bonuses" | "penalties",
    modId: string,
    partial: Partial<ImplantModifier>
  ) => {
    setForm((f) => ({
      ...f,
      [listKey]: f[listKey].map((m) => {
        if (m.id !== modId) return m;
        const next = { ...m, ...partial };
        if (partial.targetType === "attribute" && !next.targetKey) {
          next.targetKey = "reflexes";
        }
        if (partial.targetType === "skill") {
          const validSkill = activeCharacter.skills.some(
            (s) => s.id === next.targetKey
          );
          if (!validSkill) {
            next.targetKey = activeCharacter.skills[0]?.id ?? "";
          }
        }
        return next;
      }),
    }));
  };

  const removeModifierRow = (listKey: "bonuses" | "penalties", modId: string) => {
    setForm((f) => ({
      ...f,
      [listKey]: f[listKey].filter((m) => m.id !== modId),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    // Normalize penalties to negative values
    const normalizedForm: Omit<Cyberimplant, "id"> = {
      ...form,
      penalties: form.penalties.map((p) => ({
        ...p,
        value: p.value > 0 ? -p.value : p.value,
      })),
    };

    if (mode === "edit" && initialImplant) {
      const res = updateImplant(initialImplant.id, normalizedForm);
      if (res.ok) onClose();
    } else if (mode === "buy") {
      const res = buyImplant(normalizedForm);
      if (res.ok) onClose();
    } else {
      const res = addImplant(normalizedForm);
      if (res.ok) onClose();
    }
  };

  const canAffordPurchase = activeCharacter.eddies >= form.purchaseCost;

  const title =
    mode === "edit"
      ? "Editar Ciberimplante"
      : mode === "buy"
      ? "Comprar / Adquirir Ciberimplante"
      : "Criar Ciberimplante Customizado";

  const subtitle =
    mode === "buy"
      ? `O valor de compra será debitado dos seus Eddies (Saldo atual: ${formatEddies(activeCharacter.eddies)}) e o implante será armazenado no inventário.`
      : "Configure custos, capacidade, bônus estruturados, penalidades e modo de ativação (Passivo ou Ativo).";

  const renderModifierSection = (
    listKey: "bonuses" | "penalties",
    heading: string,
    accentClass: string
  ) => {
    const list = form[listKey];
    return (
      <div className="space-y-2.5 p-3.5 rounded-sm bg-[#090b10] border border-[#252a36]">
        <div className="flex items-center justify-between">
          <span className={`text-xs font-mono-tech uppercase font-bold ${accentClass}`}>
            {heading} ({list.length})
          </span>
          <button
            type="button"
            onClick={() => addModifierRow(listKey)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-xs border border-[#363d4f] bg-[#121620] text-xs font-mono-tech text-slate-200 hover:border-[#fcee0a] hover:text-[#fcee0a] cursor-pointer"
          >
            <Plus className="w-3 h-3" /> Adicionar
          </button>
        </div>

        {list.length === 0 ? (
          <p className="text-[11px] font-mono-tech text-slate-500">
            Nenhum modificador numérico configurado.
          </p>
        ) : (
          <div className="space-y-2">
            {list.map((mod) => (
              <div
                key={mod.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-[#10131b] p-2 rounded-xs border border-[#222733]"
              >
                <div className="sm:col-span-4">
                  <select
                    value={mod.targetType}
                    onChange={(e) =>
                      updateModifierRow(listKey, mod.id, {
                        targetType: e.target.value as ImplantModifierTarget,
                      })
                    }
                    className="w-full bg-[#090b10] border border-[#2a303f] rounded-xs px-2 py-1.5 text-xs text-slate-200"
                  >
                    {(Object.keys(MODIFIER_TARGET_LABELS) as ImplantModifierTarget[]).map(
                      (t) => (
                        <option key={t} value={t}>
                          {MODIFIER_TARGET_LABELS[t]}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div className="sm:col-span-5">
                  {mod.targetType === "attribute" ? (
                    <select
                      value={mod.targetKey ?? "reflexes"}
                      onChange={(e) =>
                        updateModifierRow(listKey, mod.id, {
                          targetKey: e.target.value,
                        })
                      }
                      className="w-full bg-[#090b10] border border-[#2a303f] rounded-xs px-2 py-1.5 text-xs text-slate-200"
                    >
                      {ATTRIBUTE_KEYS.map((ak) => (
                        <option key={ak} value={ak}>
                          {ATTRIBUTE_META[ak].label}
                        </option>
                      ))}
                    </select>
                  ) : mod.targetType === "skill" ? (
                    <select
                      value={mod.targetKey ?? activeCharacter.skills[0]?.id ?? ""}
                      onChange={(e) =>
                        updateModifierRow(listKey, mod.id, {
                          targetKey: e.target.value,
                        })
                      }
                      className="w-full bg-[#090b10] border border-[#2a303f] rounded-xs px-2 py-1.5 text-xs text-slate-200"
                    >
                      {activeCharacter.skills.map((sk) => (
                        <option key={sk.id} value={sk.id}>
                          {sk.name}
                        </option>
                      ))}
                    </select>
                  ) : mod.targetType === "custom" ? (
                    <input
                      type="text"
                      value={mod.label ?? ""}
                      onChange={(e) =>
                        updateModifierRow(listKey, mod.id, {
                          label: e.target.value,
                        })
                      }
                      placeholder="Descrição do efeito..."
                      className="w-full bg-[#090b10] border border-[#2a303f] rounded-xs px-2 py-1.5 text-xs text-slate-200"
                    />
                  ) : (
                    <div className="text-[11px] font-mono-tech text-slate-500 px-2">
                      Aplica direto em {MODIFIER_TARGET_LABELS[mod.targetType]}
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <input
                    type="number"
                    value={mod.value}
                    onChange={(e) =>
                      updateModifierRow(listKey, mod.id, {
                        value: parseInt(e.target.value, 10) || 0,
                      })
                    }
                    className="w-full text-center bg-[#090b10] border border-[#2a303f] rounded-xs px-2 py-1.5 font-mono-tech text-xs font-bold text-white"
                  />
                </div>

                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeModifierRow(listKey, mod.id)}
                    className="p-1.5 text-slate-500 hover:text-[#ff003c] cursor-pointer"
                    title="Remover modificador"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <CyberModal
      open={open}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Identity & Category */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={LABEL_CLASS}>Nome do Implante *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ex: Camuflagem Óptica 'Mirage Mk.II'"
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
                  category: e.target.value as ImplantCategory,
                }))
              }
              className={INPUT_CLASS}
            >
              {IMPLANT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {IMPLANT_CATEGORY_META[cat].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={LABEL_CLASS}>Raridade / Nível Tecnológico</label>
            <input
              type="text"
              list="implant-rarity-presets"
              value={form.rarity}
              onChange={(e) =>
                setForm((f) => ({ ...f, rarity: e.target.value }))
              }
              className={INPUT_CLASS}
            />
            <datalist id="implant-rarity-presets">
              {IMPLANT_RARITY_PRESETS.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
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
              placeholder="https://..."
              className={INPUT_CLASS}
            />
            {form.imageUrl && !validateImageUrl(form.imageUrl).valid && (
              <p className="text-[11px] font-mono-tech text-[#ff8aa3] mt-1">
                {validateImageUrl(form.imageUrl).error}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className={LABEL_CLASS}>Ícone</label>
          <IconPicker
            value={form.icon}
            onChange={(key) => setForm((f) => ({ ...f, icon: key }))}
          />
        </div>

        {/* Economics & Capacity */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div>
            <label className={LABEL_CLASS}>Custo Compra (€$)</label>
            <input
              type="number"
              min={0}
              value={form.purchaseCost}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  purchaseCost: Math.max(0, parseInt(e.target.value, 10) || 0),
                }))
              }
              className={`${INPUT_CLASS} font-mono-tech`}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Taxa Instalação</label>
            <input
              type="number"
              min={0}
              value={form.installCost}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  installCost: Math.max(0, parseInt(e.target.value, 10) || 0),
                }))
              }
              className={`${INPUT_CLASS} font-mono-tech`}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Taxa Remoção</label>
            <input
              type="number"
              min={0}
              value={form.removalCost}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  removalCost: Math.max(0, parseInt(e.target.value, 10) || 0),
                }))
              }
              className={`${INPUT_CLASS} font-mono-tech`}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Cap. Ocupada</label>
            <input
              type="number"
              min={0}
              value={form.capacityCost}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  capacityCost: Math.max(0, parseInt(e.target.value, 10) || 0),
                }))
              }
              className={`${INPUT_CLASS} font-mono-tech text-[#fcee0a] font-bold`}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Peso (kg)</label>
            <input
              type="number"
              min={0}
              step="0.1"
              value={form.weight}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  weight: Math.max(0, parseFloat(e.target.value) || 0),
                }))
              }
              className={`${INPUT_CLASS} font-mono-tech`}
            />
          </div>
        </div>

        {/* Activation Mode */}
        <div className="p-4 rounded-sm bg-[#090b10] border border-[#252a36] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-mono-tech uppercase font-bold text-[#fcee0a]">
              Modo de Ativação
            </label>
            <div className="flex rounded-xs border border-[#363d4f] overflow-hidden text-xs font-mono-tech">
              {(["passive", "active"] as ImplantActivationMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, activationMode: m }))}
                  className={`px-3 py-1.5 uppercase cursor-pointer ${
                    form.activationMode === m
                      ? "bg-[#fcee0a] text-black font-bold"
                      : "bg-[#121620] text-slate-400 hover:text-white"
                  }`}
                >
                  {m === "passive" ? "Passivo (Contínuo)" : "Ativo (Consome PE)"}
                </button>
              ))}
            </div>
          </div>

          {form.activationMode === "active" && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#222733]">
              <div>
                <label className={LABEL_CLASS}>Custo de Energia (PE)</label>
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
                  className={`${INPUT_CLASS} font-mono-tech text-[#00f0ff]`}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Duração Ativa</label>
                <input
                  type="text"
                  value={form.duration}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, duration: e.target.value }))
                  }
                  placeholder="Ex: 2 rodadas"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Recarga / Cooldown</label>
                <input
                  type="text"
                  value={form.cooldown}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, cooldown: e.target.value }))
                  }
                  placeholder="Ex: 3 rodadas"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-3">
                <label className={LABEL_CLASS}>Efeitos Ativos Específicos</label>
                <textarea
                  rows={2}
                  value={form.activeEffects}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, activeEffects: e.target.value }))
                  }
                  placeholder="Descreva o que acontece quando o implante é ativado..."
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          )}
        </div>

        {/* Structured Bonuses & Penalties */}
        {renderModifierSection(
          "bonuses",
          "Bônus Concedidos (Aplicados Automaticamente)",
          "text-[#00f0ff]"
        )}
        {renderModifierSection(
          "penalties",
          "Penalidades Numéricas (Aplicadas Automaticamente)",
          "text-[#ff8aa3]"
        )}

        {/* Descriptions & Side Effects */}
        <div className="space-y-3">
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Efeitos Especiais</label>
              <textarea
                rows={2}
                value={form.specialEffects}
                onChange={(e) =>
                  setForm((f) => ({ ...f, specialEffects: e.target.value }))
                }
                placeholder="Ex: Zoom 8x, visão térmica, absorção de queda..."
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>
                Efeitos Colaterais & Instabilidades (Texto)
              </label>
              <textarea
                rows={2}
                value={form.sideEffectsText}
                onChange={(e) =>
                  setForm((f) => ({ ...f, sideEffectsText: e.target.value }))
                }
                placeholder="Ex: Sobrecarga neural, interferência EMP..."
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Requisitos de Instalação</label>
            <input
              type="text"
              value={form.requirements}
              onChange={(e) =>
                setForm((f) => ({ ...f, requirements: e.target.value }))
              }
              placeholder="Ex: Vigor >= 4, Ripperdoc especializado..."
              className={INPUT_CLASS}
            />
          </div>
        </div>

        {mode === "create" && (
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.installed}
              onChange={(e) =>
                setForm((f) => ({ ...f, installed: e.target.checked }))
              }
              className="accent-[#fcee0a]"
            />
            Instalar imediatamente após criar (sujeito ao limite de capacidade cibernética)
          </label>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#252a36]">
          {mode === "buy" ? (
            <div className="text-xs font-mono-tech">
              Total da compra:{" "}
              <strong
                className={
                  canAffordPurchase ? "text-[#fcee0a]" : "text-[#ff003c]"
                }
              >
                {formatEddies(form.purchaseCost)}
              </strong>{" "}
              {!canAffordPurchase && "(Saldo insuficiente)"}
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-mono-tech uppercase border border-[#363d4f] text-slate-300 rounded-sm cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={mode === "buy" && !canAffordPurchase}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-mono-tech font-bold uppercase rounded-sm transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                mode === "buy"
                  ? "bg-[#00f0ff] text-black hover:bg-[#3bf4ff]"
                  : "bg-[#fcee0a] text-black hover:bg-[#e5d806]"
              }`}
            >
              {mode === "buy" && <ShoppingCart className="w-3.5 h-3.5" />}
              {mode === "edit"
                ? "Salvar Alterações"
                : mode === "buy"
                ? "Comprar e Armazenar"
                : "Criar Implante"}
            </button>
          </div>
        </div>
      </form>
    </CyberModal>
  );
}
