import postgres from "postgres";
import { getUser } from "@netlify/identity";

let cachedSql: ReturnType<typeof postgres> | null = null;

export function getDatabase() {
  if (!cachedSql) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("A variável de ambiente DATABASE_URL não está definida.");
    }
    cachedSql = postgres(connectionString, {
      prepare: false,
      ssl: "require",
      max: 1,
    });
  }
  return { sql: cachedSql };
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
  const user = await getUser();
  if (!user || !user.id) {
    return {
      ok: false,
      response: errorResponse("Não autenticado. Faça login novamente.", 401),
    };
  }

  const roles = Array.isArray(user.roles) ? user.roles : [];
  const isGM = roles.includes("gm") || roles.includes("admin");
  const role: UserRole = isGM ? "gm" : "player";

  const metaName =
    typeof user.userMetadata?.full_name === "string"
      ? user.userMetadata.full_name.trim()
      : "";
  const displayName =
    metaName ||
    user.name?.trim() ||
    (user.email ? user.email.split("@")[0] : "Operador");
  const email = user.email ?? "";

  const db = getDatabase();
  await db.sql`
    INSERT INTO public.profiles (id, display_name, email, role, last_seen_at)
    VALUES (${user.id}, ${displayName}, ${email}, ${role}, NOW())
    ON CONFLICT (id) DO UPDATE SET
      display_name = EXCLUDED.display_name,
      email = EXCLUDED.email,
      role = EXCLUDED.role,
      last_seen_at = NOW()
  `;

  return {
    ok: true,
    auth: {
      userId: user.id,
      email,
      displayName,
      role,
      isGM,
    },
  };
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
