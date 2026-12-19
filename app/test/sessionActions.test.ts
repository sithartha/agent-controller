import test from "node:test"
import assert from "node:assert/strict"
import { loadPromptOptions, startSession, stopSession, switchSession } from "../src/sessionActions"
import { requestPluginUpdate } from "../src/pluginUpdate"
import type { FetchLike } from "../src/bridgeClient"

const fetchStatus = (status: number, body: unknown): FetchLike =>
  (async () => ({ status, ok: status >= 200 && status < 300, json: async () => body })) as unknown as FetchLike

test("startSession syncs after a successful start", async () => {
  let synced = 0
  const ok = await startSession("http://h:1", "t", () => { synced++ }, undefined, fetchStatus(200, { sessionID: "ses_1" }))
  assert.equal(ok, true)
  assert.equal(synced, 1)
})

test("startSession forwards the chosen mode and model", async () => {
  let body: unknown = null
  const fetchImpl = (async (_url: string, init: { body?: string }) => {
    body = JSON.parse(String(init.body))
    return { status: 200, ok: true, json: async () => ({ sessionID: "ses_1" }) }
  }) as unknown as FetchLike
  const ok = await startSession("http://h:1", "t", () => {}, undefined, fetchImpl, {
    agent: "plan",
    model: { providerID: "deepseek", id: "deepseek-flash" },
  })
  assert.equal(ok, true)
  assert.deepEqual(body, { agent: "plan", model: { providerID: "deepseek", id: "deepseek-flash" } })
})

test("startSession forwards the chosen model effort variant", async () => {
  let body: unknown = null
  const fetchImpl = (async (_url: string, init: { body?: string }) => {
    body = JSON.parse(String(init.body))
    return { status: 200, ok: true, json: async () => ({ sessionID: "ses_1" }) }
  }) as unknown as FetchLike
  const ok = await startSession("http://h:1", "t", () => {}, undefined, fetchImpl, {
    agent: "build",
    model: { providerID: "deepseek", id: "deepseek-flash", variant: "high" },
  })
  assert.equal(ok, true)
  assert.deepEqual(body, { agent: "build", model: { providerID: "deepseek", id: "deepseek-flash", variant: "high" } })
})

test("stopSession syncs only when applied", async () => {
  let synced = 0
  assert.equal(await stopSession("http://h:1", "t", () => { synced++ }, "ses_1", fetchStatus(200, {})), true)
  assert.equal(synced, 1)

  let synced2 = 0
  assert.equal(await stopSession("http://h:1", "t", () => { synced2++ }, "ses_1", fetchStatus(409, {})), false)
  assert.equal(synced2, 0)
})

test("switchSession syncs when applied", async () => {
  let synced = 0
  assert.equal(await switchSession("http://h:1", "t", () => { synced++ }, "ses_1", { agent: "plan" }, fetchStatus(200, {})), true)
  assert.equal(synced, 1)
})

test("requestPluginUpdate starts a session then sends the skill update prompt", async () => {
  const requests: { url: string; body: unknown }[] = []
  const fetchImpl = (async (url: string, init?: { body?: string }) => {
    requests.push({ url, body: JSON.parse(String(init?.body || "{}")) })
    if (url.endsWith("/sessions")) {
      return { status: 200, ok: true, json: async () => ({ status: "accepted", sessionID: "ses_update" }) }
    }
    return { status: 200, ok: true, json: async () => ({ status: "accepted" }) }
  }) as unknown as FetchLike
  assert.equal(await requestPluginUpdate("http://h:1", "t", "0.1.3", fetchImpl, "1.0.2"), true)
  assert.equal(requests.length, 2)
  assert.equal(requests[0].url, "http://h:1/sessions")
  assert.equal(requests[1].url, "http://h:1/prompt")
  const body = requests[1].body as { sessionID: string; text: string }
  assert.equal(body.sessionID, "ses_update")
  assert.match(body.text, /agent-controller-setup/)
  assert.match(body.text, /0\.1\.3/)
  assert.match(body.text, /companion app is version 1\.0\.2/i)
})

test("requestPluginUpdate fails without sending a prompt when session creation fails", async () => {
  const requests: string[] = []
  const fetchImpl = (async (url: string) => {
    requests.push(url)
    return { status: 409, ok: false, json: async () => ({ status: "not_applied" }) }
  }) as unknown as FetchLike
  assert.equal(await requestPluginUpdate("http://h:1", "t", "0.1.3", fetchImpl), false)
  assert.deepEqual(requests, ["http://h:1/sessions"])
})

test("loadPromptOptions requests the session-scoped prompt catalogs", async () => {
  let seen: unknown = null
  const fetchImpl = (async (url: string) => {
    seen = url
    return { status: 200, ok: true, json: async () => ({ commands: [{ name: "review" }], skills: [], agents: [] }) }
  }) as unknown as FetchLike
  const result = await loadPromptOptions("http://h:1", "t", "ses_1", fetchImpl)
  assert.equal(seen, "http://h:1/prompt-options?sessionID=ses_1")
  assert.deepEqual(result.commands, [{ name: "review" }])
})

test("switchSession forwards a model effort variant", async () => {
  let body: unknown = null
  const fetchImpl = (async (_url: string, init: { body?: string }) => {
    body = JSON.parse(String(init.body))
    return { status: 200, ok: true, json: async () => ({}) }
  }) as unknown as FetchLike
  const target = { model: { providerID: "deepseek", id: "deepseek-flash", variant: "max" } }
  assert.equal(await switchSession("http://h:1", "t", () => {}, "ses_1", target, fetchImpl), true)
  assert.deepEqual(body, { sessionID: "ses_1", model: { providerID: "deepseek", id: "deepseek-flash", variant: "max" } })
})
