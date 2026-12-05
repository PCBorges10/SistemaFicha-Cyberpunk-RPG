"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  Coins,
  Copy,
  Cpu,
  Download,
  Heart,
  Plus,
  RefreshCw,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  User,
  Zap,
} from "lucide-react";
import { CharacterRowWithOwner } from "@/types/database";
import { useAuth } from "@/context/AuthContext";
import {
  createCharacterRecord,
  deleteCharacterRecord,
  duplicateCharacterRecord,
  getLastCharacterId,
  listMyCharacters,
  rememberLastCharacterId,
} from "@/lib/repositories/characterRepository";
import { computeDerivedStats } from "@/lib/calculations";
import {
  createBlankCharacter,
  createSampleCharacter,
} from "@/lib/defaultData";
import { exportCharacterAsJson, parseImportedJson } from "@/lib/storage";
import { formatEddies, formatTimestampPt } from "@/lib/icons";
import { TopPlatformNav } from "@/components/layout/TopPlatformNav";
import {
  ConfirmModal,
  CyberModal,
  INPUT_CLASS,
  LABEL_CLASS,
  ProgressBar,
  SectionHeader,
} from "@/components/ui/CyberUi";

export default function CharactersHubPage() {
  const router = useRouter();
  const { user, profile, loading: authLoading } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [characters, setCharacters] = useState<CharacterRowWithOwner[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  // Create Modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newStreetName, setNewStreetName] = useState("");
  const [newOccupation, setNewOccupation] = useState("");
  const [templateMode, setTemplateMode] = useState<"starter" | "blank">(
    "starter"
  );

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] =
    useState<CharacterRowWithOwner | null>(null);

  const loadRoster = useCallback(async (showSpinner = true) => {
    if (!user) return;
    if (showSpinner) setLoading(true);
    try {
      const list = await listMyCharacters();
      setCharacters(list);
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Não foi possível carregar suas fichas.",
      });
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading && user) {
      void loadRoster(true);
    }
  }, [authLoading, loadRoster, user]);

  // Keep player roster refreshed in background while visible
  useEffect(() => {
    if (!user) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadRoster(false);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [loadRoster, user]);

  const lastCharId = user ? getLastCharacterId(user.id) : null;
  const lastCharacter = characters.find((c) => c.id === lastCharId) ?? null;

  const openSheet = (id: string) => {
    if (user) rememberLastCharacterId(user.id, id);
    router.push(`/sheet/${id}`);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusyAction("create");
    setFeedback(null);
    try {
      const baseSheet =
        templateMode === "starter"
          ? createSampleCharacter()
          : createBlankCharacter(newName.trim() || "Novo Runner");

      baseSheet.identity = {
        ...baseSheet.identity,
        name: newName.trim() || baseSheet.identity.name,
        streetName: newStreetName.trim() || baseSheet.identity.streetName,
        occupation: newOccupation.trim() || baseSheet.identity.occupation,
      };

      const created = await createCharacterRecord({
        sheet: baseSheet,
        lastChangeSummary: "Operador criado no Hub de Personagens",
      });

      setCreateOpen(false);
      setNewName("");
      setNewStreetName("");
      setNewOccupation("");
      rememberLastCharacterId(user.id, created.id);
      router.push(`/sheet/${created.id}`);
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Erro ao criar personagem.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleDuplicate = async (char: CharacterRowWithOwner) => {
    if (!user) return;
    setBusyAction(char.id);
    setFeedback(null);
    try {
      const cloned = await duplicateCharacterRecord(char.id);
      setCharacters((prev) => [cloned, ...prev]);
      setFeedback({
        type: "success",
        message: `Ficha "${cloned.name}" duplicada com sucesso.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Erro ao duplicar ficha.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusyAction(deleteTarget.id);
    setFeedback(null);
    try {
      await deleteCharacterRecord(deleteTarget.id);
      setCharacters((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      setFeedback({
        type: "success",
        message: `Operador "${deleteTarget.name}" removido permanentemente.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Erro ao excluir ficha.",
      });
    } finally {
      setBusyAction(null);
      setDeleteTarget(null);
    }
  };

  const handleExportOne = (char: CharacterRowWithOwner) => {
    const json = exportCharacterAsJson(char.sheet_data);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const safe = (char.street_name || char.name || "operador")
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, "-");
    a.download = `ficha-${safe}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;

    const text = await file.text();
    const parsed = parseImportedJson(text);
    if (parsed.kind === "error") {
      setFeedback({ type: "error", message: parsed.message });
      return;
    }

    setBusyAction("import");
    setFeedback(null);
    try {
      const sheetsToImport =
        parsed.kind === "single" ? [parsed.character] : parsed.characters;

      const createdList: CharacterRowWithOwner[] = [];
      for (const sheet of sheetsToImport) {
        const created = await createCharacterRecord({
          sheet,
          lastChangeSummary: "Importado via backup JSON",
        });
        createdList.push(created);
      }

      setCharacters((prev) => [...createdList, ...prev]);
      setFeedback({
        type: "success",
        message: `${createdList.length} ficha(s) importada(s) para sua conta.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Falha ao importar JSON.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopPlatformNav realtimeStatus="live" />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6 animate-tab-in">
        <SectionHeader
          tag={`Operative Roster // ${profile?.display_name ?? "Operador"}`}
          title="Meus Personagens"
          subtitle="Selecione um operador para abrir a ficha em tempo real, crie novos personagens ou importe backups JSON."
          actions={
            <>
              <button
                type="button"
                onClick={() => void loadRoster(true)}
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

        {/* Quick Resume Banner */}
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

        {/* Roster Grid */}
        {loading || authLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="cyber-panel p-5 rounded-sm h-64 animate-pulse bg-[#11141c]"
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
                Crie seu primeiro personagem Cyberpunk (em branco ou com o modelo pré-configurado completo) ou importe uma ficha JSON existente.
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
            {characters.map((char) => {
              const sheet = char.sheet_data;
              const derived = computeDerivedStats(sheet);
              const busy = busyAction === char.id;

              return (
                <div
                  key={char.id}
                  className="cyber-panel cyber-panel-hover rounded-sm p-5 flex flex-col justify-between space-y-4 border-t-2 border-t-[#fcee0a]"
                >
                  <div className="space-y-4">
                    <div className="flex items-start gap-3.5">
                      <div className="w-16 h-16 rounded-sm bg-[#090b10] border border-[#2d3343] overflow-hidden shrink-0 flex items-center justify-center font-mono-tech font-bold text-[#fcee0a]">
                        {sheet.identity.portrait ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={sheet.identity.portrait}
                            alt={char.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          (char.street_name || char.name || "?")
                            .slice(0, 2)
                            .toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        {char.street_name && (
                          <span className="inline-block text-[10px] font-mono-tech uppercase px-1.5 py-0.5 rounded-xs bg-[#00f0ff]/10 text-[#00f0ff] border border-[#00f0ff]/35 mb-1">
                            {char.street_name}
                          </span>
                        )}
                        <h3 className="text-lg font-extrabold text-white truncate leading-tight">
                          {char.name}
                        </h3>
                        <p className="text-xs text-slate-400 truncate mt-0.5">
                          {sheet.identity.occupation || "Sem ocupação"} •{" "}
                          {sheet.identity.faction ||
                            sheet.identity.origin ||
                            "Independente"}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5 bg-[#090b10] border border-[#222733] p-3 rounded-xs">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-mono-tech">
                          <span className="flex items-center gap-1 text-[#ff8aa3]">
                            <Heart className="w-3 h-3 text-[#ff003c]" /> PV
                          </span>
                          <span className="font-bold text-white">
                            {sheet.hp.current} / {derived.maxHp.final}
                          </span>
                        </div>
                        <ProgressBar
                          value={sheet.hp.current}
                          max={derived.maxHp.final}
                          color="#ff003c"
                          height="h-1.5"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-mono-tech">
                          <span className="flex items-center gap-1 text-[#67e8f9]">
                            <Zap className="w-3 h-3 text-[#00f0ff]" /> PE
                          </span>
                          <span className="font-bold text-white">
                            {sheet.ep.current} / {derived.maxEp.final}
                          </span>
                        </div>
                        <ProgressBar
                          value={sheet.ep.current}
                          max={derived.maxEp.final}
                          color="#00f0ff"
                          height="h-1.5"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#1d222e] text-[11px] font-mono-tech">
                        <div>
                          <span className="text-[9px] text-slate-500 flex items-center gap-1">
                            <Shield className="w-2.5 h-2.5 text-[#fcee0a]" /> DEF
                          </span>
                          <span className="font-bold text-[#fcee0a]">
                            {derived.defense.final}
                          </span>
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-500 flex items-center gap-1">
                            <Cpu className="w-2.5 h-2.5 text-[#00f0ff]" /> CAP
                          </span>
                          <span className="font-bold text-slate-200">
                            {derived.cybernetics.usedCapacity}/
                            {derived.cybernetics.effectiveMaxCapacity}
                          </span>
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-500 flex items-center gap-1">
                            <Coins className="w-2.5 h-2.5 text-[#fcee0a]" /> €$
                          </span>
                          <span className="font-bold text-white truncate block">
                            {formatEddies(sheet.eddies)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono-tech text-slate-500">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Atualizado: {formatTimestampPt(char.updated_at)}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#222733] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => openSheet(char.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xs bg-[#fcee0a] text-black font-mono-tech text-xs font-extrabold uppercase tracking-wider hover:bg-[#e5d806] transition-colors cursor-pointer"
                    >
                      Abrir Ficha <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleExportOne(char)}
                        className="p-2 rounded-xs border border-[#2a303f] text-slate-400 hover:text-[#fcee0a] cursor-pointer"
                        title="Exportar Backup JSON"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDuplicate(char)}
                        className="p-2 rounded-xs border border-[#2a303f] text-slate-400 hover:text-[#00f0ff] cursor-pointer"
                        title="Duplicar Personagem"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setDeleteTarget(char)}
                        className="p-2 rounded-xs border border-[#2a303f] text-slate-400 hover:text-[#ff003c] cursor-pointer"
                        title="Excluir Personagem"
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
      </main>

      {/* Create Character Modal */}
      <CyberModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Criar Novo Operador"
        subtitle="O personagem será salvo no Netlify Database vinculado à sua conta."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Nome do Personagem *</label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ex: Kaelen Vance"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Codinome / Nome de Rua</label>
              <input
                type="text"
                value={newStreetName}
                onChange={(e) => setNewStreetName(e.target.value)}
                placeholder="Ex: VORTEX"
                className={`${INPUT_CLASS} font-mono-tech text-[#00f0ff]`}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Ocupação</label>
              <input
                type="text"
                value={newOccupation}
                onChange={(e) => setNewOccupation(e.target.value)}
                placeholder="Ex: Netrunner, Solo, Fixer..."
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className={LABEL_CLASS}>Modelo Inicial da Ficha</label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTemplateMode("starter")}
                className={`p-3 rounded-sm border text-left transition-all cursor-pointer ${
                  templateMode === "starter"
                    ? "border-[#fcee0a] bg-[#fcee0a]/10"
                    : "border-[#2a303f] bg-[#090b10] hover:border-slate-500"
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-mono-tech font-bold uppercase text-[#fcee0a]">
                  <Sparkles className="w-3.5 h-3.5" /> Modelo Cyberpunk
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Vem pré-equipado com habilidades, quickhacks, armas e ciberimplantes de exemplo.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setTemplateMode("blank")}
                className={`p-3 rounded-sm border text-left transition-all cursor-pointer ${
                  templateMode === "blank"
                    ? "border-[#00f0ff] bg-[#00f0ff]/10"
                    : "border-[#2a303f] bg-[#090b10] hover:border-slate-500"
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-mono-tech font-bold uppercase text-[#00f0ff]">
                  <User className="w-3.5 h-3.5" /> Ficha em Branco
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Comece do zero com as 25 perícias padrão e atributos limpos.
                </p>
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-xs font-mono-tech uppercase border border-[#363d4f] text-slate-300 rounded-sm cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={busyAction === "create"}
              className="px-4 py-2 text-xs font-mono-tech font-bold uppercase bg-[#fcee0a] text-black rounded-sm hover:bg-[#e5d806] disabled:opacity-50 cursor-pointer"
            >
              {busyAction === "create" ? "Criando..." : "Criar & Abrir Ficha"}
            </button>
          </div>
        </form>
      </CyberModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        title="Confirmar Exclusão Permanente"
        description={`Tem certeza que deseja excluir permanentemente o personagem "${deleteTarget?.name}"? Todos os implantes, itens e históricos salvos no banco serão perdidos.`}
      />
    </div>
  );
}
