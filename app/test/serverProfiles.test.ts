import test from "node:test"
import assert from "node:assert/strict"
import { cleanServerName, makeServerProfile, migrateLegacyServer, migrateThemeMap, normalizeServerHost, serverProfileId } from "../src/serverProfiles"
import { serverTokenKey } from "../src/tokenStore"

test("server profile ids normalize host and port", () => {
  assert.equal(normalizeServerHost(" http://192.168.1.204:38963/path "), "192.168.1.204")
  assert.equal(serverProfileId("192.168.1.204", 38963), "192.168.1.204:38963")
  const profile = makeServerProfile({ host: "192.168.1.204", port: 38963, name: "Raspberry Pi" })
  assert.deepEqual(profile, { id: "192.168.1.204:38963", name: "Raspberry Pi", host: "192.168.1.204", port: 38963 })
})

test("legacy URL names are cleaned so the connection does not show a scheme or port", () => {
  assert.equal(cleanServerName("http://192.168.1.11:38963", "192.168.1.11"), "192.168.1.11")
  assert.equal(cleanServerName("192.168.1.11:38963", "192.168.1.11"), "192.168.1.11")
  assert.equal(cleanServerName("MacBook", "192.168.1.11"), "MacBook")
  assert.equal(cleanServerName("", "192.168.1.11"), "192.168.1.11")
})

test("per-server secure storage keys use only SecureStore-safe characters", () => {
  const mac = serverTokenKey("192.168.1.11:38963")
  const pi = serverTokenKey("192.168.1.204:38963")
  assert.match(mac, /^[A-Za-z0-9._-]+$/)
  assert.match(pi, /^[A-Za-z0-9._-]+$/)
  assert.notEqual(mac, pi)
})

test("legacy single-server settings migrate into the first profile", () => {
  const migrated = migrateLegacyServer({ token: "tok", host: "192.168.1.11", port: 38963, name: "MacBook" })
  assert.deepEqual(migrated, {
    profile: { id: "192.168.1.11:38963", name: "MacBook", host: "192.168.1.11", port: 38963 },
    token: "tok",
  })
  assert.equal(migrateLegacyServer({ token: null, host: "192.168.1.11", port: 38963 }), null)
  assert.equal(migrateLegacyServer({ token: "tok", host: "", port: 38963 }), null)
})

test("legacy theme migrates to the legacy host without overwriting existing per-IP themes", () => {
  const migrated = migrateThemeMap({}, "192.168.1.11", { skin: "terminal", option: "dark" })
  assert.deepEqual(migrated, { "192.168.1.11": { skin: "terminal", option: "dark" } })
  const kept = migrateThemeMap(migrated, "192.168.1.11", { skin: "starwars", option: "sith" })
  assert.deepEqual(kept, migrated)
})
