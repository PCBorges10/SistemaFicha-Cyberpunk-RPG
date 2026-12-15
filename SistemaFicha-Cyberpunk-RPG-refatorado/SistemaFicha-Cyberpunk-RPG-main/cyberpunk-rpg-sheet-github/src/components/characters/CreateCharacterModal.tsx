"use client";

import React, { useState } from "react";
import { AlertTriangle, Sparkles, User } from "lucide-react";
import type { CharacterSheet } from "@/types/rpg";
import {
  createBlankCharacter,
  createSampleCharacter,
} from "@/lib/sheet/defaultData";
import { validateImageUrl } from "@/lib/validation/imageUrl";
import { CharacterAvatar } from "@/components/ui/CharacterAvatar";
import {
  CyberModal,
  INPUT_CLASS,
  LABEL_CLASS,
} from "@/components/ui/CyberUi";

interface CreateCharacterModalProps {
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onCreate: (sheet: CharacterSheet) => Promise<void>;
}

export function CreateCharacterModal({
  open,
  busy,
  onClose,
  onCreate,
}: CreateCharacterModalProps) {
  const [name, setName] = useState("");
  const [streetName, setStreetName] = useState("");
  const [occupation, setOccupation] = useState("");
  const [portraitUrl, setPortraitUrl] = useState("");
  const [templateMode, setTemplateMode] = useState<"starter" | "blank">(
    "starter"
  );

  const portraitCheck = validateImageUrl(portraitUrl);

  const resetForm = () => {
    setName("");
    setStreetName("");
    setOccupation("");
    setPortraitUrl("");
    setTemplateMode("starter");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portraitCheck.valid) return;

    const baseSheet =
      templateMode === "starter"
        ? createSampleCharacter()
        : createBlankCharacter(name.trim() || "Novo Runner");

    baseSheet.identity = {
      ...baseSheet.identity,
      name: name.trim() || baseSheet.identity.name,
      streetName: streetName.trim() || baseSheet.identity.streetName,
      occupation: occupation.trim() || baseSheet.identity.occupation,
      portrait: portraitCheck.value,
    };

    await onCreate(baseSheet);
    resetForm();
  };

  return (
    <CyberModal
      open={open}
      onClose={onClose}
      title="Criar Novo Operador"
      subtitle="O personagem será salvo no Supabase vinculado à sua conta."
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={LABEL_CLASS}>Nome do Personagem *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Kaelen Vance"
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={LABEL_CLASS}>Codinome / Nome de Rua</label>
            <input
              type="text"
              value={streetName}
              onChange={(e) => setStreetName(e.target.value)}
              placeholder="Ex: VORTEX"
              className={`${INPUT_CLASS} font-mono-tech text-[#00f0ff]`}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Ocupação</label>
            <input
              type="text"
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              placeholder="Ex: Netrunner, Solo, Fixer..."
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className={LABEL_CLASS}>
            URL do Retrato (Opcional — apenas https://)
          </label>
          <div className="flex items-center gap-3">
            <CharacterAvatar
              src={portraitCheck.valid ? portraitCheck.value : ""}
              name={name}
              streetName={streetName}
              sizeClass="w-12 h-12"
            />
            <input
              type="text"
              inputMode="url"
              value={portraitUrl}
              onChange={(e) => setPortraitUrl(e.target.value)}
              placeholder="https://exemplo.com/avatar.jpg"
              className={`${INPUT_CLASS} font-mono-tech text-xs`}
            />
          </div>
          {!portraitCheck.valid && (
            <div className="flex items-center gap-1.5 text-[11px] font-mono-tech text-[#ff8aa3]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{portraitCheck.error}</span>
            </div>
          )}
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
                Pré-equipado com habilidades, quickhacks, armas e ciberimplantes.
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
            onClick={onClose}
            className="px-4 py-2 text-xs font-mono-tech uppercase border border-[#363d4f] text-slate-300 rounded-sm cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={busy || !portraitCheck.valid}
            className="px-4 py-2 text-xs font-mono-tech font-bold uppercase bg-[#fcee0a] text-black rounded-sm hover:bg-[#e5d806] disabled:opacity-50 cursor-pointer"
          >
            {busy ? "Criando..." : "Criar & Abrir Ficha"}
          </button>
        </div>
      </form>
    </CyberModal>
  );
}
