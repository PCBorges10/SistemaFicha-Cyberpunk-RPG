import type { CharacterSheet } from "@/types/rpg";
import { errorResponse, isValidUuid, jsonResponse } from "@/services/server/db";
import { requireAuthenticatedUser } from "@/services/server/auth";
import {
  deleteCharacterById,
  getCharacterFullById,
  getCharacterMetaById,
  getCharacterViewers,
  recordTelemetryEvent,
  updateCharacterById,
} from "@/services/server/characterQueries";
import { validateSheetImageUrls } from "@/lib/validation/imageUrl";
import { normalizeCharacterSheet } from "@/lib/sheet/normalize";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// GET /api/characters/:id — Carrega UMA ficha completa (com sheet_data) + espectadores
export async function GET(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    if (!isValidUuid(id)) {
      return errorResponse("Identificador de ficha inválido.", 400);
    }

    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) return authResult.response;
    const { auth } = authResult;

    const character = await getCharacterFullById(id);
    if (!character) {
      return errorResponse("Ficha não encontrada.", 404);
    }

    if (character.owner_id !== auth.userId && !auth.isGM) {
      return errorResponse(
        "Acesso negado: você só pode acessar suas próprias fichas.",
        403
      );
    }

    const viewers = await getCharacterViewers(id);
    return jsonResponse({ character, viewers });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao carregar ficha.";
    return errorResponse(message, 500);
  }
}

// PUT /api/characters/:id — Salva ficha validando URLs (zero Base64) sem ecoar sheet_data
export async function PUT(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    if (!isValidUuid(id)) {
      return errorResponse("Identificador de ficha inválido.", 400);
    }

    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) return authResult.response;
    const { auth } = authResult;

    const existing = await getCharacterMetaById(id);
    if (!existing) {
      return errorResponse("Ficha não encontrada.", 404);
    }

    if (existing.owner_id !== auth.userId && !auth.isGM) {
      return errorResponse(
        "Acesso negado: você só pode editar suas próprias fichas.",
        403
      );
    }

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
      {
        ...validation.sheet,
        id,
        updatedAt: new Date().toISOString(),
      },
      validation.avatarUrl
    );

    const name =
      String(normalizedSheet.identity.name ?? existing.name).trim() ||
      "Sem Nome";
    const streetName = String(normalizedSheet.identity.streetName ?? "").trim();
    const summary = body.lastChangeSummary ?? "Ficha atualizada";

    normalizedSheet.identity.name = name;
    normalizedSheet.identity.streetName = streetName;
    normalizedSheet.identity.portrait = validation.avatarUrl ?? "";

    const updated = await updateCharacterById({
      id,
      modifiedBy: auth.userId,
      name,
      streetName,
      avatarUrl: validation.avatarUrl,
      sheet: normalizedSheet,
      summary,
    });

    await recordTelemetryEvent({
      characterId: updated.id,
      characterName: updated.name,
      streetName: updated.street_name,
      ownerId: updated.owner_id,
      ownerName: updated.owner?.display_name ?? auth.displayName,
      summary,
      eventType: "update",
    });

    return jsonResponse({ character: updated });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao salvar ficha.";
    return errorResponse(message, 500);
  }
}

export const PATCH = PUT;

// DELETE /api/characters/:id — Remove ficha permanentemente (sem baixar sheet_data)
export async function DELETE(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    if (!isValidUuid(id)) {
      return errorResponse("Identificador de ficha inválido.", 400);
    }

    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) return authResult.response;
    const { auth } = authResult;

    const existing = await getCharacterMetaById(id);
    if (!existing) {
      return errorResponse("Ficha não encontrada.", 404);
    }

    if (existing.owner_id !== auth.userId && !auth.isGM) {
      return errorResponse(
        "Acesso negado: você só pode excluir suas próprias fichas.",
        403
      );
    }

    await recordTelemetryEvent({
      characterId: null,
      characterName: existing.name,
      streetName: existing.street_name,
      ownerId: existing.owner_id,
      ownerName: existing.owner?.display_name ?? auth.displayName,
      summary: "Ficha removida permanentemente",
      eventType: "delete",
    });

    await deleteCharacterById(id);
    return jsonResponse({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao excluir ficha.";
    return errorResponse(message, 500);
  }
}
