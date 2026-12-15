"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Backpack,
  CheckCircle2,
  Coins,
  Copy,
  Cpu,
  Edit3,
  History,
  Minus,
  Plus,
  Scale,
  Search,
  Trash2,
} from "lucide-react";
import { InventoryCategory, InventoryItem } from "@/types/rpg";
import { useSheet } from "@/context/SheetContext";
import {
  IMPLANT_CATEGORY_META,
  INVENTORY_CATEGORY_LABELS,
} from "@/lib/sheet/defaultData";
import { DynamicIcon, formatEddies, formatTimestampPt } from "@/lib/icons";
import { SafeCyberImage } from "@/components/ui/CharacterAvatar";
import { validateImageUrl } from "@/lib/validation/imageUrl";
import {
  ConfirmModal,
  CyberModal,
  IconPicker,
  INPUT_CLASS,
  LABEL_CLASS,
  ProgressBar,
  SectionHeader,
} from "@/components/ui/CyberUi";

const CATEGORIES: InventoryCategory[] = [
  "weapons",
  "ammunition",
  "armor",
  "tech",
  "cyberimplants",
  "consumables",
  "medications",
  "misc",
];

const EMPTY_ITEM: Omit<InventoryItem, "id"> = {
  name: "",
  icon: "package",
  imageUrl: "",
  description: "",
  quantity: 1,
  weight: 0.5,
  category: "misc",
  specialEffects: "",
  equipped: false,
};

export function InventoryTab() {
  const {
    activeCharacter,
    derived,
    addInventoryItem,
    updateInventoryItem,
    duplicateInventoryItem,
    deleteInventoryItem,
    adjustItemQuantity,
    toggleItemEquipped,
    updateCarryCapacity,
    addEddies,
    removeEddies,
    installImplant,
    setActiveTab,
  } = useSheet();

  const [categoryFilter, setCategoryFilter] = useState<
    InventoryCategory | "all"
  >("all");
  const [search, setSearch] = useState("");
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [form, setForm] = useState<Omit<InventoryItem, "id">>(EMPTY_ITEM);
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);

  // Eddies transaction modal
  const [eddiesModal, setEddiesModal] = useState<"credit" | "debit" | null>(
    null
  );
  const [eddiesAmount, setEddiesAmount] = useState("");
  const [eddiesReason, setEddiesReason] = useState("");
  const [showTxHistory, setShowTxHistory] = useState(false);

  const storedImplants = useMemo(
    () => activeCharacter.implants.filter((i) => !i.installed),
    [activeCharacter.implants]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeCharacter.inventory.filter((it) => {
      if (categoryFilter !== "all" && it.category !== categoryFilter) {
        return false;
      }
      if (
        q &&
        !it.name.toLowerCase().includes(q) &&
        !it.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeCharacter.inventory, categoryFilter, search]);

  const filteredStoredImplants = useMemo(() => {
    if (categoryFilter !== "all" && categoryFilter !== "cyberimplants") {
      return [];
    }
    const q = search.trim().toLowerCase();
    return storedImplants.filter((imp) => {
      if (!q) return true;
      return (
        imp.name.toLowerCase().includes(q) ||
        imp.description.toLowerCase().includes(q)
      );
    });
  }, [storedImplants, categoryFilter, search]);

  const openCreate = () => {
    setEditingItem(null);
    setForm(EMPTY_ITEM);
    setItemModalOpen(true);
  };

  const openEdit = (item: InventoryItem) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      icon: item.icon,
      imageUrl: item.imageUrl ?? "",
      description: item.description,
      quantity: item.quantity,
      weight: item.weight,
      category: item.category,
      specialEffects: item.specialEffects,
      equipped: item.equipped,
    });
    setItemModalOpen(true);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editingItem) {
      updateInventoryItem(editingItem.id, form);
    } else {
      addInventoryItem(form);
    }
    setItemModalOpen(false);
  };

  const handleEddiesSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Math.abs(parseFloat(eddiesAmount) || 0);
    if (amount <= 0) return;
    const res =
      eddiesModal === "credit"
        ? addEddies(amount, eddiesReason || "Crédito manual de Eddies")
        : removeEddies(amount, eddiesReason || "Gasto manual de Eddies");
    if (res.ok) {
      setEddiesAmount("");
      setEddiesReason("");
      setEddiesModal(null);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        tag="Módulo 08 // Logística & Economia"
        title="Inventário & Eddies"
        subtitle="Gerencie equipamentos, peso carregado, implantes armazenados e toda a movimentação financeira em Eddies (€$)."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-[#fcee0a] text-black font-mono-tech text-xs font-bold uppercase hover:bg-[#e5d806] cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Adicionar Item
          </button>
        }
      />

      {/* Top Row: Eddies Wallet & Carrying Capacity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Eddies Wallet */}
        <div className="lg:col-span-7 cyber-panel p-5 rounded-sm border-l-2 border-l-[#fcee0a] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-mono-tech uppercase tracking-[0.2em] text-[#fcee0a] flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5" /> Carteira Digital // Eurodólares
              </div>
              <div className="text-3xl sm:text-4xl font-mono-tech font-extrabold text-white mt-1">
                {formatEddies(activeCharacter.eddies)}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setEddiesAmount("");
                  setEddiesReason("");
                  setEddiesModal("credit");
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xs bg-[#22c55e]/15 border border-[#22c55e]/50 text-[#86efac] hover:bg-[#22c55e] hover:text-black font-mono-tech text-xs font-bold uppercase transition-colors cursor-pointer"
              >
                <ArrowDownLeft className="w-3.5 h-3.5" /> Adicionar Eddies
              </button>
              <button
                type="button"
                onClick={() => {
                  setEddiesAmount("");
                  setEddiesReason("");
                  setEddiesModal("debit");
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xs bg-[#ff003c]/15 border border-[#ff003c]/50 text-[#ff8aa3] hover:bg-[#ff003c] hover:text-white font-mono-tech text-xs font-bold uppercase transition-colors cursor-pointer"
              >
                <ArrowUpRight className="w-3.5 h-3.5" /> Remover Eddies
              </button>
              <button
                type="button"
                onClick={() => setShowTxHistory((v) => !v)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xs border border-[#363d4f] bg-[#10131b] text-slate-300 hover:border-[#00f0ff] hover:text-[#00f0ff] font-mono-tech text-xs uppercase transition-colors cursor-pointer"
              >
                <History className="w-3.5 h-3.5" /> Extrato (
                {activeCharacter.eddiesTransactions.length})
              </button>
            </div>
          </div>

          {showTxHistory && (
            <div className="pt-3 border-t border-[#252a36] space-y-2 max-h-56 overflow-y-auto pr-1 animate-tab-in">
              {activeCharacter.eddiesTransactions.length === 0 ? (
                <p className="text-xs font-mono-tech text-slate-500 text-center py-4">
                  Nenhuma transação registrada.
                </p>
              ) : (
                activeCharacter.eddiesTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 p-2 rounded-xs bg-[#090b10] border border-[#222733] text-xs"
                  >
                    <div className="min-w-0">
                      <div className="text-slate-200 truncate">{tx.reason}</div>
                      <div className="text-[10px] font-mono-tech text-slate-500">
                        {formatTimestampPt(tx.timestamp)} • Saldo:{" "}
                        {formatEddies(tx.resultingBalance)}
                      </div>
                    </div>
                    <span
                      className={`font-mono-tech font-bold shrink-0 ${
                        tx.type === "credit"
                          ? "text-[#22c55e]"
                          : "text-[#ff003c]"
                      }`}
                    >
                      {tx.type === "credit" ? "+" : "-"}
                      {formatEddies(tx.amount)}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Carrying Capacity */}
        <div className="lg:col-span-5 cyber-panel p-5 rounded-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#00f0ff]" />
              <span className="text-xs font-mono-tech uppercase tracking-wider text-white">
                Capacidade de Carga
              </span>
            </div>
            <label className="flex items-center gap-1.5 text-[11px] font-mono-tech text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={activeCharacter.carryCapacity.enabled}
                onChange={(e) =>
                  updateCarryCapacity({ enabled: e.target.checked })
                }
                className="accent-[#00f0ff]"
              />
              Ativar Limite
            </label>
          </div>

          <div className="flex items-end justify-between gap-3">
            <div>
              <div
                className={`text-2xl font-mono-tech font-extrabold ${
                  derived.carryWeight.overloaded
                    ? "text-[#ff003c]"
                    : "text-white"
                }`}
              >
                {derived.carryWeight.totalWeight} kg
                {activeCharacter.carryCapacity.enabled && (
                  <span className="text-slate-500 text-base">
                    {" "}
                    / {derived.carryWeight.maxWeight} kg
                  </span>
                )}
              </div>
              <div className="text-[10px] font-mono-tech text-slate-500 mt-0.5">
                Itens: {derived.carryWeight.inventoryWeight} kg • Implantes guardados:{" "}
                {derived.carryWeight.storedImplantsWeight} kg
              </div>
            </div>

            {activeCharacter.carryCapacity.enabled && (
              <div className="w-24">
                <span className="text-[9px] font-mono-tech uppercase text-slate-500 block">
                  LIMITE (KG)
                </span>
                <input
                  type="number"
                  min={1}
                  step="0.5"
                  value={activeCharacter.carryCapacity.maxWeight}
                  onChange={(e) =>
                    updateCarryCapacity({
                      maxWeight: Math.max(1, parseFloat(e.target.value) || 1),
                    })
                  }
                  className="mt-0.5 w-full bg-[#090b10] border border-[#2a303f] rounded-xs px-2 py-1 font-mono-tech text-xs text-white"
                />
              </div>
            )}
          </div>

          {activeCharacter.carryCapacity.enabled && (
            <ProgressBar
              value={derived.carryWeight.totalWeight}
              max={derived.carryWeight.maxWeight}
              color={derived.carryWeight.overloaded ? "#ff003c" : "#00f0ff"}
            />
          )}
        </div>
      </div>

      {/* Filter & Search */}
      <div className="space-y-3">
        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar item ou implante armazenado..."
            className={`${INPUT_CLASS} pl-9`}
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`px-2.5 py-1.5 rounded-xs text-[11px] font-mono-tech uppercase border cursor-pointer ${
              categoryFilter === "all"
                ? "bg-[#fcee0a] text-black border-[#fcee0a] font-bold"
                : "bg-[#10131b] text-slate-300 border-[#252a36]"
            }`}
          >
            Todos ({activeCharacter.inventory.length + storedImplants.length})
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1.5 rounded-xs text-[11px] font-mono-tech uppercase border cursor-pointer ${
                categoryFilter === cat
                  ? "bg-[#fcee0a] text-black border-[#fcee0a] font-bold"
                  : "bg-[#10131b] text-slate-300 border-[#252a36]"
              }`}
            >
              {INVENTORY_CATEGORY_LABELS[cat]}
              {cat === "cyberimplants" && storedImplants.length > 0
                ? ` (${storedImplants.length})`
                : ""}
            </button>
          ))}
        </div>
      </div>

      {/* Synced Uninstalled Cyberimplants in Inventory */}
      {filteredStoredImplants.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono-tech uppercase tracking-wider text-[#00f0ff] flex items-center gap-1.5">
              <Cpu className="w-4 h-4" /> Implantes Cibernéticos Armazenados
              (Sincronizado com Módulo Ciberimplantes)
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab("cyberimplants")}
              className="text-xs font-mono-tech text-slate-400 hover:text-[#00f0ff] cursor-pointer"
            >
              Abrir Módulo Ciberimplantes →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredStoredImplants.map((imp) => (
              <div
                key={imp.id}
                className="cyber-panel p-4 rounded-sm border-[#00f0ff]/35 flex flex-col justify-between space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-2 rounded-xs bg-[#00f0ff]/10 border border-[#00f0ff]/40 text-[#00f0ff]">
                      <DynamicIcon name={imp.icon} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-white truncate">
                        {imp.name}
                      </div>
                      <div className="text-[10px] font-mono-tech text-slate-400">
                        {IMPLANT_CATEGORY_META[imp.category].label} •{" "}
                        {imp.capacityCost} CAP • {imp.weight} kg
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono-tech px-1.5 py-0.5 rounded-xs bg-[#00f0ff]/10 text-[#00f0ff] border border-[#00f0ff]/30 shrink-0">
                    IMPLANTE
                  </span>
                </div>

                {imp.description && (
                  <p className="text-xs text-slate-400 line-clamp-2">
                    {imp.description}
                  </p>
                )}

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#222733]">
                  <span className="text-[11px] font-mono-tech text-slate-400">
                    Instalação:{" "}
                    <strong className="text-[#fcee0a]">
                      {imp.installCost > 0
                        ? formatEddies(imp.installCost)
                        : "Grátis"}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => installImplant(imp.id, true)}
                    className="px-3 py-1.5 rounded-xs bg-[#00f0ff] text-black font-mono-tech text-xs font-bold uppercase hover:bg-[#3bf4ff] cursor-pointer"
                  >
                    Instalar Agora
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Standard Inventory Items */}
      {filteredItems.length === 0 && filteredStoredImplants.length === 0 ? (
        <div className="cyber-panel p-10 rounded-sm text-center space-y-3">
          <Backpack className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm text-slate-400">
            Nenhum item encontrado no inventário.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className={`cyber-panel cyber-panel-hover p-4 rounded-sm flex flex-col justify-between space-y-3 ${
                item.equipped ? "border-[#fcee0a]/60" : ""
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xs bg-[#0b0e15] border border-[#2b3140] overflow-hidden shrink-0 flex items-center justify-center text-[#fcee0a]">
                      <SafeCyberImage
                        src={item.imageUrl}
                        alt={item.name}
                        fallback={<DynamicIcon name={item.icon} className="w-4 h-4" />}
                      />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-white truncate">
                        {item.name}
                      </h4>
                      <div className="text-[10px] font-mono-tech text-slate-400">
                        {INVENTORY_CATEGORY_LABELS[item.category]} •{" "}
                        {item.weight} kg/un
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleItemEquipped(item.id)}
                    className={`shrink-0 px-2 py-1 rounded-xs text-[10px] font-mono-tech uppercase border flex items-center gap-1 cursor-pointer transition-colors ${
                      item.equipped
                        ? "bg-[#fcee0a] text-black border-[#fcee0a] font-bold"
                        : "bg-[#090b10] text-slate-400 border-[#2d3343] hover:text-white"
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    {item.equipped ? "Equipado" : "Equipar"}
                  </button>
                </div>

                {item.description && (
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {item.description}
                  </p>
                )}

                {item.specialEffects && (
                  <div className="text-[11px] text-slate-300 bg-[#0d111a] border-l-2 border-[#fcee0a] px-2 py-1">
                    {item.specialEffects}
                  </div>
                )}
              </div>

              {/* Quantity & CRUD */}
              <div className="pt-3 border-t border-[#222733] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => adjustItemQuantity(item.id, -1)}
                    className="w-7 h-7 flex items-center justify-center rounded-xs border border-[#363d4f] text-slate-300 hover:border-[#ff003c] hover:text-[#ff003c] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="min-w-[36px] text-center font-mono-tech font-bold text-sm text-white">
                    x{item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => adjustItemQuantity(item.id, 1)}
                    className="w-7 h-7 flex items-center justify-center rounded-xs border border-[#363d4f] text-slate-300 hover:border-[#22c55e] hover:text-[#22c55e] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[10px] font-mono-tech text-slate-500 ml-1">
                    ({(item.weight * item.quantity).toFixed(1)} kg)
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => duplicateInventoryItem(item.id)}
                    className="p-1.5 rounded-xs border border-[#2a303f] text-slate-400 hover:text-[#00f0ff] cursor-pointer"
                    title="Duplicar"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="p-1.5 rounded-xs border border-[#2a303f] text-slate-400 hover:text-[#fcee0a] cursor-pointer"
                    title="Editar"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="p-1.5 rounded-xs border border-[#2a303f] text-slate-400 hover:text-[#ff003c] cursor-pointer"
                    title="Excluir"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Item Modal */}
      <CyberModal
        open={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={editingItem ? "Editar Item" : "Adicionar Item ao Inventário"}
      >
        <form onSubmit={handleSaveItem} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Nome do Item *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Ex: Granada EMP, Kit de Reparo..."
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
                    category: e.target.value as InventoryCategory,
                  }))
                }
                className={INPUT_CLASS}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {INVENTORY_CATEGORY_LABELS[c]}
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Quantidade</label>
              <input
                type="number"
                min={0}
                value={form.quantity}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    quantity: Math.max(0, parseInt(e.target.value, 10) || 0),
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Peso Unitário (kg)</label>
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
            <label className={LABEL_CLASS}>Efeitos / Propriedades Especiais</label>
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
              checked={form.equipped}
              onChange={(e) =>
                setForm((f) => ({ ...f, equipped: e.target.checked }))
              }
              className="accent-[#fcee0a]"
            />
            Marcar item como equipado (aparece na Visão Geral)
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setItemModalOpen(false)}
              className="px-4 py-2 text-xs font-mono-tech uppercase border border-[#363d4f] text-slate-300 rounded-sm cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-mono-tech font-bold uppercase bg-[#fcee0a] text-black rounded-sm hover:bg-[#e5d806] cursor-pointer"
            >
              Salvar Item
            </button>
          </div>
        </form>
      </CyberModal>

      {/* Eddies Credit/Debit Modal */}
      <CyberModal
        open={Boolean(eddiesModal)}
        onClose={() => setEddiesModal(null)}
        title={
          eddiesModal === "credit" ? "Adicionar Eddies (€$)" : "Remover Eddies (€$)"
        }
        subtitle={`Saldo atual: ${formatEddies(activeCharacter.eddies)}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleEddiesSubmit} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Valor (€$) *</label>
            <input
              type="number"
              required
              min={1}
              value={eddiesAmount}
              onChange={(e) => setEddiesAmount(e.target.value)}
              placeholder="Ex: 1500"
              className={`${INPUT_CLASS} font-mono-tech text-lg`}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Descrição / Motivo</label>
            <input
              type="text"
              value={eddiesReason}
              onChange={(e) => setEddiesReason(e.target.value)}
              placeholder={
                eddiesModal === "credit"
                  ? "Ex: Pagamento de contrato, venda de dados..."
                  : "Ex: Compra de munição, suborno, ripperdoc..."
              }
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEddiesModal(null)}
              className="px-4 py-2 text-xs font-mono-tech uppercase border border-[#363d4f] text-slate-300 rounded-sm cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={`px-4 py-2 text-xs font-mono-tech font-bold uppercase rounded-sm cursor-pointer ${
                eddiesModal === "credit"
                  ? "bg-[#22c55e] text-black"
                  : "bg-[#ff003c] text-white"
              }`}
            >
              {eddiesModal === "credit" ? "Creditar" : "Debitar"}
            </button>
          </div>
        </form>
      </CyberModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteInventoryItem(deleteTarget.id);
        }}
        title="Excluir Item"
        description={`Remover permanentemente "${deleteTarget?.name}" do inventário?`}
      />
    </div>
  );
}
