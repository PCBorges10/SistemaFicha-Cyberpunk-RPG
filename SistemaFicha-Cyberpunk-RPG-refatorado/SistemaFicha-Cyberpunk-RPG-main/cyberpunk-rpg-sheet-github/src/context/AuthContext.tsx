"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import type { Profile, UserRole } from "@/types/database";
import { createClient } from "@/services/supabase/client";
import { hasGmMetadataRole } from "@/lib/authRoles";

function buildFallbackProfile(u: User | null): Profile | null {
  if (!u || !u.id) return null;

  const isGM = hasGmMetadataRole(u.app_metadata);
  const role: UserRole = isGM ? "gm" : "player";

  const metaName =
    typeof u.user_metadata?.full_name === "string"
      ? u.user_metadata.full_name.trim()
      : "";
  const displayName =
    metaName || (u.email ? u.email.split("@")[0] : "Operador");

  return {
    id: u.id,
    display_name: displayName,
    email: u.email ?? "",
    role,
    created_at: u.created_at ?? new Date().toISOString(),
  };
}

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  isGM: boolean;
  pendingRecovery: boolean;
  clearPendingRecovery: () => void;
  refreshProfile: () => Promise<Profile | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [pendingRecovery, setPendingRecovery] = useState(false);

  const syncUserAndProfile = useCallback(
    async (nextUser: User | null): Promise<Profile | null> => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        return null;
      }

      const fallback = buildFallbackProfile(nextUser);
      setProfile(fallback);

      try {
        const res = await fetch("/api/me", {
          credentials: "include",
          cache: "no-store",
        });
        if (res.ok) {
          const data = (await res.json()) as { profile?: Profile };
          if (data.profile) {
            setProfile(data.profile);
            return data.profile;
          }
        }
      } catch {
        // Mantém o perfil fallback caso a API ainda esteja indisponível
      }

      return fallback;
    },
    []
  );

  const refreshProfile = useCallback(async () => {
    try {
      const {
        data: { user: current },
      } = await supabase.auth.getUser();
      return await syncUserAndProfile(current ?? null);
    } catch {
      return await syncUserAndProfile(null);
    }
  }, [supabase, syncUserAndProfile]);

  useEffect(() => {
    let active = true;

    const init = async () => {
      setLoading(true);
      try {
        const {
          data: { user: current },
        } = await supabase.auth.getUser();
        if (active) {
          await syncUserAndProfile(current ?? null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY") {
        setPendingRecovery(true);
      }
      void syncUserAndProfile(session?.user ?? null).finally(() => {
        if (active) setLoading(false);
      });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase, syncUserAndProfile]);

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      // Limpa o estado local mesmo se estiver offline
    }
    setUser(null);
    setProfile(null);
    router.push("/login");
    router.refresh();
  }, [router, supabase]);

  const value: AuthContextValue = {
    user,
    profile,
    loading,
    isGM: profile?.role === "gm",
    pendingRecovery,
    clearPendingRecovery: () => setPendingRecovery(false),
    refreshProfile,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
}
