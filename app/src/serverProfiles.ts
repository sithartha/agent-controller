import type { SkinId, ThemeOption } from "./theme"

export type ServerProfile = {
  id: string
  name: string
  host: string
  port: number
}

export type ServerTheme = { skin: SkinId; option: ThemeOption }

export function normalizeServerHost(value: string): string {
  return value
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .replace(/:\d+$/, "")
}

export function serverProfileId(host: string, port: number): string {
  return `${normalizeServerHost(host)}:${port}`
}

/** Keep legacy URL-based names from showing scheme and port in the UI. */
export function cleanServerName(name: string | null | undefined, host: string): string {
  const normalizedHost = normalizeServerHost(host)
  const trimmed = name?.trim() ?? ""
  if (!trimmed) return normalizedHost
  if (/^https?:\/\//i.test(trimmed) || /^[^/\s]+:\d+$/.test(trimmed)) return normalizedHost
  return trimmed
}

export function makeServerProfile(input: { host: string; port: number; name?: string }): ServerProfile {
  const host = normalizeServerHost(input.host)
  return {
    id: serverProfileId(host, input.port),
    name: cleanServerName(input.name, host),
    host,
    port: input.port,
  }
}

/** Build the first server profile from legacy single-server keys, if present. */
export function migrateLegacyServer(input: {
  token?: string | null
  host?: string | null
  port?: number | null
  name?: string | null
}): { profile: ServerProfile; token: string } | null {
  if (!input.token || !input.host || !input.port) return null
  const host = normalizeServerHost(input.host)
  if (!host || !Number.isInteger(input.port) || input.port <= 0 || input.port > 65535) return null
  const profile = makeServerProfile({ host, port: input.port, name: input.name || host })
  return { profile, token: input.token }
}

/** Assign a migrated legacy theme to the legacy server IP without overwriting newer entries. */
export function migrateThemeMap(existing: Record<string, ServerTheme>, host?: string | null, theme?: ServerTheme | null): Record<string, ServerTheme> {
  const next = { ...existing }
  if (!host || !theme) return next
  const key = normalizeServerHost(host)
  if (!key || next[key]) return next
  next[key] = theme
  return next
}
