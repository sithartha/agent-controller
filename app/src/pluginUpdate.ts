import { postPrompt, postStart, type FetchLike } from "./bridgeClient"

/** Prompt for a freshly created agent session that asks it to update the plugin via the setup skill. */
export function buildPluginUpdatePrompt(requiredVersion: string, companionAppVersion?: string | null): string {
  const companionCheck = companionAppVersion
    ? `The phone companion app is version ${companionAppVersion}; check docs/compatibility.md for that companion app version and confirm that plugin ${requiredVersion} matches its row before installing, reporting if the companion app itself needs an update instead.`
    : "Check docs/compatibility.md for the companion app compatibility row and confirm that the required plugin version matches it before installing."
  return [
    `Use the agent-controller-setup skill to update the Agent Controller OpenCode plugin to version ${requiredVersion}.`,
    companionCheck,
    "The phone app detected that the connected plugin version is outdated or unknown and that version mismatch may cause errors.",
    "The user asked for this update from the phone, so replace the existing plugin installation in place, keep the loader and persisted pairing data, and tell the user to restart OpenCode (fully quit and reopen it) when done; the update warning clears only after OpenCode restarts and the phone reconnects.",
    "After installing, run scripts/check-setup.sh to verify the installed plugin version and contract, and make clear that OpenCode still must be restarted.",
    "Do not read, print, or transmit pairing tokens or any other secrets.",
  ].join(" ")
}

/** Create an OpenCode session and ask an agent to perform the plugin update. */
export async function requestPluginUpdate(
  base: string,
  token: string,
  requiredVersion: string,
  fetchImpl: FetchLike = fetch,
  companionAppVersion?: string | null,
): Promise<boolean> {
  const sessionID = await postStart(base, token, "Update Agent Controller plugin", fetchImpl)
  if (!sessionID) return false
  return postPrompt(
    base,
    token,
    sessionID,
    buildPluginUpdatePrompt(requiredVersion, companionAppVersion),
    fetchImpl,
  )
}
