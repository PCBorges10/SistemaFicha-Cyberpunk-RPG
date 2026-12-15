"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ImagePlus,
  Link2,
  Trash2,
} from "lucide-react";
import { useSheet } from "@/context/SheetContext";
import { validateImageUrl } from "@/lib/validation/imageUrl";
import { CharacterAvatar } from "@/components/ui/CharacterAvatar";
import {
  INPUT_CLASS,
  LABEL_CLASS,
  SectionHeader,
} from "@/components/ui/CyberUi";

export function IdentityTab() {
  const { activeCharacter, updateIdentity, notify } = useSheet();
  const { identity } = activeCharacter;

  const [urlInput, setUrlInput] = useState(identity.portrait);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [previewStatus, setPreviewStatus] = useState<
    "empty" | "loaded" | "error"
  >(identity.portrait ? "loaded" : "empty");

  useEffect(() => {
    setUrlInput(identity.portrait);
    setUrlError(null);
  }, [identity.portrait]);

  const liveValidation = validateImageUrl(urlInput);
  const previewSrc = liveValidation.valid ? liveValidation.value : "";

  const handleUrlChange = (raw: string) => {
    setUrlInput(raw);
    const check = validateImageUrl(raw);
    setUrlError(check.valid ? null : check.error ?? "URL inválida.");
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateImageUrl(urlInput);
    if (!check.valid) {
      setUrlError(check.error ?? "URL inválida.");
      notify("error", "URL de retrato bloqueada", check.error);
      return;
    }

    const res = updateIdentity({ portrait: check.value });
    if (res.ok) {
      setUrlError(null);
      notify(
        "success",
        check.value ? "Retrato atualizado" : "Retrato removido",
        check.value
          ? "URL direta vinculada com sucesso."
          : "O retrato da ficha foi limpo."
      );
    }
  };

  const handleClearPortrait = () => {
    setUrlInput("");
    setUrlError(null);
    updateIdentity({ portrait: "" });
    notify("info", "Retrato removido");
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        tag="Módulo 01 // Perfil Biográfico"
        title="Identidade do Personagem"
        subtitle="Edite os dados pessoais, afiliações, histórico e retrato do personagem via link direto."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Character Portrait Module (URL direta, Zero Base64) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="cyber-panel p-5 rounded-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-tech uppercase tracking-wider text-[#fcee0a]">
                // Retrato Biométrico
              </span>
              {identity.portrait && (
                <button
                  type="button"
                  onClick={handleClearPortrait}
                  className="text-xs font-mono-tech text-[#ff003c] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remover
                </button>
              )}
            </div>

            <div className="aspect-[4/5] w-full rounded-sm border-2 border-[#2a303f] bg-[#080a0f] overflow-hidden relative">
              <CharacterAvatar
                src={previewSrc}
                name={identity.name}
                streetName={identity.streetName}
                sizeClass="w-full h-full"
                borderClass="border-0"
                showEmptyLabel
                onStatusChange={setPreviewStatus}
              />

              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-3 pointer-events-none">
                <div className="text-xs font-bold text-white truncate">
                  {identity.name || "Sem Nome"}
                </div>
                <div className="text-[10px] font-mono-tech text-[#00f0ff] truncate">
                  {identity.streetName || "SEM CODINOME"}
                </div>
              </div>
            </div>

            <form onSubmit={handleApplyUrl} className="space-y-2.5">
              <div>
                <label className={LABEL_CLASS}>
                  <span className="inline-flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-[#00f0ff]" />
                    URL Direta da Imagem (HTTPS)
                  </span>
                </label>
                <input
                  type="text"
                  inputMode="url"
                  value={urlInput}
                  onChange={(e) => handleUrlChange(e.target.value)}
                  placeholder="https://exemplo.com/retrato.jpg"
                  className={`${INPUT_CLASS} font-mono-tech text-xs`}
                />
              </div>

              {urlError ? (
                <div className="flex items-start gap-2 p-2.5 rounded-xs bg-[#ff003c]/15 border border-[#ff003c]/50 text-[11px] font-mono-tech text-[#ff8aa3]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{urlError}</span>
                </div>
              ) : previewSrc && previewStatus === "error" ? (
                <div className="flex items-start gap-2 p-2.5 rounded-xs bg-amber-500/15 border border-amber-500/40 text-[11px] font-mono-tech text-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    Não foi possível carregar a pré-visualização. Verifique se o
                    link aponta diretamente para uma imagem pública.
                  </span>
                </div>
              ) : previewSrc && previewStatus === "loaded" ? (
                <div className="flex items-center gap-1.5 text-[11px] font-mono-tech text-[#86efac]">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Pré-visualização carregada.</span>
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Cole o link direto de uma imagem hospedada (Imgur, Discord
                  CDN, Cloudinary, etc.). Uploads locais/Base64 são bloqueados
                  para manter o banco leve.
                </p>
              )}

              <button
                type="submit"
                disabled={Boolean(urlError) || urlInput.trim() === identity.portrait}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm bg-[#fcee0a] text-black font-mono-tech text-xs font-bold uppercase hover:bg-[#e5d806] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                Salvar URL do Retrato
              </button>
            </form>
          </div>
        </div>

        {/* Identity Form Fields */}
        <div className="lg:col-span-8 cyber-panel p-5 rounded-sm space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Nome do Personagem</label>
              <input
                type="text"
                value={identity.name}
                onChange={(e) => updateIdentity({ name: e.target.value })}
                placeholder="Ex: Kaelen Vance"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Nome de Rua / Codinome</label>
              <input
                type="text"
                value={identity.streetName}
                onChange={(e) => updateIdentity({ streetName: e.target.value })}
                placeholder="Ex: VORTEX"
                className={`${INPUT_CLASS} font-mono-tech text-[#00f0ff]`}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Idade</label>
              <input
                type="text"
                value={identity.age}
                onChange={(e) => updateIdentity({ age: e.target.value })}
                placeholder="Ex: 29"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Origem</label>
              <input
                type="text"
                value={identity.origin}
                onChange={(e) => updateIdentity({ origin: e.target.value })}
                placeholder="Ex: Zona Industrial, Corporativo, Nômade..."
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Ocupação</label>
              <input
                type="text"
                value={identity.occupation}
                onChange={(e) => updateIdentity({ occupation: e.target.value })}
                placeholder="Ex: Netrunner, Solo, Técnico, Fixer..."
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Facção / Organização</label>
              <input
                type="text"
                value={identity.faction}
                onChange={(e) => updateIdentity({ faction: e.target.value })}
                placeholder="Ex: Independente, Corporação, Gangue..."
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>História & Descrição</label>
            <textarea
              rows={9}
              value={identity.backstory}
              onChange={(e) => updateIdentity({ backstory: e.target.value })}
              placeholder="Descreva a aparência, passado, contatos, dívidas, traumas e objetivos do personagem..."
              className={`${INPUT_CLASS} resize-y leading-relaxed`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
