import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { pluginVersion } from "../src/version.js"

test("plugin version matches package metadata", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))
  assert.equal(pluginVersion(), pkg.version)
  assert.match(pluginVersion(), /^\d+\.\d+\.\d+$/)
})
