"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, RefreshCw, ShieldOff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function UnauthorizedPage() {
  const router = useRouter();
  const { refreshTokenAndRoles } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const updated = await refreshTokenAndRoles();
      if (updated?.role === "gm") {
        router.push("/gm");
        router.refresh();
      }
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-lg cyber-panel p-8 rounded-sm border-2 border-[#ff003c]/70 text-center space-y-5 animate-tab-in">
        <div className="w-16 h-16 mx-auto rounded-sm bg-[#ff003c]/15 border border-[#ff003c] flex items-center justify-center text-[#ff003c] neon-red-glow">
          <ShieldOff className="w-8 h-8" />
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-mono-tech uppercase tracking-[0.25em] text-[#ff003c] font-bold">
            HTTP 403 // CLEARANCE NEGADO
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold uppercase text-white">
            Acesso Restrito ao Mestre (GM)
          </h1>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed">
          Sua conta possui credencial de <strong className="text-[#00f0ff]">Jogador</strong>.
          A Central de Comando do Mestre e as fichas de outros operadores são protegidas no servidor via{" "}
          <span className="font-mono-tech text-[#fcee0a]">Netlify Identity RBAC</span>.
        </p>

        <p className="text-xs text-slate-400">
          Acabou de receber a role <code className="text-[#fcee0a]">gm</code> no painel da Netlify?
          Mudanças de role só entram em vigor após renovar o token ou fazer login novamente.
        </p>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void handleRefresh()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm border border-[#00f0ff]/50 bg-[#00f0ff]/10 text-[#00f0ff] font-mono-tech text-xs font-bold uppercase tracking-wider hover:bg-[#00f0ff] hover:text-black transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Atualizando Token..." : "Atualizar Permissões"}
          </button>

          <Link
            href="/characters"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-[#fcee0a] text-black font-mono-tech text-xs font-bold uppercase tracking-wider hover:bg-[#e5d806] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para Meus Personagens
          </Link>
        </div>
      </div>
    </div>
  );
}
