const LAST_ACTIVE_CHAR_KEY = "netshell_last_character_id";

export function rememberLastCharacterId(userId: string, characterId: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${LAST_ACTIVE_CHAR_KEY}_${userId}`, characterId);
  } catch {
    // Ignora falhas de acesso ao localStorage
  }
}

export function getLastCharacterId(userId: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(`${LAST_ACTIVE_CHAR_KEY}_${userId}`);
  } catch {
    return null;
  }
}
