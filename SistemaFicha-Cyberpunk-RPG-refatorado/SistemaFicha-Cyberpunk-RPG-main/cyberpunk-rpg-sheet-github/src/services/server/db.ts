import postgres from "postgres";

type SqlClient = ReturnType<typeof postgres>;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

export function withTimeout<T>(promise: PromiseLike<T>, ms: number): Promise<T> {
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

export function isValidUuid(id: string | null | undefined): id is string {
  return typeof id === "string" && UUID_REGEX.test(id);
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
