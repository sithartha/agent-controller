import test from "node:test"
import assert from "node:assert/strict"
import {
  REQUIRED_PLUGIN_VERSION,
  comparePluginVersions,
  isPluginVersionCompatible,
  parsePluginVersion,
  shouldShowPluginUpdateWarning,
} from "../src/pluginVersion"
import { buildPluginUpdatePrompt } from "../src/pluginUpdate"

test("plugin version parsing and comparison", () => {
  assert.deepEqual(parsePluginVersion("0.1.3"), [0, 1, 3])
  assert.deepEqual(parsePluginVersion("v1.2"), [1, 2, 0])
  assert.equal(parsePluginVersion(""), null)
  assert.equal(parsePluginVersion("not-a-version"), null)
  assert.equal(comparePluginVersions("0.1.3", "0.1.3"), 0)
  assert.equal(comparePluginVersions("0.1.4", "0.1.3"), 1)
  assert.equal(comparePluginVersions("0.1.2", "0.1.3"), -1)
  assert.equal(comparePluginVersions("missing", "0.1.3"), null)
})

test("plugin compatibility treats missing, invalid, and older versions as outdated", () => {
  assert.equal(REQUIRED_PLUGIN_VERSION, "0.1.4")
  assert.equal(isPluginVersionCompatible("0.1.4"), true)
  assert.equal(isPluginVersionCompatible("0.1.5"), true)
  assert.equal(isPluginVersionCompatible("1.0.0"), true)
  assert.equal(isPluginVersionCompatible("0.1.2"), false)
  assert.equal(isPluginVersionCompatible("0.0.9"), false)
  assert.equal(isPluginVersionCompatible(undefined), false)
  assert.equal(isPluginVersionCompatible(""), false)
  assert.equal(isPluginVersionCompatible("unknown"), false)
})

test("plugin warning visibility handles outdated, compatible, dismissed, and disconnected states", () => {
  assert.equal(shouldShowPluginUpdateWarning({ connected: true, installed: "0.1.2", dismissed: false }), true)
  assert.equal(shouldShowPluginUpdateWarning({ connected: true, installed: undefined, dismissed: false }), true)
  assert.equal(shouldShowPluginUpdateWarning({ connected: true, installed: "0.1.4", dismissed: false }), false)
  assert.equal(shouldShowPluginUpdateWarning({ connected: true, installed: "0.1.3", dismissed: false }), true)
  assert.equal(shouldShowPluginUpdateWarning({ connected: true, installed: "0.1.2", dismissed: true }), false)
  assert.equal(shouldShowPluginUpdateWarning({ connected: false, installed: "0.1.2", dismissed: false }), false)
})

test("plugin update prompt asks for the setup skill and carries no secrets", () => {
  const prompt = buildPluginUpdatePrompt(REQUIRED_PLUGIN_VERSION, "1.1.0")
  assert.match(prompt, /agent-controller-setup/)
  assert.match(prompt, /0\.1\.4/)
  assert.match(prompt, /replace the existing plugin installation in place/i)
  assert.match(prompt, /pairing/i)
  assert.match(prompt, /restart OpenCode/i)
  assert.match(prompt, /companion app is version 1\.1\.0/i)
  assert.match(prompt, /docs\/compatibility\.md/)
  assert.match(prompt, /check-setup\.sh/)
  assert.doesNotMatch(prompt, /Bearer |token=|\bpassword\b|\bapi[_-]?key\b/i)
})

test("plugin update prompt still checks the compatibility row without an app version", () => {
  const prompt = buildPluginUpdatePrompt(REQUIRED_PLUGIN_VERSION)
  assert.match(prompt, /companion app compatibility row/i)
  assert.doesNotMatch(prompt, /companion app is version/i)
})
