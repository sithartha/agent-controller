export interface TokenStore {
  get(): Promise<string | null>
  set(token: string): Promise<void>
  clear(): Promise<void>
}

export const TOKEN_KEY = "openisland.token"
export const MAC_NAME_KEY = "openisland.macName"
export const LIVE_ACTIVITY_KEY = "openisland.liveActivity.enabled"
export const DEVICE_NAME_KEY = "openisland.deviceName"
export const THEME_MODE_KEY = "openisland.themeMode"
export const SKIN_KEY = "openisland.skin"
export const THEME_OPTION_KEY = "openisland.themeOption"
export const LAST_HOST_KEY = "openisland.lastHost"
export const LAST_PORT_KEY = "openisland.lastPort"
export const DIAGNOSTIC_KEY = "openisland.diagnostics"
export const SERVER_PROFILES_KEY = "openisland.serverProfiles.v1"
export const ACTIVE_SERVER_KEY = "openisland.activeServer.v1"
export const THEME_BY_HOST_KEY = "openisland.themeByHost.v1"
export const SERVER_TOKEN_PREFIX = "openisland.serverToken."

/** SecureStore keys may only contain letters, digits, dots, hyphens, and underscores. */
export function serverTokenKey(id: string): string {
  return `${SERVER_TOKEN_PREFIX}${id.replace(/[^A-Za-z0-9._-]/g, "_")}`
}

/** In-memory store used by tests and as a fallback. */
export function memoryTokenStore(initial: string | null = null): TokenStore {
  let token = initial
  return {
    get: async () => token,
    set: async (next) => {
      token = next
    },
    clear: async () => {
      token = null
    },
  }
}
