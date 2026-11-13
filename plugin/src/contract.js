import { readFileSync } from "node:fs"
import { homedir } from "node:os"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"

/** Where issued pairing tokens live so a paired phone survives a bridge restart. */
export function defaultPairingStorePath() {
  const stateHome = process.env.XDG_STATE_HOME || `${process.env.HOME || homedir()}/.local/state`
  return `${stateHome}/open-island/pairing.json`
}

/** Environment override for the contract file (tests and emergency repair). */
export const CONTRACT_ENV = "OPEN_ISLAND_MOBILE_CONTRACT"
export const CONTRACT_ERROR_CODE = "OPEN_ISLAND_CONTRACT_UNAVAILABLE"

/** Stable, actionable failure for a plugin that cannot read its wire contract. */
export class ContractUnavailableError extends Error {
  constructor(tried, reason, cause) {
    const lines = [
      "open-island-mobile plugin: cannot load its wire contract (contract/contract.json).",
      "Tried:",
      ...tried.map((path) => `  - ${path}`),
      `Reason: ${reason}.`,
      "Reinstall the current open-island-mobile-plugin-<version>.zip, then restart OpenCode.",
    ]
    super(lines.join("\n"))
    this.name = "ContractUnavailableError"
    this.code = CONTRACT_ERROR_CODE
    this.paths = tried.map(({ path, source }) => path)
    this.cause = cause
  }
}

/** Candidate contract files, most specific first. */
function contractCandidates(env) {
  const candidates = []
  const override = env[CONTRACT_ENV]
  if (override) candidates.push({ path: resolve(override), source: "override" })
  // Packaged layout: <package>/src/contract.js -> <package>/contract/contract.json.
  candidates.push({
    path: fileURLToPath(new URL("../contract/contract.json", import.meta.url)),
    source: "package",
  })
  // Repository layout: plugin/src/contract.js -> <repo>/contract/contract.json.
  candidates.push({
    path: fileURLToPath(new URL("../../contract/contract.json", import.meta.url)),
    source: "repository",
  })
  return candidates
}

let cached

/**
 * Load the shared wire contract (cached).
 *
 * The packaged copy is preferred so an installed plugin never depends on the
 * repository layout or a user-level file. The repository copy keeps development
 * and tests working without a build step.
 */
export function loadContract(env = process.env) {
  if (cached) return cached
  const candidates = contractCandidates(env)
  const tried = candidates.map(({ path, source }) => ({ path, source }))
  let reason = "file not found"
  let cause

  for (const candidate of candidates) {
    let raw
    try {
      raw = readFileSync(candidate.path, "utf8")
    } catch (err) {
      // A missing candidate falls through to the next one; any other read
      // failure means the file exists but is unusable, which is not fixed by
      // trying another location.
      if (err && (err.code === "ENOENT" || err.code === "ENOTDIR")) continue
      reason = `cannot read ${candidate.path} (${err && err.code ? err.code : "unknown error"})`
      cause = err
      throw new ContractUnavailableError(tried, reason, cause)
    }
    try {
      cached = JSON.parse(raw)
      return cached
    } catch (err) {
      reason = `${candidate.path} is not valid JSON`
      cause = err
      throw new ContractUnavailableError(tried, reason, cause)
    }
  }

  throw new ContractUnavailableError(tried, reason, cause)
}

/** Resolve runtime configuration, allowing environment overrides. */
export function configFromEnv(env = process.env) {
  const contract = loadContract(env)
  const port = env.OPEN_ISLAND_MOBILE_PORT ? Number(env.OPEN_ISLAND_MOBILE_PORT) : contract.bridge.defaultPort
  const helperUrl =
    env.OPEN_ISLAND_HELPER_URL ||
    `http://${contract.helper.host}:${contract.helper.defaultPort}${contract.helper.ringPath}`
  const keepaliveMs = env.OPEN_ISLAND_MOBILE_KEEPALIVE_MS
    ? Number(env.OPEN_ISLAND_MOBILE_KEEPALIVE_MS)
    : 15000
  const applyTimeoutMs = env.OPEN_ISLAND_MOBILE_APPLY_TIMEOUT_MS
    ? Number(env.OPEN_ISLAND_MOBILE_APPLY_TIMEOUT_MS)
    : 10000
  return { host: contract.bridge.host, port, helperUrl, keepaliveMs, applyTimeoutMs, pairingStorePath: env.OPEN_ISLAND_MOBILE_PAIRING_FILE || defaultPairingStorePath() }
}
