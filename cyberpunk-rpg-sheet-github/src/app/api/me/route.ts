import {
  errorResponse,
  jsonResponse,
  requireAuthenticatedUser,
} from "@/lib/server/auth-db";

export async function GET() {
  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) return authResult.response;

    const { auth } = authResult;
    return jsonResponse({
      profile: {
        id: auth.userId,
        display_name: auth.displayName,
        email: auth.email,
        role: auth.role,
        created_at: new Date().toISOString(),
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao verificar sessão.";
    return errorResponse(message, 500);
  }
}
