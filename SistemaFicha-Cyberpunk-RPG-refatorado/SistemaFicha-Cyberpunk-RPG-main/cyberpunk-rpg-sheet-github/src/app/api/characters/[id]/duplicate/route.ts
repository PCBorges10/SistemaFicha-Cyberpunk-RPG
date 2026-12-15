import { errorResponse, isValidUuid, jsonResponse } from "@/services/server/db";
import { requireAuthenticatedUser } from "@/services/server/auth";
import {
  getCharacterFullById,
  insertCharacter,
  recordTelemetryEvent,
} from "@/services/server/characterQueries";
import { sanitizeImageUrl } from "@/lib/validation/imageUrl";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// POST /api/characters/:id/duplicate — Clona ficha sanitizando qualquer Base64 legado
export async function POST(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    if (!isValidUuid(id)) {
      return errorResponse("Identificador de ficha inválido.", 400);
    }

    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) return authResult.response;
    const { auth } = authResult;

    const existing = await getCharacterFullById(id);
    if (!existing) {
      return errorResponse("Ficha não encontrada.", 404);
    }

    if (existing.owner_id !== auth.userId && !auth.isGM) {
      return errorResponse(
        "Acesso negado: você só pode duplicar suas próprias fichas.",
        403
      );
    }

    const nextName = `${existing.name} (Cópia)`;
    const cleanAvatar = sanitizeImageUrl(existing.avatar_url) || null;
    const clonedSheet = {
      ...existing.sheet_data,
      identity: {
        ...existing.sheet_data.identity,
        name: nextName,
        portrait: cleanAvatar ?? "",
      },
    };

    const targetOwnerId = auth.isGM ? existing.owner_id : auth.userId;
    const summary = `Clonado de ${existing.name}`;

    const cloned = await insertCharacter({
      ownerId: targetOwnerId,
      modifiedBy: auth.userId,
      name: nextName,
      streetName: existing.street_name,
      avatarUrl: cleanAvatar,
      sheet: clonedSheet,
      summary,
    });

    await recordTelemetryEvent({
      characterId: cloned.id,
      characterName: cloned.name,
      streetName: cloned.street_name,
      ownerId: targetOwnerId,
      ownerName: cloned.owner?.display_name ?? auth.displayName,
      summary,
      eventType: "insert",
    });

    return jsonResponse(
      {
        character: {
          id: cloned.id,
          owner_id: cloned.owner_id,
          name: cloned.name,
          street_name: cloned.street_name,
          avatar_url: cloned.avatar_url,
          last_change_summary: cloned.last_change_summary,
          updated_at: cloned.updated_at,
          owner: cloned.owner,
        },
      },
      201
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao duplicar ficha.";
    return errorResponse(message, 500);
  }
}
