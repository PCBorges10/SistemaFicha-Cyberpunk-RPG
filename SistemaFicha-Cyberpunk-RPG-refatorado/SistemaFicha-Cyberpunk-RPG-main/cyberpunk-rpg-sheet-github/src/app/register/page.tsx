"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  Mail,
  ShieldCheck,
  Terminal,
  User,
  UserPlus,
} from "lucide-react";
import { createClient } from "@/services/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { INPUT_CLASS, LABEL_CLASS } from "@/components/ui/CyberUi";

export default function RegisterPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const { refreshProfile } = useAuth();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setConfirmationMessage(null);

    const trimmedName = displayName.trim();
    if (trimmedName.length < 2) {
      setError(
        "Informe um Nome de Exibição / Handle com pelo menos 2 caracteres."
      );
      return;
    }
    if (password.length < 6) {
      setError("A senha deve ter no mínimo 6 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("As senhas não conferem.");
      return;
    }

    setSubmitting(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: trimmedName,
          },
        },
      });

      if (signUpError) {
        if (signUpError.message.includes("User already registered")) {
          setError("Este e-mail já está cadastrado.");
        } else {
          setError(signUpError.message);
        }
        return;
      }

      if (data.session) {
        const profile = await refreshProfile();
        router.push(profile?.role === "gm" ? "/gm" : "/characters");
        router.refresh();
      } else {
        setConfirmationMessage(
          "Conta registrada com sucesso! Verifique seu e-mail para confirmar o cadastro e depois faça login."
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro inesperado ao registrar conta."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5 animate-tab-in">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xs bg-[#00f0ff]/10 border border-[#00f0ff]/40 text-[#00f0ff] text-[10px] font-mono-tech uppercase tracking-[0.22em]">
            <Terminal className="w-3.5 h-3.5" />
            NETLINK AUTHENTICATION // NOVO REGISTRO
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white font-mono-tech">
            NETSHELL<span className="text-[#fcee0a]">.OS</span>
          </h1>
          <p className="text-xs text-slate-400">
            Crie sua identidade de jogador para gerenciar múltiplos personagens.
          </p>
        </div>

        <div className="cyber-panel rounded-sm p-6 border-t-2 border-t-[#00f0ff] space-y-5">
          <div className="flex items-center justify-between text-[11px] font-mono-tech text-slate-500 border-b border-[#252a36] pb-3">
            <span>CLEARANCE // JOGADOR</span>
            <span className="inline-flex items-center gap-1 text-[#22c55e]">
              <ShieldCheck className="w-3.5 h-3.5" /> ROLE AUTOMÁTICO
            </span>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-xs bg-[#ff003c]/15 border border-[#ff003c]/50 text-xs text-[#ff8aa3]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#ff003c]" />
              <span>{error}</span>
            </div>
          )}

          {confirmationMessage && (
            <div className="flex items-start gap-2.5 p-3 rounded-xs bg-[#22c55e]/15 border border-[#22c55e]/50 text-xs text-[#86efac]">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#22c55e]" />
              <div>
                <p>{confirmationMessage}</p>
                <Link
                  href="/login"
                  className="inline-block mt-2 font-mono-tech font-bold uppercase text-[#fcee0a] hover:underline"
                >
                  Ir para o Login →
                </Link>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={LABEL_CLASS}>Nome de Exibição / Handle *</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ex: Lucas // CyberRunner"
                  className={`${INPUT_CLASS} pl-9`}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>E-mail *</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  className={`${INPUT_CLASS} pl-9`}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Senha (mín. 6 caracteres) *</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`${INPUT_CLASS} pl-9`}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Confirmar Senha *</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`${INPUT_CLASS} pl-9`}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-sm bg-[#00f0ff] text-black font-mono-tech text-xs font-extrabold uppercase tracking-widest hover:bg-[#3bf4ff] neon-cyan-glow transition-all disabled:opacity-50 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              {submitting ? "Provisionando Credenciais..." : "Registrar Conta"}
            </button>
          </form>

          <div className="pt-4 border-t border-[#252a36] text-center text-xs text-slate-400">
            <span>Já possui uma conta?</span>{" "}
            <Link
              href="/login"
              className="text-[#fcee0a] font-mono-tech font-bold hover:underline ml-1"
            >
              Acessar Terminal de Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
