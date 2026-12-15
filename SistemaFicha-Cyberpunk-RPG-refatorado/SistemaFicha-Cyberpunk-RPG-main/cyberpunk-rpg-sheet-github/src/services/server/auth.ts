import type { User } from "@supabase/supabase-js";
import type { UserRole } from "@/types/database";
import { createClient } from "@/services/supabase/server";
import { hasGmMetadataRole } from "@/lib/authRoles";
import {
  errorResponse,
  getDatabase,
  resetDatabase,
  withTimeout,
} from "@/services/server/db";

export { hasGmMetadataRole };

export interface AuthenticatedContext {
  userId: string;
  email: string;
  displayName: string;
  role: UserRole;
  isGM: boolean;
}

export function resolveDisplayName(user: Pick<User, "email" | "user_metadata">): string {
  const metaName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";
  return metaName || (user.email ? user.email.split("@")[0] : "Operador");
}

export async function requireAuthenticatedUser(options?: {
  touchProfile?: boolean;
}): Promise<
  | { ok: true; auth: AuthenticatedContext }
  | { ok: false; response: Response }
> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user || !user.id) {
    return {
      ok: false,
      response: errorResponse("Não autenticado. Faça login novamente.", 401),
    };
  }

  const hasMetadataGM = hasGmMetadataRole(user.app_metadata);
  const initialRole: UserRole = hasMetadataGM ? "gm" : "player";
  const displayName = resolveDisplayName(user);
  const email = user.email ?? "";

  try {
    const db = getDatabase();
    let resolvedRole: UserRole | null = null;

    if (!options?.touchProfile) {
      const existing = await withTimeout(
        db.sql<{ role: string }[]>`
          SELECT role
          FROM public.profiles
          WHERE id = ${user.id}
          LIMIT 1
        `,
        10000
      );

      if (existing.length > 0 && (!hasMetadataGM || existing[0].role === "gm")) {
        resolvedRole = existing[0].role === "gm" ? "gm" : "player";
      }
    }

    if (!resolvedRole) {
      const rows = await withTimeout(
        db.sql<{ role: string }[]>`
          INSERT INTO public.profiles (id, display_name, email, role, last_seen_at)
          VALUES (${user.id}, ${displayName}, ${email}, ${initialRole}, NOW())
          ON CONFLICT (id) DO UPDATE SET
            display_name = EXCLUDED.display_name,
            email = EXCLUDED.email,
            role = CASE
              WHEN ${hasMetadataGM} THEN 'gm'
              ELSE public.profiles.role
            END,
            last_seen_at = NOW()
          RETURNING role
        `,
        10000
      );
      resolvedRole = rows[0]?.role === "gm" ? "gm" : "player";
    }

    return {
      ok: true,
      auth: {
        userId: user.id,
        email,
        displayName,
        role: resolvedRole,
        isGM: resolvedRole === "gm",
      },
    };
  } catch (err) {
    resetDatabase();
    const detail = err instanceof Error ? err.message : "Erro desconhecido";
    return {
      ok: false,
      response: errorResponse(`Erro na base de dados: ${detail}`, 503),
    };
  }
}
