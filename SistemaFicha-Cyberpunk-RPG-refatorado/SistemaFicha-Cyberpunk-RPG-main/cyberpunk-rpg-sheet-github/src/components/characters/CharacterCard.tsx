"use client";

import React from "react";
import {
  Activity,
  ArrowRight,
  Clock,
  Copy,
  Download,
  Trash2,
} from "lucide-react";
import type { CharacterSummaryRow } from "@/types/database";
import { formatTimestampPt } from "@/lib/icons";
import { CharacterAvatar } from "@/components/ui/CharacterAvatar";

interface CharacterCardProps {
  character: CharacterSummaryRow;
  busy: boolean;
  onOpen: (id: string) => void;
  onExport: (id: string) => void;
  onDuplicate: (char: CharacterSummaryRow) => void;
  onRequestDelete: (char: CharacterSummaryRow) => void;
}

export function CharacterCard({
  character,
  busy,
  onOpen,
  onExport,
  onDuplicate,
  onRequestDelete,
}: CharacterCardProps) {
  return (
    <div className="cyber-panel cyber-panel-hover rounded-sm p-5 flex flex-col justify-between space-y-4 border-t-2 border-t-[#fcee0a]">
      <div className="space-y-4">
        <div className="flex items-start gap-3.5">
          <CharacterAvatar
            src={character.avatar_url}
            name={character.name}
            streetName={character.street_name}
            sizeClass="w-16 h-16"
          />

          <div className="min-w-0 flex-1">
            {character.street_name && (
              <span className="inline-block text-[10px] font-mono-tech uppercase px-1.5 py-0.5 rounded-xs bg-[#00f0ff]/10 text-[#00f0ff] border border-[#00f0ff]/35 mb-1">
                {character.street_name}
              </span>
            )}
            <h3 className="text-lg font-extrabold text-white truncate leading-tight">
              {character.name}
            </h3>
            <div className="flex items-center gap-1 text-[10px] font-mono-tech text-slate-500 mt-1">
              <Clock className="w-3 h-3 shrink-0" />
              <span className="truncate">
                Atualizado: {formatTimestampPt(character.updated_at)}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-[#090b10] border border-[#222733] p-3 rounded-xs space-y-1">
          <div className="text-[10px] font-mono-tech uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Activity className="w-3 h-3 text-[#00f0ff]" />
            Último Registro
          </div>
          <p className="text-xs text-slate-300 leading-snug line-clamp-2">
            {character.last_change_summary || "Pronto para conexão neural."}
          </p>
        </div>
      </div>

      <div className="pt-3 border-t border-[#222733] flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => onOpen(character.id)}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xs bg-[#fcee0a] text-black font-mono-tech text-xs font-extrabold uppercase tracking-wider hover:bg-[#e5d806] disabled:opacity-50 transition-colors cursor-pointer"
        >
          Abrir Ficha <ArrowRight className="w-3.5 h-3.5" />
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => onExport(character.id)}
            className="p-2 rounded-xs border border-[#2a303f] text-slate-400 hover:text-[#fcee0a] disabled:opacity-40 cursor-pointer"
            title="Exportar Backup JSON"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onDuplicate(character)}
            className="p-2 rounded-xs border border-[#2a303f] text-slate-400 hover:text-[#00f0ff] disabled:opacity-40 cursor-pointer"
            title="Duplicar Personagem"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onRequestDelete(character)}
            className="p-2 rounded-xs border border-[#2a303f] text-slate-400 hover:text-[#ff003c] disabled:opacity-40 cursor-pointer"
            title="Excluir Personagem"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
