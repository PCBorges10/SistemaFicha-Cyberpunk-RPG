"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function RootRedirectPage() {
  const router = useRouter();
  const {
    user,
    profile,
    loading,
    pendingRecovery,
  } = useAuth();

  useEffect(() => {
    if (loading) return;

    if (pendingRecovery) {
      router.replace("/login?mode=recovery");
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    if (profile?.role === "gm") {
      router.replace("/gm");
    } else {
      router.replace("/characters");
    }
  }, [loading, pendingRecovery, profile?.role, router, user]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 font-mono-tech text-xs text-[#fcee0a]">
      <Loader2 className="w-6 h-6 animate-spin" />
      <span>CONECTANDO AO NETSHELL.OS // SUPABASE AUTH...</span>
    </div>
  );
}
