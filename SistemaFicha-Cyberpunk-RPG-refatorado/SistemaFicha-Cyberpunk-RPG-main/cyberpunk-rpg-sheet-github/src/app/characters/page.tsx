"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Plus,
  RefreshCw,
  Upload,
  User,
} from "lucide-react";
import type { CharacterSummaryRow } from "@/types/database";
import type { CharacterSheet } from "@/types/rpg";
import { useAuth } from "@/context/AuthContext";
import { useCharacterRoster } from "@/hooks/useCharacterRoster";
import {
  getLastCharacterId,
  rememberLastCharacterId,
} from "@/lib/preferences";
import { TopPlatformNav } from "@/components/layout/TopPlatformNav";
import { CharacterCard } from "@/components/characters/CharacterCard";
import { CreateCharacterModal } from "@/components/characters/CreateCharacterModal";
import { ConfirmModal, SectionHeader } from "@/components/ui/CyberUi";

export default function CharactersHubPage() {
  const router = useRouter();
  const { user, profile, loading: authLoading } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    characters,
    loading,
    busyAction,
    feedback,
    reload,
    createCharacter,
    duplicateCharacter,
    deleteCharacter,
    exportCharacterById,
    importJsonText,
  } = useCharacterRoster(!authLoading && Boolean(user));

  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] =
    useState<CharacterSummaryRow | null>(null);

  const lastCharId = user ? getLastCharacterId(user.id) : null;
  const lastCharacter = characters.find((c) => c.id === lastCharId) ?? null;

  const openSheet = (id: string) => {
    if (user) rememberLastCharacterId(user.id, id);
    router.push(`/sheet/${id}`);
  };

  const handleCreate = async (sheet: CharacterSheet) => {
    if (!user) return;
    const created = await createCharacter(
      sheet,
      "Operador criado no Hub de Personagens"
    );
    if (!created) return;
    setCreateOpen(false);
    rememberLastCharacterId(user.id, created.id);
    router.push(`/sheet/${created.id}`);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    await deleteCharacter(target);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;
    const text = await file.text();
    await importJsonText(text);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopPlatformNav realtimeStatus="live" />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6 animate-tab-in">
        <SectionHeader
          tag={`Operative Roster // ${profile?.display_name ?? "Operador"}`}
          title="Meus Personagens"
          subtitle="Selecione um operador para abrir a ficha, crie novos personagens ou importe backups JSON."
          actions={
            <>
              <button
                type="button"
                onClick={() => void reload(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-sm border border-[#363d4f] bg-[#10131b] text-slate-300 hover:border-[#00f0ff] hover:text-[#00f0ff] font-mono-tech text-xs uppercase cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Atualizar
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={busyAction === "import"}
                className="flex items-center gap-1.5 px-3 py-2 rounded-sm border border-[#00f0ff]/40 bg-[#00f0ff]/10 text-[#00f0ff] hover:bg-[#00f0ff]/20 font-mono-tech text-xs uppercase cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Importar JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportJson}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#fcee0a] text-black font-mono-tech text-xs font-extrabold uppercase tracking-wider hover:bg-[#e5d806] neon-yellow-glow cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Novo Personagem
              </button>
            </>
          }
        />

        {feedback && (
          <div
            className={`p-3.5 rounded-sm border text-xs font-mono-tech ${
              feedback.type === "error"
                ? "bg-[#ff003c]/15 border-[#ff003c]/50 text-[#ff8aa3]"
                : "bg-[#22c55e]/15 border-[#22c55e]/50 text-[#86efac]"
            }`}
          >
            {feedback.message}
          </div>
        )}

        {lastCharacter && (
          <div className="cyber-panel p-4 rounded-sm border-l-2 border-l-[#00f0ff] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-mono-tech uppercase px-2 py-0.5 bg-[#00f0ff]/15 border border-[#00f0ff]/40 text-[#00f0ff] font-bold">
                ÚLTIMA SESSÃO
              </span>
              <span className="text-sm text-white font-bold">
                {lastCharacter.name}
                {lastCharacter.street_name && (
                  <span className="text-[#00f0ff] font-mono-tech ml-2 text-xs">
                    [{lastCharacter.street_name}]
                  </span>
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => openSheet(lastCharacter.id)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xs bg-[#00f0ff] text-black font-mono-tech text-xs font-bold uppercase hover:bg-[#3bf4ff] cursor-pointer"
            >
              Continuar Ficha <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {loading || authLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="cyber-panel p-5 rounded-sm h-52 animate-pulse bg-[#11141c]"
              />
            ))}
          </div>
        ) : characters.length === 0 ? (
          <div className="cyber-panel p-12 rounded-sm text-center space-y-4 border-dashed">
            <div className="w-16 h-16 mx-auto rounded-sm bg-[#fcee0a]/10 border border-[#fcee0a]/40 flex items-center justify-center text-[#fcee0a]">
              <User className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-bold uppercase text-white">
                Nenhum Operador Registrado
              </h2>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Crie seu primeiro personagem Cyberpunk (em branco ou com o
                modelo pré-configurado completo) ou importe uma ficha JSON
                existente.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-[#fcee0a] text-black font-mono-tech text-xs font-extrabold uppercase tracking-wider hover:bg-[#e5d806] cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Criar Primeiro Personagem
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {characters.map((char) => (
              <CharacterCard
                key={char.id}
                character={char}
                busy={busyAction === char.id}
                onOpen={openSheet}
                onExport={(id) => void exportCharacterById(id)}
                onDuplicate={(c) => void duplicateCharacter(c)}
                onRequestDelete={setDeleteTarget}
              />
            ))}
          </div>
        )}
      </main>

      <CreateCharacterModal
        open={createOpen}
        busy={busyAction === "create"}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreate}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Confirmar Exclusão Permanente"
        description={`Tem certeza que deseja excluir permanentemente o personagem "${deleteTarget?.name}"? Todos os implantes, itens e históricos salvos no banco serão perdidos.`}
      />
    </div>
  );
}
