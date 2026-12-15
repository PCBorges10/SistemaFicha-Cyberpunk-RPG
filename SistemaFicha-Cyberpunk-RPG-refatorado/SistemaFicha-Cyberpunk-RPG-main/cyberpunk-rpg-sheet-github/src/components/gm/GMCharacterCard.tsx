"use client";

import React from "react";
import Link from "next/link";
import { Activity, Clock, Edit3 } from "lucide-react";
import type { CharacterSummaryRow } from "@/types/database";
import { formatTimestampPt } from "@/lib/icons";
import { PresenceDot } from "@/components/layout/TopPlatformNav";
import { CharacterAvatar } from "@/components/ui/CharacterAvatar";

interface GMCharacterCardProps {
  character: CharacterSummaryRow;
  online: boolean;
}

export function GMCharacterCard({ character, online }: GMCharacterCardProps) {
  return (
    <div className="cyber-panel cyber-panel-hover rounded-sm p-4 flex flex-col justify-between space-y-3.5 border-t-2 border-t-amber-400 transition-all">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#222733]">
          <span className="text-[11px] font-mono-tech text-slate-300 truncate">
            JOGADOR:{" "}
            <strong className="text-[#fcee0a]">
              {character.owner?.display_name ?? "Operador"}
            </strong>
          </span>
          <PresenceDot online={online} />
        </div>

        <div className="flex items-start gap-3">
          <CharacterAvatar
            src={character.avatar_url}
            name={character.name}
            streetName={character.street_name}
            sizeClass="w-12 h-12"
            accentClass="text-amber-400"
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3 className="font-extrabold text-base text-white truncate">
                {character.name}
              </h3>
              {character.street_name && (
                <span className="text-[10px] font-mono-tech px-1.5 py-0.5 rounded-xs bg-[#00f0ff]/10 text-[#00f0ff] border border-[#00f0ff]/35 shrink-0">
                  {character.street_name}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 text-[10px] font-mono-tech text-slate-500 mt-1">
              <Clock className="w-3 h-3 shrink-0" />
              <span className="truncate">
                Atualizado: {formatTimestampPt(character.updated_at)}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-[#090b10] border border-[#222733] p-2.5 rounded-xs space-y-1">
          <div className="text-[10px] font-mono-tech uppercase text-slate-500 flex items-center gap-1.5">
            <Activity className="w-3 h-3 text-[#00f0ff]" />
            Última Alteração
          </div>
          <p className="text-xs text-slate-300 leading-snug line-clamp-2">
            {character.last_change_summary || "Nenhuma alteração registrada."}
          </p>
        </div>
      </div>

      <div className="pt-3 border-t border-[#222733]">
        <Link
          href={`/sheet/${character.id}`}
          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xs bg-[#ff003c] text-white font-mono-tech text-xs font-extrabold uppercase tracking-wider hover:bg-[#e00035] transition-colors"
        >
          <Edit3 className="w-3.5 h-3.5" />
          Inspecionar / Editar Ficha
        </Link>
      </div>
    </div>
  );
}
