import test from "node:test"
import assert from "node:assert/strict"
import { makePromptOptionsApplier, promptCatalog } from "../src/bridge.js"

test("promptCatalog compacts entries and drops content and templates", () => {
  const items = promptCatalog(
    {
      data: [
        { name: "review", description: "review changes", template: "secret template" },
        { name: "review", description: "duplicate" },
        { name: "OpenCode", description: "docs", content: "very long skill body" },
        { name: "", description: "nameless" },
      ],
    },
    ["data"],
  )
  assert.deepEqual(items, [
    { name: "review", description: "review changes" },
    { name: "OpenCode", description: "docs" },
  ])
})

test("promptCatalog skips hidden agents and items without description", () => {
  const items = promptCatalog({
    data: [
      { id: "build", name: "Build", description: "Default agent", hidden: false },
      { id: "secret", name: "Secret", description: "Hidden", hidden: true },
      { id: "plain", name: "Plain" },
    ],
  })
  assert.deepEqual(items, [
    { name: "Build", description: "Default agent" },
    { name: "Plain" },
  ])
})

test("prompt options discover commands, skills and agents independently and never read files", async () => {
  const requested = []
  const fetchJSON = async (path) => {
    requested.push(path)
    if (path === "/api/command") return { data: [{ name: "review", description: "review changes", template: "..." }] }
    if (path === "/api/skill") return { data: [{ name: "graphify", description: "Explore code", content: "..." }] }
    if (path === "/api/agent") return { data: [{ name: "plan", description: "Read-only planning", hidden: false }, { name: "x", hidden: true }] }
    return null
  }
  const options = await makePromptOptionsApplier(null, fetchJSON)({ sessionID: "ses_1" })
  assert.deepEqual(options, {
    commands: [{ name: "review", description: "review changes" }],
    skills: [{ name: "graphify", description: "Explore code" }],
    agents: [{ name: "plan", description: "Read-only planning" }],
  })
  assert.deepEqual(requested.sort(), ["/api/agent", "/api/command", "/api/skill"])
  assert.equal(requested.some((path) => path.includes("/fs")), false)
})

test("prompt options tolerate a failing catalog and still return the others", async () => {
  const fetchJSON = async (path) => {
    if (path === "/api/command") throw new Error("boom")
    if (path === "/api/skill") return { data: [{ name: "animate", description: "Animations" }] }
    if (path === "/api/agent") return { data: [{ name: "build", description: "Default" }] }
    return null
  }
  const options = await makePromptOptionsApplier(null, fetchJSON)()
  assert.deepEqual(options, {
    commands: [],
    skills: [{ name: "animate", description: "Animations" }],
    agents: [{ name: "build", description: "Default" }],
  })
})
