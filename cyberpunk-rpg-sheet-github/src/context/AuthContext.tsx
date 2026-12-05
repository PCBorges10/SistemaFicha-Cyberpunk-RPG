"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  AUTH_EVENTS,
  getSettings,
  getUser,
  handleAuthCallback,
  logout as identityLogout,
  MissingIdentityError,
  onAuthChange,
  refreshSession as identityRefreshSession,
  type Settings,
  type User,
} from "@netlify/identity";
import { Profile, UserRole } from "@/types/database";
import { sendPresenceHeartbeat } from "@/lib/repositories/characterRepository";

function userToProfile(u: User | null): Profile | null {
  if (!u || !u.id) return null;
  const roles = Array.isArray(u.roles) ? u.roles : [];
  const isGM = roles.includes("gm") || roles.includes("admin");
  const role: UserRole = isGM ? "gm" : "player";
  const metaName =
    typeof u.userMetadata?.full_name === "string"
      ? u.userMetadata.full_name.trim()
      : "";
  const displayName =
    metaName ||
    u.name?.trim() ||
    (u.email ? u.email.split("@")[0] : "Operador");

  return {
    id: u.id,
    display_name: displayName,
    email: u.email ?? "",
    role,
    created_at: u.createdAt ?? new Date().toISOString(),
  };
}

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  settings: Settings | null;
  loading: boolean;
  isIdentityAvailable: boolean;
  isGM: boolean;
  pendingInviteToken: string | null;
  pendingRecovery: boolean;
  clearPendingInvite: () => void;
  clearPendingRecovery: () => void;
  refreshProfile: () => Promise<Profile | null>;
  refreshTokenAndRoles: () => Promise<Profile | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [isIdentityAvailable, setIsIdentityAvailable] = useState(true);
  const [pendingInviteToken, setPendingInviteToken] = useState<string | null>(
    null
  );
  const [pendingRecovery, setPendingRecovery] = useState(false);

  const syncUserState = useCallback((nextUser: User | null) => {
    setUser(nextUser);
    const nextProfile = userToProfile(nextUser);
    setProfile(nextProfile);
    return nextProfile;
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const current = await getUser();
      return syncUserState(current);
    } catch {
      return syncUserState(null);
    }
  }, [syncUserState]);

  const refreshTokenAndRoles = useCallback(async () => {
    try {
      await identityRefreshSession();
      return await refreshProfile();
    } catch {
      return refreshProfile();
    }
  }, [refreshProfile]);

  useEffect(() => {
    let active = true;

    const init = async () => {
      setLoading(true);
      try {
        // 1. Check Identity availability & enabled providers/settings
        try {
          const s = await getSettings();
          if (active) {
            setSettings(s);
            setIsIdentityAvailable(true);
          }
        } catch (err) {
          if (active) {
            if (err instanceof MissingIdentityError) {
              setIsIdentityAvailable(false);
            } else {
              // Identity does not run under local next dev / netlify dev
              setIsIdentityAvailable(false);
            }
          }
        }

        // 2. Process OAuth / confirmation / invite / recovery URL hash callbacks
        try {
          const cb = await handleAuthCallback();
          if (active && cb) {
            if (cb.type === "invite" && cb.token) {
              setPendingInviteToken(cb.token);
            } else if (cb.type === "recovery") {
              setPendingRecovery(true);
              if (cb.user) syncUserState(cb.user);
            } else if (cb.user) {
              syncUserState(cb.user);
            }
          }
        } catch {
          // Ignore if no callback or Identity unavailable locally
        }

        // 3. Read current authenticated user
        const current = await getUser();
        if (active) {
          syncUserState(current);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void init();

    const unsubscribe = onAuthChange((event, nextUser) => {
      if (!active) return;
      if (event === AUTH_EVENTS.RECOVERY) {
        setPendingRecovery(true);
      }
      syncUserState(nextUser);
      setLoading(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [syncUserState]);

  // Presence heartbeat every 15s while authenticated (keeps ONLINE dot live in GM Dashboard)
  useEffect(() => {
    if (!user || !isIdentityAvailable) return;
    void sendPresenceHeartbeat(null);
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        void sendPresenceHeartbeat(null);
      }
    }, 15_000);
    return () => clearInterval(interval);
  }, [isIdentityAvailable, user]);

  const signOut = useCallback(async () => {
    try {
      await identityLogout();
    } catch {
      // Clear local UI state even if offline
    }
    syncUserState(null);
    router.push("/login");
    router.refresh();
  }, [router, syncUserState]);

  const value: AuthContextValue = {
    user,
    profile,
    settings,
    loading,
    isIdentityAvailable,
    isGM: profile?.role === "gm",
    pendingInviteToken,
    pendingRecovery,
    clearPendingInvite: () => setPendingInviteToken(null),
    clearPendingRecovery: () => setPendingRecovery(false),
    refreshProfile,
    refreshTokenAndRoles,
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
