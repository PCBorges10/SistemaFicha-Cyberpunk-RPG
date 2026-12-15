export function hasGmMetadataRole(
  appMetadata: Record<string, unknown> | undefined
): boolean {
  const roles = Array.isArray(appMetadata?.roles) ? appMetadata.roles : [];
  return (
    appMetadata?.role === "gm" ||
    roles.includes("gm") ||
    roles.includes("admin")
  );
}
