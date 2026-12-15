"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Backpack,
  BookOpen,
  ChevronDown,
  Cpu,
  Crosshair,
  Download,
  Eye,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Save,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  User,
  Users,
  X,
} from "lucide-react";
import type { TabId } from "@/types/rpg";
import { useSheet } from "@/context/SheetContext";
import { useAuth } from "@/context/AuthContext";
import { CombatHud } from "@/components/layout/CombatHud";
import { NetworkStatusPill } from "@/components/layout/TopPlatformNav";
import { CharacterAvatar } from "@/components/ui/CharacterAvatar";
import { ToastStack } from "@/components/ui/CyberUi";
import { rememberLastCharacterId } from "@/lib/preferences";
import { downloadCharacterJson } from "@/lib/sheet/normalize";

const NAV_TABS: Array<{
  id: TabId;
  label: string;
  code: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "overview", label: "Visão Geral", code: "00", icon: LayoutDashboard },
  { id: "identity", label: "Identidade", code: "01", icon: User },
  { id: "attributes", label: "Atributos", code: "02", icon: SlidersHorizontal },
  { id: "status", label: "Status & PV/PE", code: "03", icon: Activity },
  { id: "skills", label: "Perícias", code: "04", icon: BookOpen },
  { id: "abilities", label: "Habilidades", code: "05", icon: Sparkles },
  { id: "attacks", label: "Ataques", code: "06", icon: Crosshair },
  { id: "quickhacks", label: "Quickhacks", code: "07", icon: Terminal },
  { id: "inventory", label: "Inventário & €$", code: "08", icon: Backpack },
  { id: "cyberimplants", label: "Ciberimplantes", code: "09", icon: Cpu },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, profile, isGM, signOut } = useAuth();
  const {
    characterId,
    activeCharacter,
    ownerProfile,
    switcherCharacters,
    isGmOverride,
    derived,
    activeTab,
    setActiveTab,
    realtimeStatus,
    hasUnsavedChanges,
    isRemotePulsing,
    gmInspecting,
    saveNow,
    refreshFromServer,
    notify,
  } = useSheet();

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleExportCurrent = () => {
    downloadCharacterJson(activeCharacter);
    notify("success", "Ficha exportada", "Backup JSON salvo no dispositivo.");
  };

  const handleSwitchCharacter = async (nextId: string) => {
    setSwitcherOpen(false);
    if (nextId === characterId) return;
    await saveNow();
    if (user) rememberLastCharacterId(user.id, nextId);
    router.push(`/sheet/${nextId}`);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 shrink-0 border-r border-[#252a36] bg-[#080a0f]/95 sticky top-0 h-screen">
        <div className="p-4 border-b border-[#252a36] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Link
              href={isGM ? "/gm" : "/characters"}
              className="flex items-center gap-2"
            >
              <div className="w-8 h-8 cyber-clip-sm bg-[#fcee0a] text-black flex items-center justify-center font-mono-tech font-extrabold text-sm">
                NS
              </div>
              <div>
                <div className="font-mono-tech font-bold text-sm tracking-[0.18em] text-white">
                  NETSHELL<span className="text-[#fcee0a]">.OS</span>
                </div>
                <div className="text-[9px] font-mono-tech text-slate-500">
                  CYBERNET // SUPABASE
                </div>
              </div>
            </Link>
          </div>

          <div className="flex items-center justify-between gap-1.5">
            <NetworkStatusPill status={realtimeStatus} />
            <div className="flex items-center gap-1">
              {hasUnsavedChanges && (
                <button
                  type="button"
                  onClick={() => void saveNow()}
                  className="p-1.5 rounded-xs border border-[#fcee0a]/60 bg-[#fcee0a]/10 text-[#fcee0a] hover:bg-[#fcee0a] hover:text-black transition-colors cursor-pointer"
                  title="Salvar alterações pendentes agora"
                >
                  <Save className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={() => void refreshFromServer()}
                className="p-1.5 rounded-xs border border-[#2a303f] text-slate-400 hover:border-[#00f0ff] hover:text-[#00f0ff] transition-colors cursor-pointer"
                title="Sincronizar ficha do servidor"
              >
                <RefreshCw className="w-3 h-3" />
              </button>
            </div>
          </div>

          {gmInspecting && !isGmOverride && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs border border-[#ff003c]/50 bg-[#ff003c]/10 text-[#ff8aa3] text-[9px] font-mono-tech uppercase"
              title="O Mestre inspecionou esta ficha recentemente"
            >
              <Eye className="w-3 h-3" /> GM ATIVO
            </span>
          )}

          {/* Hub & GM Shortcuts */}
          <div className={`grid gap-1.5 ${isGM ? "grid-cols-2" : "grid-cols-1"}`}>
            <Link
              href="/characters"
              className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xs bg-[#11141c] border border-[#2a303f] hover:border-[#fcee0a] text-[11px] font-mono-tech uppercase text-slate-200 hover:text-[#fcee0a] transition-colors"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Personagens</span>
            </Link>
            {isGM && (
              <Link
                href="/gm"
                className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xs bg-[#1a0d12] border border-[#ff003c]/50 hover:bg-[#ff003c] text-[11px] font-mono-tech uppercase text-[#ff8aa3] hover:text-white transition-colors"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Central GM</span>
              </Link>
            )}
          </div>

          {/* Active Character Quick Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setSwitcherOpen((v) => !v)}
              className="w-full flex items-center gap-2.5 p-2.5 rounded-sm bg-[#11141c] border border-[#252a36] hover:border-[#fcee0a]/60 transition-all text-left group cursor-pointer"
            >
              <CharacterAvatar
                src={activeCharacter.identity.portrait}
                name={activeCharacter.identity.name}
                streetName={activeCharacter.identity.streetName}
                sizeClass="w-9 h-9"
              />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-white truncate group-hover:text-[#fcee0a] transition-colors">
                  {activeCharacter.identity.name || "Sem Nome"}
                </div>
                <div className="text-[10px] font-mono-tech text-[#00f0ff] truncate">
                  {activeCharacter.identity.streetName || "Sem Codinome"}
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform ${
                  switcherOpen ? "rotate-180 text-[#fcee0a]" : ""
                }`}
              />
            </button>

            {switcherOpen && (
              <div className="absolute left-0 right-0 mt-1.5 z-50 cyber-panel rounded-sm border-[#363d4f] p-2 space-y-1 shadow-2xl">
                <div className="px-2 py-1 text-[9px] font-mono-tech uppercase text-slate-500">
                  Troca Rápida ({switcherCharacters.length})
                </div>
                <div className="max-h-48 overflow-y-auto space-y-1">
                  {switcherCharacters.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => void handleSwitchCharacter(c.id)}
                      className={`w-full text-left px-2.5 py-1.5 rounded-xs text-xs flex items-center justify-between gap-2 cursor-pointer ${
                        c.id === characterId
                          ? "bg-[#fcee0a]/15 text-[#fcee0a] font-bold"
                          : "text-slate-300 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <span className="truncate">{c.name}</span>
                      {c.street_name && (
                        <span className="text-[10px] font-mono-tech text-[#00f0ff] shrink-0">
                          {c.street_name}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                <div className="pt-1 border-t border-[#252a36]">
                  <Link
                    href="/characters"
                    onClick={() => setSwitcherOpen(false)}
                    className="block text-center py-1.5 text-[11px] font-mono-tech uppercase text-[#fcee0a] hover:bg-[#fcee0a]/10 rounded-xs"
                  >
                    Gerenciar Todos os Personagens →
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-sm text-xs font-mono-tech uppercase tracking-wider transition-all cursor-pointer ${
                  active
                    ? "bg-[#fcee0a] text-black font-bold neon-yellow-glow"
                    : "text-slate-300 hover:bg-white/5 hover:text-white border border-transparent"
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? "text-black" : "text-slate-400"
                    }`}
                  />
                  <span className="truncate">{tab.label}</span>
                </span>
                <span
                  className={`text-[10px] ${
                    active ? "text-black/70" : "text-slate-600"
                  }`}
                >
                  {tab.id === "cyberimplants"
                    ? `${derived.cybernetics.installedCount}`
                    : tab.code}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-[#252a36] bg-[#06070b] space-y-2.5">
          {profile && (
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="font-bold text-slate-200 truncate">
                  {profile.display_name}
                </div>
                <span
                  className={`inline-block text-[9px] font-mono-tech font-bold uppercase px-1.5 py-0.5 rounded-xs border mt-0.5 ${
                    isGM
                      ? "border-[#ff003c]/60 bg-[#ff003c]/15 text-[#ff8aa3]"
                      : "border-[#00f0ff]/40 bg-[#00f0ff]/10 text-[#67e8f9]"
                  }`}
                >
                  {isGM ? "GM // ADMIN" : "JOGADOR"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                className="p-2 rounded-xs border border-[#2a303f] text-slate-400 hover:border-[#ff003c] hover:text-[#ff8aa3] transition-colors cursor-pointer"
                title="Encerrar sessão (Sair)"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleExportCurrent}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-xs border border-[#252a36] bg-[#0e1118] text-[10px] font-mono-tech uppercase text-slate-400 hover:border-[#00f0ff] hover:text-[#00f0ff] transition-colors cursor-pointer"
          >
            <Download className="w-3 h-3" /> Exportar Ficha JSON
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden flex items-center justify-between px-3 py-2.5 border-b border-[#252a36] bg-[#080a0f]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="p-2 rounded-sm border border-[#2b3140] text-slate-200 hover:border-[#fcee0a] cursor-pointer"
            aria-label="Abrir navegação"
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <Menu className="w-4 h-4" />
            )}
          </button>
          <div>
            <div className="font-mono-tech font-bold text-xs tracking-[0.16em] text-white">
              NETSHELL<span className="text-[#fcee0a]">.OS</span>
            </div>
            <div className="text-[10px] font-mono-tech text-[#00f0ff] truncate max-w-[140px]">
              {activeCharacter.identity.streetName ||
                activeCharacter.identity.name}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <NetworkStatusPill status={realtimeStatus} />
          <button
            type="button"
            onClick={() => void refreshFromServer()}
            className="p-1.5 rounded-sm border border-[#2b3140] text-slate-300 hover:text-[#00f0ff] cursor-pointer"
            title="Sincronizar ficha"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <Link
            href={isGM ? "/gm" : "/characters"}
            className="px-2 py-1.5 rounded-sm bg-[#141822] border border-[#2b3140] text-[11px] font-mono-tech text-[#fcee0a] flex items-center gap-1"
          >
            <Users className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            className="p-1.5 rounded-sm border border-[#2b3140] text-slate-400 hover:text-[#ff8aa3] cursor-pointer"
            title="Sair"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-[#252a36] bg-[#0b0e14] p-3 space-y-2.5 animate-tab-in">
          <div className="flex gap-2">
            <Link
              href="/characters"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xs bg-[#141822] border border-[#2b3140] text-xs font-mono-tech uppercase text-[#fcee0a]"
            >
              <Users className="w-3.5 h-3.5" /> Personagens
            </Link>
            {isGM && (
              <Link
                href="/gm"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xs bg-[#1a0d12] border border-[#ff003c]/50 text-xs font-mono-tech uppercase text-[#ff8aa3]"
              >
                <ShieldAlert className="w-3.5 h-3.5" /> Central GM
              </Link>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-sm text-xs font-mono-tech uppercase cursor-pointer ${
                    active
                      ? "bg-[#fcee0a] text-black font-bold"
                      : "bg-[#121620] text-slate-300 border border-[#252a36]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {isGmOverride && (
          <div className="sticky top-0 z-40 bg-gradient-to-r from-[#2c0913] via-[#3a0d19] to-[#291308] border-b border-[#ff003c] px-4 py-2.5">
            <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs font-mono-tech">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-[#ff003c] text-white font-extrabold uppercase tracking-wider">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  GM OVERRIDE ATIVO
                </span>
                <span className="text-slate-100">
                  Visualizando & Editando:{" "}
                  <strong className="text-[#fcee0a]">
                    {activeCharacter.identity.name || "Sem Nome"}
                  </strong>{" "}
                  <span className="text-slate-300">
                    (Jogador:{" "}
                    <strong className="text-[#00f0ff]">
                      {ownerProfile?.display_name ?? "Operador"}
                    </strong>
                    )
                  </span>
                </span>
              </div>

              <Link
                href="/gm"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xs bg-[#fcee0a] text-black font-mono-tech text-[11px] font-bold uppercase hover:bg-[#e5d806] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar à Central GM
              </Link>
            </div>
          </div>
        )}

        <CombatHud />

        <main
          className={`flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 py-5 sm:py-6 transition-all ${
            isRemotePulsing ? "animate-remote-pulse" : ""
          }`}
        >
          <div key={activeTab} className="animate-tab-in">
            {children}
          </div>
        </main>
      </div>

      <ToastStack />
    </div>
  );
}
