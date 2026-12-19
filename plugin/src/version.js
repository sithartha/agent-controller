import { readFileSync } from "node:fs"

let cached
let loaded = false

/** Version of the packaged plugin, read from its package.json. */
export function pluginVersion() {
  if (loaded) return cached
  loaded = true
  try {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))
    cached = typeof pkg.version === "string" && pkg.version.trim() ? pkg.version.trim() : "unknown"
  } catch {
    cached = "unknown"
  }
  return cached
}

/** Test helper: clear the cached version so a changed package.json can be re-read. */
export function resetPluginVersionCache() {
  cached = undefined
  loaded = false
}
