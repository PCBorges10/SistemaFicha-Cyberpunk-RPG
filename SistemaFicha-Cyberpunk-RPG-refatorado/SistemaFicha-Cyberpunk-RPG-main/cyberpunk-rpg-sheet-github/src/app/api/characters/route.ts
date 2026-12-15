import type { CharacterSheet } from "@/types/rpg";
import { errorResponse, jsonResponse } from "@/services/server/db";
import { requireAuthenticatedUser } from "@/services/server/auth";
import {
  insertCharacter,
  listCharactersSummaryByOwner,
  recordTelemetryEvent,
} from "@/services/server/characterQueries";
import { validateSheetImageUrls } from "@/lib/validation/imageUrl";
import { normalizeCharacterSheet } from "@/lib/sheet/normalize";

// GET /api/characters — Lista leve das fichas do jogador autenticado (sem sheet_data)
export async function GET() {
  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) return authResult.response;

    const characters = await listCharactersSummaryByOwner(
      authResult.auth.userId
    );
    return jsonResponse({ characters });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao listar fichas.";
    return errorResponse(message, 500);
  }
}

// POST /api/characters — Cria uma nova ficha validando URLs (zero Base64)
export async function POST(req: Request) {
  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) return authResult.response;
    const { auth } = authResult;

    const body = (await req.json()) as {
      sheet?: Partial<CharacterSheet>;
      lastChangeSummary?: string;
    };

    if (!body.sheet || typeof body.sheet !== "object") {
      return errorResponse("Dados da ficha (sheet) obrigatórios.", 400);
    }

    const validation = validateSheetImageUrls(body.sheet as CharacterSheet);
    if (!validation.ok) {
      return errorResponse(validation.error, 400);
    }

    const normalizedSheet = normalizeCharacterSheet(
      validation.sheet,
      validation.avatarUrl
    );
    const name =
      String(normalizedSheet.identity.name ?? "Novo Runner").trim() ||
      "Novo Runner";
    const streetName = String(normalizedSheet.identity.streetName ?? "").trim();
    const summary = body.lastChangeSummary ?? "Ficha criada no sistema";

    normalizedSheet.identity.name = name;
    normalizedSheet.identity.streetName = streetName;
    normalizedSheet.identity.portrait = validation.avatarUrl ?? "";

    const record = await insertCharacter({
      ownerId: auth.userId,
      modifiedBy: auth.userId,
      name,
      streetName,
      avatarUrl: validation.avatarUrl,
      sheet: normalizedSheet,
      summary,
    });

    await recordTelemetryEvent({
      characterId: record.id,
      characterName: record.name,
      streetName: record.street_name,
      ownerId: auth.userId,
      ownerName: auth.displayName,
      summary,
      eventType: "insert",
    });

    return jsonResponse({ character: record }, 201);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao criar ficha.";
    return errorResponse(message, 500);
  }
}
