import test from "node:test"
import assert from "node:assert/strict"
import { matchHelperCandidate, type HelperCandidate } from "../src/helperDiscovery"

const candidates: HelperCandidate[] = [
  { deviceId: "mac-helper", name: "MacBook Helper", rendezvous: { host: "192.168.1.11", port: 38963 } },
  { deviceId: "alt-port", rendezvous: { host: "192.168.1.204", port: 39000 } },
  { deviceId: "pi-helper", name: "Raspberry Pi Helper", rendezvous: { host: "192.168.1.204", port: 38963 } },
]

test("matches the helper by rendezvous host and port", () => {
  assert.equal(matchHelperCandidate(candidates, "192.168.1.204", 38963)?.deviceId, "pi-helper")
  assert.equal(matchHelperCandidate(candidates, "192.168.1.11", 38963)?.deviceId, "mac-helper")
})

test("prefers exact port but falls back to the same host", () => {
  assert.equal(matchHelperCandidate(candidates, " 192.168.1.204 ", 38963)?.deviceId, "pi-helper")
  assert.equal(matchHelperCandidate(candidates, "192.168.1.204", 40000)?.deviceId, "alt-port")
})

test("matches host case-insensitively and rejects mismatches or empty hosts", () => {
  const named = [{ deviceId: "host", rendezvous: { host: "RaspberryPi.local", port: 38963 } }]
  assert.equal(matchHelperCandidate(named, "raspberrypi.local", 38963)?.deviceId, "host")
  assert.equal(matchHelperCandidate(candidates, "192.168.1.50", 38963), null)
  assert.equal(matchHelperCandidate(candidates, "   ", 38963), null)
})
