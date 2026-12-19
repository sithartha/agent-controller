import * as SecureStore from "expo-secure-store"
import { DEFAULT_OPTION, DEFAULT_SKIN, isSkinId, migrateStoredTheme, type SkinId, type ThemeOption } from "./theme"
import { cleanServerName, migrateLegacyServer, migrateThemeMap, normalizeServerHost, type ServerProfile, type ServerTheme } from "./serverProfiles"
import { ACTIVE_SERVER_KEY, DEVICE_NAME_KEY, LAST_HOST_KEY, LAST_PORT_KEY, LIVE_ACTIVITY_KEY, MAC_NAME_KEY, SERVER_PROFILES_KEY, SKIN_KEY, THEME_BY_HOST_KEY, THEME_MODE_KEY, THEME_OPTION_KEY, TOKEN_KEY, serverTokenKey, type TokenStore } from "./tokenStore"

// SecureStore needs a keychain entitlement. Unsigned builds (e.g. a simulator build with
// signing disabled) cannot access the keychain, so fall back to an in-memory store to keep
// the connection flow working. Signed builds persist to the Keychain/Keystore as intended.
const memory = new Map<string, string>()

async function read(key: string): Promise<string | null> {
  try {
    const value = await SecureStore.getItemAsync(key)
    if (value != null) return value
  } catch {
    // keychain unavailable
  }
  return memory.get(key) ?? null
}

async function write(key: string, value: string): Promise<void> {
  memory.set(key, value)
  try {
    await SecureStore.setItemAsync(key, value)
  } catch {
    // keychain unavailable
  }
}

async function remove(key: string): Promise<void> {
  memory.delete(key)
  try {
    await SecureStore.deleteItemAsync(key)
  } catch {
    // keychain unavailable
  }
}

/** SecureStore-backed token store with an in-memory fallback. */
export const secureTokenStore: TokenStore = {
  get: () => read(TOKEN_KEY),
  set: (token) => write(TOKEN_KEY, token),
  clear: () => remove(TOKEN_KEY),
}

export function getMacName(): Promise<string | null> {
  return read(MAC_NAME_KEY)
}

export function setMacName(name: string): Promise<void> {
  return write(MAC_NAME_KEY, name)
}

export async function getLiveActivityEnabled(): Promise<boolean> {
  const value = await read(LIVE_ACTIVITY_KEY)
  return value === null ? true : value === "true"
}

export function setLiveActivityEnabled(enabled: boolean): Promise<void> {
  return write(LIVE_ACTIVITY_KEY, enabled ? "true" : "false")
}

export function getDeviceName(): Promise<string | null> {
  return read(DEVICE_NAME_KEY)
}

export function setDeviceName(name: string): Promise<void> {
  return write(DEVICE_NAME_KEY, name)
}

export async function getTheme(): Promise<{ skin: SkinId; option: ThemeOption }> {
  const skin = await read(SKIN_KEY)
  const option = await read(THEME_OPTION_KEY)
  if (skin != null || option != null) {
    return {
      skin: isSkinId(skin) ? skin : DEFAULT_SKIN,
      option: (option as ThemeOption | null) ?? DEFAULT_OPTION,
    }
  }
  // Migrate the legacy single theme value.
  const legacy = await read(THEME_MODE_KEY)
  return migrateStoredTheme(legacy) ?? { skin: DEFAULT_SKIN, option: DEFAULT_OPTION }
}

export async function setTheme(skin: SkinId, option: ThemeOption): Promise<void> {
  await Promise.all([write(SKIN_KEY, skin), write(THEME_OPTION_KEY, option)])
}

async function readThemeMap(): Promise<Record<string, ServerTheme>> {
  const raw = await read(THEME_BY_HOST_KEY)
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw) as Record<string, { skin?: string; option?: string }>
    const result: Record<string, ServerTheme> = {}
    for (const [host, value] of Object.entries(parsed || {})) {
      if (!value) continue
      result[normalizeServerHost(host)] = {
        skin: isSkinId(value.skin) ? value.skin : DEFAULT_SKIN,
        option: (value.option as ThemeOption | undefined) ?? DEFAULT_OPTION,
      }
    }
    return result
  } catch {
    return {}
  }
}

async function writeThemeMap(map: Record<string, ServerTheme>): Promise<void> {
  await write(THEME_BY_HOST_KEY, JSON.stringify(map))
}

/** Read the theme remembered for a server IP, falling back to defaults. */
export async function getThemeForHost(host: string): Promise<ServerTheme> {
  const map = await readThemeMap()
  const theme = map[normalizeServerHost(host)]
  if (theme) return theme
  return { skin: DEFAULT_SKIN, option: DEFAULT_OPTION }
}

export async function setThemeForHost(host: string, skin: SkinId, option: ThemeOption): Promise<void> {
  const key = normalizeServerHost(host)
  if (!key) return
  const map = await readThemeMap()
  map[key] = { skin, option }
  await writeThemeMap(map)
}

export async function getServerProfiles(): Promise<ServerProfile[]> {
  const raw = await read(SERVER_PROFILES_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (p): p is ServerProfile =>
        Boolean(p && typeof p.id === "string" && typeof p.host === "string" && typeof p.port === "number"),
    )
  } catch {
    return []
  }
}

export async function saveServerProfiles(profiles: ServerProfile[]): Promise<void> {
  await write(SERVER_PROFILES_KEY, JSON.stringify(profiles))
}

export async function getActiveServerId(): Promise<string | null> {
  return read(ACTIVE_SERVER_KEY)
}

export async function setActiveServerId(id: string | null): Promise<void> {
  if (id) await write(ACTIVE_SERVER_KEY, id)
  else await remove(ACTIVE_SERVER_KEY)
}

export async function getServerToken(id: string): Promise<string | null> {
  return read(serverTokenKey(id))
}

export async function setServerToken(id: string, token: string): Promise<void> {
  await write(serverTokenKey(id), token)
}

export async function deleteServerToken(id: string): Promise<void> {
  await remove(serverTokenKey(id))
}

/** Load profiles and migrate a legacy single-server install on first use. */
export async function loadServerProfiles(): Promise<{ profiles: ServerProfile[]; activeId: string | null }> {
  let profiles = await getServerProfiles()
  let activeId = await getActiveServerId()
  const legacyToken = await secureTokenStore.get()
  const legacyHost = await getLastHost()
  const legacyPort = await getLastPort()
  if (profiles.length === 0) {
    const legacy = migrateLegacyServer({
      token: legacyToken,
      host: legacyHost,
      port: legacyPort,
      name: (await getMacName()) || legacyHost,
    })
    if (legacy) {
      profiles = [legacy.profile]
      activeId = legacy.profile.id
      await setServerToken(legacy.profile.id, legacy.token)
      const legacyTheme = await getTheme()
      const themeMap = migrateThemeMap(await readThemeMap(), legacy.profile.host, legacyTheme)
      await writeThemeMap(themeMap)
      await saveServerProfiles(profiles)
      await setActiveServerId(activeId)
    }
  } else if (legacyToken && legacyHost && legacyPort) {
    // A profile may predate the per-server token key (for example after an
    // interrupted migration); restore its token from the legacy single-server key.
    const host = normalizeServerHost(legacyHost)
    for (const profile of profiles) {
      if (profile.host === host && profile.port === legacyPort && !(await getServerToken(profile.id))) {
        await setServerToken(profile.id, legacyToken)
      }
    }
  }
  const cleaned = profiles.map((profile) => {
    const name = cleanServerName(profile.name, profile.host)
    return name === profile.name ? profile : { ...profile, name }
  })
  if (cleaned.some((profile, index) => profile !== profiles[index])) {
    profiles = cleaned
    await saveServerProfiles(profiles)
  }
  if (activeId && !profiles.some((profile) => profile.id === activeId)) activeId = profiles[0]?.id ?? null
  if (!activeId && profiles.length > 0) activeId = profiles[0].id
  return { profiles, activeId }
}

/** The last bridge host/port this phone reached, for connecting again directly. */
export function getLastHost(): Promise<string | null> {
  return read(LAST_HOST_KEY)
}

export function setLastHost(host: string): Promise<void> {
  return write(LAST_HOST_KEY, host)
}

export async function getLastPort(): Promise<number | null> {
  const value = await read(LAST_PORT_KEY)
  const port = Number(value)
  return value != null && Number.isInteger(port) && port > 0 && port <= 65535 ? port : null
}

export function setLastPort(port: number): Promise<void> {
  return write(LAST_PORT_KEY, String(port))
}

export async function clearLastAddress(): Promise<void> {
  await remove(LAST_HOST_KEY)
  await remove(LAST_PORT_KEY)
}

/** Generic secure read/write for small internal values (e.g. diagnostics). */
export function readSecure(key: string): Promise<string | null> {
  return read(key)
}

export function writeSecure(key: string, value: string): Promise<void> {
  return write(key, value)
}
