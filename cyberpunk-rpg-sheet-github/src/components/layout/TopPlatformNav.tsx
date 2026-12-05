"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LogOut,
  Radio,
  ShieldAlert,
  UserCheck,
  Users,
} from "lucide-react";
import { RealtimeStatus } from "@/types/database";
import { useAuth } from "@/context/AuthContext";

export function NetworkStatusPill({ status }: { status: RealtimeStatus }) {
  const config = {
    live: {
      label: "NETLINK // LIVE",
      cls: "border-[#22c55e]/50 bg-[#22c55e]/10 text-[#86efac]",
      dot: "bg-[#22c55e]",
    },
    syncing: {
      label: "SYNCING...",
      cls: "border-[#fcee0a]/60 bg-[#fcee0a]/10 text-[#fcee0a]",
      dot: "bg-[#fcee0a] animate-pulse",
    },
    reconnecting: {
      label: "RECONNECTING",
      cls: "border-[#ff003c]/60 bg-[#ff003c]/10 text-[#ff8aa3]",
      dot: "bg-[#ff003c] animate-pulse",
    },
    offline: {
      label: "OFFLINE",
      cls: "border-slate-600 bg-slate-800/40 text-slate-400",
      dot: "bg-slate-500",
    },
  }[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs border text-[10px] font-mono-tech font-bold tracking-wider uppercase ${config.cls}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

export function TopPlatformNav({
  realtimeStatus,
}: {
  realtimeStatus?: RealtimeStatus;
}) {
  const pathname = usePathname();
  const { profile, isGM, signOut } = useAuth();

  const onCharacters = pathname.startsWith("/characters");
  const onGm = pathname.startsWith("/gm");

  return (
    <header className="sticky top-0 z-40 border-b border-[#252a36] bg-[#080a0f]/95 backdrop-blur-md">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand + Main Hub Tabs */}
        <div className="flex items-center gap-4 sm:gap-6 min-w-0">
          <Link
            href={isGM ? "/gm" : "/characters"}
            className="flex items-center gap-2.5 shrink-0"
          >
            <div className="w-8 h-8 cyber-clip-sm bg-[#fcee0a] text-black flex items-center justify-center font-mono-tech font-extrabold text-sm">
              NS
            </div>
            <div className="hidden sm:block">
              <div className="font-mono-tech font-bold text-sm tracking-[0.18em] text-white">
                NETSHELL<span className="text-[#fcee0a]">.OS</span>
              </div>
              <div className="text-[9px] font-mono-tech text-slate-500 uppercase">
                MULTIPLAYER // REALTIME
              </div>
            </div>
          </Link>

          <nav className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/characters"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-mono-tech uppercase tracking-wider border transition-all ${
                onCharacters
                  ? "bg-[#fcee0a] text-black border-[#fcee0a] font-bold neon-yellow-glow"
                  : "bg-[#11141c] text-slate-300 border-[#252a36] hover:border-[#fcee0a]/60 hover:text-white"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Personagens</span>
            </Link>

            {isGM && (
              <Link
                href="/gm"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-mono-tech uppercase tracking-wider border transition-all ${
                  onGm
                    ? "bg-[#ff003c] text-white border-[#ff003c] font-bold neon-red-glow"
                    : "bg-[#1a0d12] text-[#ff8aa3] border-[#ff003c]/40 hover:border-[#ff003c] hover:text-white"
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Central GM</span>
              </Link>
            )}
          </nav>
        </div>

        {/* Right Telemetry: Network Pill, User Clearance Badge, Logout */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {realtimeStatus && (
            <div className="hidden md:block">
              <NetworkStatusPill status={realtimeStatus} />
            </div>
          )}

          {profile && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-sm bg-[#10131b] border border-[#252a36]">
              <UserCheck
                className={`w-3.5 h-3.5 shrink-0 ${
                  isGM ? "text-[#ff003c]" : "text-[#00f0ff]"
                }`}
              />
              <div className="hidden sm:block leading-tight">
                <div className="text-xs font-bold text-white max-w-[140px] truncate">
                  {profile.display_name}
                </div>
              </div>
              <span
                className={`text-[9px] font-mono-tech font-bold uppercase px-1.5 py-0.5 rounded-xs border ${
                  isGM
                    ? "border-[#ff003c]/60 bg-[#ff003c]/15 text-[#ff8aa3]"
                    : "border-[#00f0ff]/40 bg-[#00f0ff]/10 text-[#67e8f9]"
                }`}
              >
                {isGM ? "GM // ADMIN" : "JOGADOR"}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => void signOut()}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm border border-[#363d4f] bg-[#10131b] text-slate-300 hover:border-[#ff003c] hover:text-[#ff8aa3] text-xs font-mono-tech uppercase transition-colors cursor-pointer"
            title="Encerrar sessão"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function PresenceDot({ online }: { online: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 text-[10px] font-mono-tech uppercase px-1.5 py-0.5 rounded-xs border ${
        online
          ? "border-[#22c55e]/50 bg-[#22c55e]/10 text-[#86efac]"
          : "border-[#2a303f] bg-[#0b0d13] text-slate-500"
      }`}
    >
      <Radio
        className={`w-2.5 h-2.5 ${online ? "text-[#22c55e] animate-pulse" : "text-slate-600"}`}
      />
      {online ? "ONLINE" : "OFFLINE"}
    </span>
  );
}
