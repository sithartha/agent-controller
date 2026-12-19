/** Plugin version required by this app build; keep in sync with docs/compatibility.md. */
export const REQUIRED_PLUGIN_VERSION = "0.1.4"

export type ParsedVersion = [number, number, number]

/** Parse a numeric semantic version (major.minor.patch); missing parts are zero. */
export function parsePluginVersion(value?: string | null): ParsedVersion | null {
  if (!value) return null
  const match = String(value).trim().match(/^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:[-+].*)?$/)
  if (!match) return null
  return [Number(match[1]), Number(match[2] ?? 0), Number(match[3] ?? 0)]
}

export function comparePluginVersions(left?: string | null, right?: string | null): number | null {
  const a = parsePluginVersion(left)
  const b = parsePluginVersion(right)
  if (!a || !b) return null
  for (let i = 0; i < 3; i += 1) {
    if (a[i] !== b[i]) return a[i] > b[i] ? 1 : -1
  }
  return 0
}

/** Installed version satisfies the required version when it is equal or newer. */
export function isPluginVersionCompatible(
  installed?: string | null,
  required: string = REQUIRED_PLUGIN_VERSION,
): boolean {
  const comparison = comparePluginVersions(installed, required)
  return comparison !== null && comparison >= 0
}

export function shouldShowPluginUpdateWarning({
  connected,
  installed,
  dismissed,
  required = REQUIRED_PLUGIN_VERSION,
}: {
  connected: boolean
  installed?: string | null
  dismissed: boolean
  required?: string
}): boolean {
  return connected && !dismissed && !isPluginVersionCompatible(installed, required)
}
