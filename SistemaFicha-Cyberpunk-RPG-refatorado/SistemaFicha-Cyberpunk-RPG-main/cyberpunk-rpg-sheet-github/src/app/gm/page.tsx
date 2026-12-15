"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  LayoutGrid,
  PanelRightClose,
  PanelRightOpen,
  RefreshCw,
  Search,
  ShieldAlert,
  Users,
} from "lucide-react";
import type { CharacterSummaryRow } from "@/types/database";
import { useAuth } from "@/context/AuthContext";
import { useGMRoster } from "@/hooks/useGMRoster";
import {
  PresenceDot,
  TopPlatformNav,
} from "@/components/layout/TopPlatformNav";
import { GMCharacterCard } from "@/components/gm/GMCharacterCard";
import { GMTelemetrySidebar } from "@/components/gm/GMTelemetrySidebar";
import { INPUT_CLASS } from "@/components/ui/CyberUi";

type RosterFilter = "all" | "online";

export default function GMCommandCenterPage() {
  const { profile, isGM, loading: authLoading } = useAuth();
  const {
    characters,
    profiles,
    loading,
    refreshing,
    error,
    realtimeStatus,
    onlineUserIds,
    telemetry,
    reload,
  } = useGMRoster(!authLoading && isGM);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<RosterFilter>("all");
  const [viewMode, setViewMode] = useState<"grid" | "grouped">("grid");
  const [feedOpen, setFeedOpen] = useState(true);

  const filteredCharacters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return characters.filter((char) => {
      const ownerName = char.owner?.display_name ?? "";
      const isOnline = onlineUserIds.has(char.owner_id);

      if (filter === "online" && !isOnline) return false;

      if (q) {
        const haystack = [
          char.name,
          char.street_name,
          ownerName,
          char.last_change_summary ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [characters, filter, onlineUserIds, search]);

  const groupedByPlayer = useMemo(() => {
    const groups = new Map<
      string,
      {
        ownerId: string;
        ownerName: string;
        ownerEmail: string;
        online: boolean;
        characters: CharacterSummaryRow[];
      }
    >();

    for (const char of filteredCharacters) {
      const existing = groups.get(char.owner_id);
      if (existing) {
        existing.characters.push(char);
      } else {
        groups.set(char.owner_id, {
          ownerId: char.owner_id,
          ownerName: char.owner?.display_name ?? "Operador",
          ownerEmail: char.owner?.email ?? "",
          online: onlineUserIds.has(char.owner_id),
          characters: [char],
        });
      }
    }

    return Array.from(groups.values()).sort((a, b) =>
      a.ownerName.localeCompare(b.ownerName)
    );
  }, [filteredCharacters, onlineUserIds]);

  const onlinePlayersCount = useMemo(
    () => profiles.filter((p) => onlineUserIds.has(p.id)).length,
    [onlineUserIds, profiles]
  );

  if (!authLoading && profile && !isGM) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="cyber-panel p-8 rounded-sm border border-[#ff003c] max-w-md text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-[#ff003c] mx-auto" />
          <h1 className="text-xl font-bold uppercase text-white">
            403 // Acesso Restrito ao Mestre
          </h1>
          <Link
            href="/characters"
            className="inline-block px-4 py-2 rounded-sm bg-[#fcee0a] text-black font-mono-tech text-xs font-bold uppercase"
          >
            Ir para Meus Personagens
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <TopPlatformNav realtimeStatus={realtimeStatus} />

      <div className="flex-1 max-w-[1540px] w-full mx-auto px-4 sm:px-6 py-6 flex flex-col xl:flex-row gap-6 animate-tab-in">
        <div className="flex-1 min-w-0 space-y-5">
          {/* GM Header */}
          <div className="cyber-panel rounded-sm p-5 border-l-4 border-l-[#ff003c] bg-gradient-to-r from-[#1c0b11] via-[#11131a] to-[#17120a]">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-[10px] font-mono-tech uppercase tracking-[0.24em] text-[#ff8aa3] font-bold">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#ff003c]" />
                  CLEARANCE // GAME MASTER COMMAND CENTER
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold uppercase text-white mt-1">
                  Central de Comando do Mestre
                </h1>
                <p className="text-xs text-slate-300 mt-1">
                  Listagem leve de jogadores e fichas. Abra qualquer ficha para
                  inspecionar e editar todos os dados completos.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="px-3 py-2 rounded-xs bg-[#090b10] border border-[#2d3343] text-center min-w-[82px]">
                  <div className="text-[9px] font-mono-tech text-slate-500">
                    JOGADORES
                  </div>
                  <div className="text-lg font-mono-tech font-bold text-white">
                    {profiles.length}
                  </div>
                </div>
                <div className="px-3 py-2 rounded-xs bg-[#090b10] border border-[#22c55e]/40 text-center min-w-[82px]">
                  <div className="text-[9px] font-mono-tech text-[#86efac]">
                    RECENTES
                  </div>
                  <div className="text-lg font-mono-tech font-bold text-[#22c55e]">
                    {onlinePlayersCount}
                  </div>
                </div>
                <div className="px-3 py-2 rounded-xs bg-[#090b10] border border-amber-400/40 text-center min-w-[82px]">
                  <div className="text-[9px] font-mono-tech text-amber-300">
                    FICHAS
                  </div>
                  <div className="text-lg font-mono-tech font-bold text-amber-400">
                    {characters.length}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void reload()}
                  disabled={refreshing}
                  className="p-2.5 rounded-xs border border-[#363d4f] bg-[#10131b] text-slate-300 hover:border-[#fcee0a] hover:text-[#fcee0a] disabled:opacity-50 cursor-pointer"
                  title="Atualizar dados do banco"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setFeedOpen((v) => !v)}
                  className="flex items-center gap-1.5 px-3 py-2.5 rounded-xs border border-[#00f0ff]/40 bg-[#00f0ff]/10 text-[#00f0ff] font-mono-tech text-xs uppercase cursor-pointer"
                >
                  {feedOpen ? (
                    <PanelRightClose className="w-4 h-4" />
                  ) : (
                    <PanelRightOpen className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">Telemetria</span>
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-sm bg-[#ff003c]/15 border border-[#ff003c]/50 text-xs font-mono-tech text-[#ff8aa3]">
              {error}
            </div>
          )}

          {/* Filter & View Controls */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filtrar por jogador, personagem, codinome ou última ação..."
                  className={`${INPUT_CLASS} pl-9`}
                />
              </div>

              <div className="flex rounded-xs border border-[#2b3140] overflow-hidden text-xs font-mono-tech shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`flex items-center gap-1.5 px-3 py-2 uppercase cursor-pointer ${
                    viewMode === "grid"
                      ? "bg-[#fcee0a] text-black font-bold"
                      : "bg-[#10131b] text-slate-300"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Grade Tática
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grouped")}
                  className={`flex items-center gap-1.5 px-3 py-2 uppercase cursor-pointer ${
                    viewMode === "grouped"
                      ? "bg-[#fcee0a] text-black font-bold"
                      : "bg-[#10131b] text-slate-300"
                  }`}
                >
                  <Users className="w-3.5 h-3.5" /> Por Jogador
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: `Todas as Fichas (${characters.length})` },
                  { id: "online", label: "Jogadores Ativos" },
                ] as Array<{ id: RosterFilter; label: string }>
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xs text-[11px] font-mono-tech uppercase border cursor-pointer ${
                    filter === f.id
                      ? "bg-[#ff003c] text-white border-[#ff003c] font-bold"
                      : "bg-[#10131b] text-slate-300 border-[#252a36] hover:border-slate-500"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="cyber-panel h-52 rounded-sm animate-pulse bg-[#11141c]"
                />
              ))}
            </div>
          ) : filteredCharacters.length === 0 ? (
            <div className="cyber-panel p-12 rounded-sm text-center space-y-2">
              <AlertTriangle className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-sm text-slate-400">
                Nenhuma ficha encontrada para o filtro selecionado.
              </p>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
              {filteredCharacters.map((char) => (
                <GMCharacterCard
                  key={char.id}
                  character={char}
                  online={onlineUserIds.has(char.owner_id)}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-6">
              {groupedByPlayer.map((group) => (
                <section key={group.ownerId} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#252a36]">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-bold text-white uppercase">
                        {group.ownerName}
                      </span>
                      <span className="text-xs font-mono-tech text-slate-500">
                        {group.ownerEmail}
                      </span>
                      <PresenceDot online={group.online} />
                    </div>
                    <span className="text-[11px] font-mono-tech text-slate-400">
                      {group.characters.length} personagem(ns)
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
                    {group.characters.map((char) => (
                      <GMCharacterCard
                        key={char.id}
                        character={char}
                        online={group.online}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        {feedOpen && <GMTelemetrySidebar telemetry={telemetry} />}
      </div>
    </div>
  );
}
