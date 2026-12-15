"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Loader2, ShieldOff } from "lucide-react";
import type {
  CharacterFullRow,
  CharacterSummaryRow,
  PresenceParticipant,
} from "@/types/database";
import { useAuth } from "@/context/AuthContext";
import {
  fetchGMRoster,
  getCharacterWithViewers,
  listMyCharacters,
} from "@/services/client/characterService";
import { rememberLastCharacterId } from "@/lib/preferences";
import { SheetProvider, useSheet } from "@/context/SheetContext";
import { AppShell } from "@/components/layout/AppShell";
import { OverviewTab } from "@/components/tabs/OverviewTab";
import { IdentityTab } from "@/components/tabs/IdentityTab";
import { AttributesTab } from "@/components/tabs/AttributesTab";
import { StatusTab } from "@/components/tabs/StatusTab";
import { SkillsTab } from "@/components/tabs/SkillsTab";
import { AbilitiesTab } from "@/components/tabs/AbilitiesTab";
import { AttacksTab } from "@/components/tabs/AttacksTab";
import { QuickhacksTab } from "@/components/tabs/QuickhacksTab";
import { InventoryTab } from "@/components/tabs/InventoryTab";
import { CyberimplantsTab } from "@/components/tabs/CyberimplantsTab";

function ActiveSheetTabs() {
  const { activeTab } = useSheet();

  switch (activeTab) {
    case "overview":
      return <OverviewTab />;
    case "identity":
      return <IdentityTab />;
    case "attributes":
      return <AttributesTab />;
    case "status":
      return <StatusTab />;
    case "skills":
      return <SkillsTab />;
    case "abilities":
      return <AbilitiesTab />;
    case "attacks":
      return <AttacksTab />;
    case "quickhacks":
      return <QuickhacksTab />;
    case "inventory":
      return <InventoryTab />;
    case "cyberimplants":
      return <CyberimplantsTab />;
  }
}

export default function CharacterSheetPage() {
  const params = useParams<{ id: string }>();
  const characterId = params?.id;
  const { user, profile, isGM, loading: authLoading } = useAuth();

  const [record, setRecord] = useState<CharacterFullRow | null>(null);
  const [initialViewers, setInitialViewers] = useState<PresenceParticipant[]>(
    []
  );
  const [switcherList, setSwitcherList] = useState<CharacterSummaryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || !user || !characterId) return;

    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [{ character, viewers }, roster] = await Promise.all([
          getCharacterWithViewers(characterId),
          isGM
            ? fetchGMRoster().then((r) => r.characters)
            : listMyCharacters(),
        ]);

        if (cancelled) return;

        if (character.owner_id === user.id) {
          rememberLastCharacterId(user.id, character.id);
        }

        setRecord(character);
        setInitialViewers(viewers);
        setSwitcherList(roster);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "Erro ao carregar dados da ficha."
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [authLoading, characterId, isGM, user]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-[#fcee0a] font-mono-tech text-xs">
        <Loader2 className="w-7 h-7 animate-spin" />
        <span>SINCRONIZANDO LINK NEURAL DA FICHA...</span>
      </div>
    );
  }

  if (error || !record) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md cyber-panel p-7 rounded-sm border border-[#ff003c]/60 text-center space-y-4">
          <ShieldOff className="w-10 h-10 text-[#ff003c] mx-auto" />
          <div className="space-y-1">
            <div className="text-[11px] font-mono-tech uppercase tracking-widest text-[#ff003c]">
              ACESSO BLOQUEADO // FICHA INDISPONÍVEL
            </div>
            <h1 className="text-xl font-bold text-white">
              Não foi possível abrir esta ficha
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed pt-1">
              {error ||
                "A ficha solicitada não existe ou pertence a outro jogador."}
            </p>
          </div>
          <Link
            href={isGM ? "/gm" : "/characters"}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-[#fcee0a] text-black font-mono-tech text-xs font-bold uppercase"
          >
            <ArrowLeft className="w-4 h-4" />
            {isGM ? "Voltar à Central GM" : "Voltar para Meus Personagens"}
          </Link>
        </div>
      </div>
    );
  }

  const isGmOverride = Boolean(isGM && user && record.owner_id !== user.id);

  return (
    <SheetProvider
      key={record.id}
      record={record}
      initialViewers={initialViewers}
      switcherCharacters={switcherList}
      currentUserProfile={profile}
      isGmOverride={isGmOverride}
    >
      <AppShell>
        <ActiveSheetTabs />
      </AppShell>
    </SheetProvider>
  );
}
