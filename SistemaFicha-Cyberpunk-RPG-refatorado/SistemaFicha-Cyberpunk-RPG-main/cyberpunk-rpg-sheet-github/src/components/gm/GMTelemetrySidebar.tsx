"use client";

import React from "react";
import Link from "next/link";
import { Radio } from "lucide-react";
import type { TelemetryEvent } from "@/types/database";
import { formatTimestampPt } from "@/lib/icons";

interface GMTelemetrySidebarProps {
  telemetry: TelemetryEvent[];
}

export function GMTelemetrySidebar({ telemetry }: GMTelemetrySidebarProps) {
  return (
    <aside className="xl:w-80 2xl:w-96 shrink-0">
      <div className="cyber-panel rounded-sm p-4 sticky top-20 space-y-3 border-t-2 border-t-[#00f0ff]">
        <div className="flex items-center justify-between border-b border-[#252a36] pb-3">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-[#00f0ff]" />
            <h2 className="text-xs font-mono-tech font-bold uppercase tracking-wider text-white">
              Feed de Telemetria
            </h2>
          </div>
          <span className="text-[10px] font-mono-tech text-slate-500">
            {telemetry.length} eventos
          </span>
        </div>

        <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
          {telemetry.length === 0 ? (
            <div className="text-xs font-mono-tech text-slate-500 text-center py-8">
              Nenhum evento recente registrado.
            </div>
          ) : (
            telemetry.map((ev) => (
              <Link
                key={ev.id}
                href={
                  ev.eventType === "delete" || !ev.characterId
                    ? "#"
                    : `/sheet/${ev.characterId}`
                }
                className="block p-2.5 rounded-xs bg-[#090b10] border border-[#222733] hover:border-[#00f0ff]/50 transition-colors space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tech">
                  <span className="text-[#fcee0a] font-bold truncate">
                    {ev.characterName}{" "}
                    <span className="text-slate-500 font-normal">
                      ({ev.ownerName})
                    </span>
                  </span>
                  <span className="text-slate-500 shrink-0">
                    {formatTimestampPt(ev.timestamp).slice(-8)}
                  </span>
                </div>
                <div className="text-xs text-slate-200 leading-snug">
                  {ev.summary}
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}
