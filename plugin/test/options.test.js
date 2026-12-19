import test from "node:test"
import assert from "node:assert/strict"
import { modelOption, modelVariants } from "../src/bridge.js"

test("model options report OpenCode effort variants as deduplicated variant ids", () => {
  const option = modelOption({
    providerID: "deepseek",
    id: "deepseek-flash",
    name: "DeepSeek V4.1 Flash",
    variants: [
      { id: "none", body: { thinking: { type: "disabled" } } },
      { id: "low", settings: { reasoningEffort: "low" } },
      { id: "low", settings: { reasoningEffort: "low" } },
      { id: "high", settings: { reasoningEffort: "high" } },
    ],
  })
  assert.deepEqual(option, {
    providerID: "deepseek",
    id: "deepseek-flash",
    name: "DeepSeek V4.1 Flash",
    variant: undefined,
    variants: ["none", "low", "high"],
  })
})

test("model options omit variants when OpenCode reports none or malformed entries", () => {
  assert.deepEqual(modelVariants({ id: "plain" }), [])
  assert.deepEqual(modelVariants({ id: "plain", variants: [] }), [])
  const option = modelOption({ providerID: "deepseek", id: "plain", name: "Plain", variants: [] })
  assert.equal("variants" in option, false)
  assert.equal(option.providerID, "deepseek")
  assert.equal(option.id, "plain")
})

test("model variants tolerate string arrays and object maps", () => {
  assert.deepEqual(modelVariants({ variants: ["low", "medium", "low", ""] }), ["low", "medium"])
  assert.deepEqual(modelVariants({ variants: { low: {}, high: {} } }), ["low", "high"])
})

test("model options keep a legacy single variant field", () => {
  const option = modelOption({ providerID: "anthropic", id: "claude", variant: "high" })
  assert.equal(option.variant, "high")
  assert.equal("variants" in option, false)
})
