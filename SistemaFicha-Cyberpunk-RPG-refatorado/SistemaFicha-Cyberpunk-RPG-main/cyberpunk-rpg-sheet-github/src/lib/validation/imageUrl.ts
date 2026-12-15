import type { CharacterSheet } from "@/types/rpg";

const MAX_IMAGE_URL_LENGTH = 2048;

export interface ImageUrlValidationResult {
  valid: boolean;
  value: string;
  error?: string;
}

/**
 * Valida uma URL de imagem antes de exibir ou persistir no Supabase.
 * - Aceita string vazia (remove imagem)
 * - Bloqueia explicitamente strings `data:image...` (Base64) ou qualquer `data:` URI
 * - Aceita exclusivamente URLs válidas `http://` ou `https://`
 */
export function validateImageUrl(
  raw: string | null | undefined
): ImageUrlValidationResult {
  const trimmed = typeof raw === "string" ? raw.trim() : "";

  if (!trimmed) {
    return { valid: true, value: "" };
  }

  const lower = trimmed.toLowerCase();
  if (lower.startsWith("data:image") || lower.startsWith("data:")) {
    return {
      valid: false,
      value: "",
      error:
        "Imagens em Base64 (data:image) são bloqueadas. Cole uma URL direta começando com https:// ou http://.",
    };
  }

  if (trimmed.length > MAX_IMAGE_URL_LENGTH) {
    return {
      valid: false,
      value: "",
      error: `A URL da imagem é muito longa (máximo de ${MAX_IMAGE_URL_LENGTH} caracteres).`,
    };
  }

  if (!lower.startsWith("http://") && !lower.startsWith("https://")) {
    return {
      valid: false,
      value: "",
      error: "Informe uma URL direta válida começando com https:// ou http://.",
    };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return {
        valid: false,
        value: "",
        error: "Apenas links http:// ou https:// são permitidos.",
      };
    }
    return { valid: true, value: parsed.toString() };
  } catch {
    return {
      valid: false,
      value: "",
      error: "URL de imagem inválida. Verifique o endereço informado.",
    };
  }
}

/**
 * Sanitiza silenciosamente uma URL de imagem, retornando `""` se for Base64 ou inválida.
 */
export function sanitizeImageUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const result = validateImageUrl(raw);
  return result.valid ? result.value : "";
}

/**
 * Verifica se a string é um data URI Base64 de imagem.
 */
export function isBase64Image(raw: unknown): boolean {
  if (typeof raw !== "string") return false;
  const lower = raw.trim().toLowerCase();
  return lower.startsWith("data:image") || lower.startsWith("data:");
}

/**
 * Valida todos os campos de imagem de uma ficha antes de salvar no banco.
 * Impede que qualquer `data:image` seja gravado em `avatar_url`, `sheet_data.identity.portrait`
 * ou nos `imageUrl` de habilidades, inventário e ciberimplantes.
 */
export function validateSheetImageUrls(
  sheet: CharacterSheet
): { ok: true; sheet: CharacterSheet; avatarUrl: string | null } | { ok: false; error: string } {
  const portraitCheck = validateImageUrl(sheet.identity?.portrait);
  if (!portraitCheck.valid) {
    return {
      ok: false,
      error: `Retrato inválido: ${portraitCheck.error}`,
    };
  }

  for (const ab of sheet.abilities ?? []) {
    const check = validateImageUrl(ab.imageUrl);
    if (!check.valid) {
      return {
        ok: false,
        error: `Imagem da habilidade "${ab.name}" inválida: ${check.error}`,
      };
    }
  }

  for (const item of sheet.inventory ?? []) {
    const check = validateImageUrl(item.imageUrl);
    if (!check.valid) {
      return {
        ok: false,
        error: `Imagem do item "${item.name}" inválida: ${check.error}`,
      };
    }
  }

  for (const imp of sheet.implants ?? []) {
    const check = validateImageUrl(imp.imageUrl);
    if (!check.valid) {
      return {
        ok: false,
        error: `Imagem do implante "${imp.name}" inválida: ${check.error}`,
      };
    }
  }

  const normalizedPortrait = portraitCheck.value;
  const cleanSheet: CharacterSheet = {
    ...sheet,
    identity: {
      ...sheet.identity,
      portrait: normalizedPortrait,
    },
    abilities: (sheet.abilities ?? []).map((ab) => ({
      ...ab,
      imageUrl: sanitizeImageUrl(ab.imageUrl) || undefined,
    })),
    inventory: (sheet.inventory ?? []).map((item) => ({
      ...item,
      imageUrl: sanitizeImageUrl(item.imageUrl) || undefined,
    })),
    implants: (sheet.implants ?? []).map((imp) => ({
      ...imp,
      imageUrl: sanitizeImageUrl(imp.imageUrl) || undefined,
    })),
  };

  return {
    ok: true,
    sheet: cleanSheet,
    avatarUrl: normalizedPortrait || null,
  };
}
