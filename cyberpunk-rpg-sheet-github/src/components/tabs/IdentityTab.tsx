"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, Link2, Trash2, Upload, User } from "lucide-react";
import { useSheet } from "@/context/SheetContext";
import {
  INPUT_CLASS,
  LABEL_CLASS,
  SectionHeader,
} from "@/components/ui/CyberUi";

export function IdentityTab() {
  const { activeCharacter, updateIdentity, notify } = useSheet();
  const { identity } = activeCharacter;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState("");
  const [showUrlInput, setShowUrlInput] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notify("error", "Arquivo inválido", "Selecione uma imagem (PNG, JPG, WEBP).");
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      notify(
        "warning",
        "Imagem muito grande",
        "Use uma imagem de até 2,5 MB para manter o salvamento local rápido."
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateIdentity({ portrait: reader.result });
        notify("success", "Retrato atualizado", "Imagem salva na ficha.");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    updateIdentity({ portrait: trimmed });
    setUrlInput("");
    setShowUrlInput(false);
    notify("success", "Retrato atualizado", "URL de imagem vinculada.");
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        tag="Módulo 01 // Perfil Biográfico"
        title="Identidade do Personagem"
        subtitle="Edite os dados pessoais, afiliações, histórico e retrato do seu personagem em tempo real."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Character Portrait Module */}
        <div className="lg:col-span-4 space-y-4">
          <div className="cyber-panel p-5 rounded-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-tech uppercase tracking-wider text-[#fcee0a]">
                // Retrato Biométrico
              </span>
              {identity.portrait && (
                <button
                  type="button"
                  onClick={() => {
                    updateIdentity({ portrait: "" });
                    notify("info", "Retrato removido");
                  }}
                  className="text-xs font-mono-tech text-[#ff003c] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remover
                </button>
              )}
            </div>

            <div className="aspect-[4/5] w-full rounded-sm border-2 border-[#2a303f] bg-[#080a0f] overflow-hidden relative flex items-center justify-center">
              {identity.portrait ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={identity.portrait}
                  alt={identity.name || "Retrato"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center p-6 space-y-2">
                  <div className="w-16 h-16 mx-auto rounded-full bg-[#131722] border border-[#2a303f] flex items-center justify-center text-slate-500">
                    <User className="w-8 h-8" />
                  </div>
                  <p className="text-xs font-mono-tech text-slate-400">
                    NENHUMA IMAGEM CARREGADA
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Faça upload de uma foto local ou informe uma URL de imagem.
                  </p>
                </div>
              )}

              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-3">
                <div className="text-xs font-bold text-white truncate">
                  {identity.name || "Sem Nome"}
                </div>
                <div className="text-[10px] font-mono-tech text-[#00f0ff] truncate">
                  {identity.streetName || "SEM CODINOME"}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm bg-[#fcee0a] text-black font-mono-tech text-xs font-bold uppercase hover:bg-[#e5d806] transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {identity.portrait ? "Trocar Foto" : "Enviar Foto"}
              </button>
              <button
                type="button"
                onClick={() => setShowUrlInput((v) => !v)}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm border border-[#363d4f] bg-[#10131b] text-slate-200 font-mono-tech text-xs uppercase hover:border-[#00f0ff] hover:text-[#00f0ff] transition-colors cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" />
                URL Imagem
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>

            {showUrlInput && (
              <form onSubmit={handleApplyUrl} className="space-y-2 pt-2 border-t border-[#252a36]">
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://exemplo.com/retrato.jpg"
                  className={INPUT_CLASS}
                />
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#00f0ff]/15 border border-[#00f0ff]/50 text-[#00f0ff] font-mono-tech text-xs uppercase hover:bg-[#00f0ff] hover:text-black transition-colors cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5" /> Aplicar URL
                </button>
              </form>
            )}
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
