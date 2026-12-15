import { errorResponse, jsonResponse } from "@/services/server/db";
import { requireAuthenticatedUser } from "@/services/server/auth";
import { fetchGMRosterData } from "@/services/server/characterQueries";

// GET /api/gm/roster — Painel leve do Mestre (sem sheet_data)
export async function GET() {
  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) return authResult.response;

    if (!authResult.auth.isGM) {
      return errorResponse("403 // Acesso restrito ao Mestre (GM).", 403);
    }

    const payload = await fetchGMRosterData();
    return jsonResponse(payload);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Erro ao carregar Central de Comando do Mestre.";
    return errorResponse(message, 500);
  }
}
