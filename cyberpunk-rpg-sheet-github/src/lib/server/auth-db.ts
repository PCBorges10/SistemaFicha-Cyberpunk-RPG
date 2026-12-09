import postgres from "postgres";
import { createClient } from "@/lib/supabase/server";

type SqlClient = ReturnType<typeof postgres>;

let cachedSql: SqlClient | null = null;

function ensureSql(): SqlClient {
  if (!cachedSql) {
    const rawUrl = process.env.DATABASE_URL;
    if (!rawUrl) {
      throw new Error("A variável de ambiente DATABASE_URL não está definida.");
    }
    const cleanUrl = rawUrl.split("?")[0];
    cachedSql = postgres(cleanUrl, {
      prepare: false,
      fetch_types: false,
      ssl: { rejectUnauthorized: false },
      max: 3,
      idle_timeout: 5,
      connect_timeout: 10,
      max_lifetime: 20,
    });
  }
  return cachedSql;
}

export function resetDatabase() {
  if (cachedSql) {
    const old = cachedSql;
    cachedSql = null;
    old.end({ timeout: 1 }).catch(() => {});
  }
}

function isRetryableConnectionError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("CONNECTION_DESTROYED") ||
    msg.includes("CONNECTION_ENDED") ||
    msg.includes("CONNECTION_CLOSED") ||
    msg.includes("ECONNRESET") ||
    msg.includes("ETIMEDOUT") ||
    msg.includes("broken pipe")
  );
}

const resilientSql: SqlClient = new Proxy((() => {}) as unknown as SqlClient, {
  apply(_target, _thisArg, args) {
    const firstArg = args[0];
    const isTemplateQuery =
      Array.isArray(firstArg) &&
      typeof firstArg === "object" &&
      firstArg !== null &&
      "raw" in firstArg;

    if (!isTemplateQuery) {
      return Reflect.apply(ensureSql(), undefined, args);
    }

    const execute = () =>
      Reflect.apply(ensureSql(), undefined, args) as Promise<unknown>;

    return execute().catch((err: unknown) => {
      if (isRetryableConnectionError(err)) {
        resetDatabase();
        return execute();
      }
      throw err;
    });
  },
  get(_target, prop) {
    const client = ensureSql();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export function getDatabase() {
  return { sql: resilientSql };
}

function withTimeout<T>(promise: PromiseLike<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Tempo limite excedido ao contactar o Supabase."));
    }, ms);
    Promise.resolve(promise).then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export type UserRole = "player" | "gm";

export interface AuthenticatedContext {
  userId: string;
  email: string;
  displayName: string;
  role: UserRole;
  isGM: boolean;
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}

export function errorResponse(message: string, status = 400): Response {
  return jsonResponse({ error: message }, status);
}

export async function requireAuthenticatedUser(): Promise<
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

  const roles = Array.isArray(user.app_metadata?.roles)
    ? user.app_metadata.roles
    : [];
  const hasMetadataGM =
    user.app_metadata?.role === "gm" ||
    roles.includes("gm") ||
    roles.includes("admin");
  const initialRole: UserRole = hasMetadataGM ? "gm" : "player";

  const metaName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";
  const displayName =
    metaName || (user.email ? user.email.split("@")[0] : "Operador");
  const email = user.email ?? "";

  try {
    const db = getDatabase();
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

    const resolvedRole: UserRole = rows[0]?.role === "gm" ? "gm" : "player";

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

export interface RawJoinedCharacterRow {
  id: string;
  owner_id: string;
  name: string;
  street_name: string;
  avatar_url: string | null;
  sheet_data: unknown;
  last_change_summary: string | null;
  last_modified_by: string | null;
  created_at: string;
  updated_at: string;
  owner_display_name: string | null;
  owner_email: string | null;
  owner_role: string | null;
}

export function formatCharacterRow(row: RawJoinedCharacterRow) {
  const parsedSheet =
    typeof row.sheet_data === "string"
      ? JSON.parse(row.sheet_data)
      : row.sheet_data;

  return {
    id: String(row.id),
    owner_id: String(row.owner_id),
    name: String(row.name ?? "Sem Nome"),
    street_name: String(row.street_name ?? ""),
    avatar_url: row.avatar_url ?? null,
    sheet_data: parsedSheet,
    last_change_summary: row.last_change_summary ?? null,
    last_modified_by: row.last_modified_by ?? null,
    created_at: new Date(row.created_at).toISOString(),
    updated_at: new Date(row.updated_at).toISOString(),
    owner: row.owner_display_name
      ? {
          id: String(row.owner_id),
          display_name: String(row.owner_display_name),
          email: String(row.owner_email ?? ""),
          role: (row.owner_role === "gm" ? "gm" : "player") as UserRole,
        }
      : null,
  };
}
