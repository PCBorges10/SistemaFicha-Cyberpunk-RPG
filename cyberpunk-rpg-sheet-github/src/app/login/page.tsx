"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  KeyRound,
  Lock,
  Mail,
  Terminal,
} from "lucide-react";
import {
  AuthError,
  login,
  MissingIdentityError,
  oauthLogin,
  requestPasswordRecovery,
  updateUser,
  type AuthProvider as NetlifyAuthProvider,
} from "@netlify/identity";
import { useAuth } from "@/context/AuthContext";
import { INPUT_CLASS, LABEL_CLASS } from "@/components/ui/CyberUi";

const EXTERNAL_PROVIDERS: Array<{
  key: NetlifyAuthProvider;
  label: string;
}> = [
  { key: "google", label: "Google" },
  { key: "github", label: "GitHub" },
  { key: "gitlab", label: "GitLab" },
  { key: "bitbucket", label: "Bitbucket" },
];

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    isIdentityAvailable,
    settings,
    refreshProfile,
    pendingRecovery,
    clearPendingRecovery,
  } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showForgot, setShowForgot] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const enabledOAuthProviders = EXTERNAL_PROVIDERS.filter(
    (p) => settings?.providers?.[p.key] === true
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setSubmitting(true);

    try {
      await login(email.trim(), password);
      const profile = await refreshProfile();

      const redirectTo = searchParams.get("redirectTo");
      if (redirectTo && redirectTo.startsWith("/")) {
        router.push(redirectTo);
      } else if (profile?.role === "gm") {
        router.push("/gm");
      } else {
        router.push("/characters");
      }
      router.refresh();
    } catch (err) {
      if (err instanceof MissingIdentityError) {
        setError(
          "Netlify Identity indisponível neste ambiente. Publique o site na Netlify e habilite o Netlify Identity no painel."
        );
      } else if (err instanceof AuthError) {
        setError(err.message || "Credenciais inválidas.");
      } else {
        setError(
          err instanceof Error ? err.message : "Erro inesperado ao autenticar."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      await requestPasswordRecovery(email.trim());
      setInfoMsg(
        "Link de recuperação enviado! Verifique seu e-mail para redefinir a senha."
      );
      setShowForgot(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível enviar o e-mail de recuperação."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 6) {
      setError("A nova senha deve ter pelo menos 6 caracteres.");
      return;
    }
    setSubmitting(true);
    try {
      await updateUser({ password: newPassword });
      clearPendingRecovery();
      const profile = await refreshProfile();
      router.push(profile?.role === "gm" ? "/gm" : "/characters");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao atualizar senha."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5 animate-tab-in">
        {/* Terminal Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xs bg-[#fcee0a]/10 border border-[#fcee0a]/40 text-[#fcee0a] text-[10px] font-mono-tech uppercase tracking-[0.22em]">
            <Terminal className="w-3.5 h-3.5" />
            NETLINK AUTHENTICATION // NETLIFY IDENTITY
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white font-mono-tech">
            NETSHELL<span className="text-[#fcee0a]">.OS</span>
          </h1>
          <p className="text-xs text-slate-400">
            Acesse suas fichas de RPG sincronizadas em tempo real na Netlify.
          </p>
        </div>

        {/* Notice when testing locally without Netlify Identity deploy */}
        {!isIdentityAvailable && (
          <div className="p-4 rounded-sm bg-[#fcee0a]/10 border border-[#fcee0a]/50 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-mono-tech font-bold uppercase text-[#fcee0a]">
              <Cloud className="w-4 h-4 shrink-0" />
              Netlify Identity requer Deploy na Netlify
            </div>
            <p className="text-slate-300 leading-relaxed">
              O <strong>Netlify Identity</strong> não funciona em{" "}
              <code className="text-[#00f0ff]">localhost</code>. Publique este
              projeto na Netlify, habilite <strong>Identity</strong> no painel
              do site e acesse pela URL pública (ou Deploy Preview).
            </p>
          </div>
        )}

        <div className="cyber-panel rounded-sm p-6 border-t-2 border-t-[#fcee0a] space-y-5">
          <div className="flex items-center justify-between text-[11px] font-mono-tech text-slate-500 border-b border-[#252a36] pb-3">
            <span>
              {pendingRecovery
                ? "GATE // NOVA SENHA"
                : showForgot
                ? "GATE // RECUPERAÇÃO"
                : "GATE // LOGIN_CRED"}
            </span>
            <span className="text-[#00f0ff]">JWT // RBAC SERVIDOR</span>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-xs bg-[#ff003c]/15 border border-[#ff003c]/50 text-xs text-[#ff8aa3]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#ff003c]" />
              <span>{error}</span>
            </div>
          )}

          {infoMsg && (
            <div className="flex items-start gap-2.5 p-3 rounded-xs bg-[#22c55e]/15 border border-[#22c55e]/50 text-xs text-[#86efac]">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#22c55e]" />
              <span>{infoMsg}</span>
            </div>
          )}

          {pendingRecovery ? (
            <form onSubmit={handleSetNewPassword} className="space-y-4">
              <div>
                <label className={LABEL_CLASS}>Definir Nova Senha *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className={`${INPUT_CLASS} pl-9`}
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-sm bg-[#fcee0a] text-black font-mono-tech text-xs font-extrabold uppercase tracking-widest hover:bg-[#e5d806] cursor-pointer"
              >
                {submitting ? "Salvando..." : "Salvar Nova Senha"}
              </button>
            </form>
          ) : showForgot ? (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label className={LABEL_CLASS}>E-mail da Conta *</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="runner@netshell.io"
                    className={`${INPUT_CLASS} pl-9`}
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowForgot(false)}
                  className="px-4 py-2.5 rounded-sm border border-[#363d4f] text-xs font-mono-tech uppercase text-slate-300 cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 px-4 rounded-sm bg-[#00f0ff] text-black font-mono-tech text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                >
                  {submitting ? "Enviando..." : "Enviar Link"}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className={LABEL_CLASS}>E-mail do Operador</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="runner@netshell.io"
                    className={`${INPUT_CLASS} pl-9`}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-mono-tech uppercase tracking-wider text-slate-400">
                    Senha de Acesso
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgot(true)}
                    className="text-[10px] font-mono-tech text-[#00f0ff] hover:underline cursor-pointer"
                  >
                    Esqueci a senha
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`${INPUT_CLASS} pl-9`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-sm bg-[#fcee0a] text-black font-mono-tech text-xs font-extrabold uppercase tracking-widest hover:bg-[#e5d806] neon-yellow-glow transition-all disabled:opacity-50 cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                {submitting ? "Autenticando..." : "Iniciar Sessão"}
              </button>
            </form>
          )}

          {/* Dynamically rendered OAuth buttons based on Netlify Identity getSettings() */}
          {enabledOAuthProviders.length > 0 && !pendingRecovery && !showForgot && (
            <div className="pt-3 border-t border-[#252a36] space-y-2">
              <div className="text-[10px] font-mono-tech uppercase text-center text-slate-500">
                Ou entrar com provedor externo
              </div>
              <div className="grid grid-cols-2 gap-2">
                {enabledOAuthProviders.map((prov) => (
                  <button
                    key={prov.key}
                    type="button"
                    onClick={() => oauthLogin(prov.key)}
                    className="py-2 px-3 rounded-xs border border-[#363d4f] bg-[#10131b] hover:border-[#00f0ff] text-xs font-mono-tech text-slate-200 hover:text-[#00f0ff] cursor-pointer"
                  >
                    {prov.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!settings?.disableSignup && (
            <div className="pt-4 border-t border-[#252a36] text-center text-xs text-slate-400">
              <span>Ainda não possui credenciais?</span>{" "}
              <Link
                href="/register"
                className="text-[#00f0ff] font-mono-tech font-bold hover:underline ml-1"
              >
                Criar Conta de Jogador
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center font-mono-tech text-xs text-[#fcee0a]">
          INICIALIZANDO TERMINAL DE ACESSO...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
