import test from "node:test"
import assert from "node:assert/strict"
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { execFileSync } from "node:child_process"
import { fileURLToPath, pathToFileURL } from "node:url"

const ENTRY = fileURLToPath(new URL("../open-island-mobile.js", import.meta.url))
const SRC = fileURLToPath(new URL("../src", import.meta.url))
const REPO_CONTRACT = fileURLToPath(new URL("../../contract/contract.json", import.meta.url))

/**
 * Build an installed-package layout in a temp directory. The temp root is outside
 * the repository and has no sibling contract/, so resolution cannot fall back to
 * the repository copy.
 */
function makePackage({ includeContract = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), "open-island-plugin-"))
  const pkg = join(root, "pkg")
  mkdirSync(pkg, { recursive: true })
  cpSync(ENTRY, join(pkg, "open-island-mobile.js"))
  cpSync(SRC, join(pkg, "src"), { recursive: true })
  if (includeContract) {
    mkdirSync(join(pkg, "contract"), { recursive: true })
    cpSync(REPO_CONTRACT, join(pkg, "contract", "contract.json"))
  }
  return { root, pkg, cleanup: () => rmSync(root, { recursive: true, force: true }) }
}

/** Run module code in a fresh Node process with a clean, isolated environment. */
function runIsolated(root, code) {
  const env = {
    ...process.env,
    HOME: join(root, "home"),
    XDG_STATE_HOME: join(root, "state"),
    XDG_CONFIG_HOME: join(root, "config"),
  }
  delete env.OPEN_ISLAND_MOBILE_CONTRACT
  return execFileSync(process.execPath, ["--input-type=module", "-e", code], {
    cwd: root,
    env,
    encoding: "utf8",
  })
}

test("an installed package resolves the contract from inside itself", () => {
  const { root, pkg, cleanup } = makePackage()
  try {
    const moduleURL = pathToFileURL(join(pkg, "src", "contract.js")).href
    const output = runIsolated(
      root,
      `
        const { configFromEnv, loadContract } = await import(${JSON.stringify(moduleURL)})
        console.log(JSON.stringify({ config: configFromEnv({}), version: loadContract({}).version }))
      `,
    )
    const result = JSON.parse(output)
    const repoContract = JSON.parse(readFileSync(REPO_CONTRACT, "utf8"))
    assert.equal(result.config.port, 38963)
    assert.equal(result.config.helperUrl, "http://127.0.0.1:38964/ring")
    assert.equal(result.version, repoContract.version)
  } finally {
    cleanup()
  }
})

test("a missing contract fails with an actionable diagnostic", () => {
  const { root, pkg, cleanup } = makePackage({ includeContract: false })
  try {
    const moduleURL = pathToFileURL(join(pkg, "src", "contract.js")).href
    const output = runIsolated(
      root,
      `
        const { loadContract } = await import(${JSON.stringify(moduleURL)})
        try {
          loadContract({})
          console.log(JSON.stringify({ ok: true }))
        } catch (err) {
          console.log(JSON.stringify({ ok: false, name: err.name, code: err.code, message: err.message, paths: err.paths }))
        }
      `,
    )
    const result = JSON.parse(output)
    assert.equal(result.ok, false)
    assert.equal(result.name, "ContractUnavailableError")
    assert.equal(result.code, "OPEN_ISLAND_CONTRACT_UNAVAILABLE")
    assert.ok(result.paths.some((path) => path.endsWith(join("pkg", "contract", "contract.json"))))
    assert.match(result.message, /contract\/contract\.json/)
    assert.match(result.message, /Reinstall the current open-island-mobile-plugin/)
    assert.doesNotMatch(result.message, /^ENOENT/)
  } finally {
    cleanup()
  }
})

test("a failed activation leaves no bridge registered", async () => {
  const { root, pkg, cleanup } = makePackage({ includeContract: false })
  try {
    const bridgeURL = pathToFileURL(join(pkg, "src", "bridge.js")).href
    const output = runIsolated(
      root,
      `
        const { setup } = await import(${JSON.stringify(bridgeURL)})
        try {
          await setup({}, { env: {} })
          console.log(JSON.stringify({ ok: true, started: Boolean(globalThis.__openIslandMobileBridgeStarted) }))
        } catch (err) {
          console.log(JSON.stringify({ ok: false, code: err.code, started: Boolean(globalThis.__openIslandMobileBridgeStarted) }))
        }
      `,
    )
    const result = JSON.parse(output)
    assert.equal(result.ok, false)
    assert.equal(result.code, "OPEN_ISLAND_CONTRACT_UNAVAILABLE")
    assert.equal(result.started, false)
  } finally {
    cleanup()
  }
})
