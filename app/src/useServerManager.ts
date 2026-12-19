import { useCallback, useEffect, useRef, useState } from "react"
import Constants from "expo-constants"
import { beginPairing, baseUrl, pollPairing } from "./bridgeClient"
import { BleClient } from "./bleClient"
import type { HelperCandidate } from "./helperDiscovery"
import { makeServerProfile, normalizeServerHost, type ServerProfile } from "./serverProfiles"
import {
  deleteServerToken,
  getServerToken,
  loadServerProfiles,
  saveServerProfiles,
  setActiveServerId,
  setServerToken,
} from "./secureTokenStore"

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const PAIR_POLL_INTERVAL_MS = 2000
const PAIR_POLL_ATTEMPTS = 60

export type AddServerState = {
  status: "idle" | "pairing" | "discovering" | "error"
  message?: string
}

/** Owns the persisted server profile list and pairing new servers. */
export function useServerManager() {
  const [ready, setReady] = useState(false)
  const [profiles, setProfiles] = useState<ServerProfile[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [addState, setAddState] = useState<AddServerState>({ status: "idle" })
  const profilesRef = useRef<ServerProfile[]>([])
  profilesRef.current = profiles
  const deviceName = Constants.deviceName || "iPhone"

  useEffect(() => {
    let mounted = true
    void loadServerProfiles().then(({ profiles: loaded, activeId: loadedActive }) => {
      if (!mounted) return
      setProfiles(loaded)
      setActiveId(loadedActive)
      setReady(true)
    })
    return () => {
      mounted = false
    }
  }, [])

  const persistProfiles = useCallback(async (next: ServerProfile[], nextActive: string | null) => {
    setProfiles(next)
    await saveServerProfiles(next)
    setActiveId(nextActive)
    await setActiveServerId(nextActive)
  }, [])

  const selectServer = useCallback((id: string) => {
    if (!profilesRef.current.some((profile) => profile.id === id)) return
    setActiveId(id)
    void setActiveServerId(id)
  }, [])

  const openAddServer = useCallback(() => {
    setAddState({ status: "idle" })
    setAddOpen(true)
  }, [])

  const closeAddServer = useCallback(() => {
    setAddState((state) => (state.status === "pairing" ? state : { status: "idle" }))
    setAddOpen(false)
  }, [])

  const pairAndAddServer = useCallback(
    async ({ host, port, name, code }: { host: string; port: number; name?: string; code: string }): Promise<boolean> => {
      const normalizedHost = normalizeServerHost(host)
      if (!normalizedHost || !Number.isInteger(port) || port <= 0 || port > 65535) {
        setAddState({ status: "error", message: "Enter a valid address." })
        return false
      }
      if (!code.trim()) {
        setAddState({ status: "error", message: "Enter the pairing code shown on the server." })
        return false
      }
      setAddState({ status: "pairing", message: "Waiting for approval on the server…" })
      try {
        const base = baseUrl(normalizedHost, port)
        const first = await beginPairing(base, deviceName, code.trim())
        if (first.status === "invalid-code") throw new Error("Invalid pairing code.")
        if (first.status === "locked-out") throw new Error("Too many attempts. Wait and try again.")
        if (first.status === "denied") throw new Error("Pairing denied on the server.")
        let token = first.status === "approved" ? first.token : null
        const approvalID = first.status === "pending" ? first.approvalID : null
        for (let attempt = 0; !token && approvalID && attempt < PAIR_POLL_ATTEMPTS; attempt += 1) {
          await sleep(PAIR_POLL_INTERVAL_MS)
          const next = await pollPairing(base, approvalID)
          if (next.status === "denied") throw new Error("Pairing denied on the server.")
          if (next.status === "approved") token = next.token
        }
        if (!token) throw new Error("Pairing timed out.")
        const profile = makeServerProfile({ host: normalizedHost, port, name })
        const current = profilesRef.current
        const exists = current.some((item) => item.id === profile.id)
        const nextProfiles = exists
          ? current.map((item) => (item.id === profile.id ? { ...profile, name: item.name || profile.name } : item))
          : [...current, profile]
        await setServerToken(profile.id, token)
        await persistProfiles(nextProfiles, profile.id)
        setAddState({ status: "idle" })
        setAddOpen(false)
        return true
      } catch (error) {
        const message = error instanceof Error ? error.message : "Pairing failed."
        setAddState({ status: "error", message })
        return false
      }
    },
    [deviceName, persistProfiles],
  )

  const discoverHelpers = useCallback(async (): Promise<HelperCandidate[]> => {
    setAddState({ status: "discovering", message: "Looking for a nearby helper…" })
    const ble = new BleClient()
    try {
      const candidates = await ble.discoverHelpers()
      if (candidates.length === 0) throw new Error("No nearby helper found.")
      setAddState({ status: "idle" })
      return candidates
    } catch (error) {
      setAddState({ status: "error", message: error instanceof Error ? error.message : "No nearby helper found." })
      return []
    }
  }, [])

  const discoverHelper = useCallback(async (): Promise<{ host: string; port: number } | null> => {
    const candidates = await discoverHelpers()
    const first = candidates[0]
    return first ? { host: first.rendezvous.host, port: first.rendezvous.port } : null
  }, [discoverHelpers])

  const renameServer = useCallback(
    async (id: string, name: string) => {
      const trimmed = name.trim()
      const current = profilesRef.current
      const target = current.find((profile) => profile.id === id)
      if (!target || !trimmed) return
      const nextProfiles = current.map((profile) => (profile.id === id ? { ...profile, name: trimmed } : profile))
      const nextActive = activeId && nextProfiles.some((profile) => profile.id === activeId) ? activeId : (nextProfiles[0]?.id ?? null)
      await persistProfiles(nextProfiles, nextActive)
    },
    [activeId, persistProfiles],
  )

  const removeServer = useCallback(
    async (id: string) => {
      const current = profilesRef.current
      const nextProfiles = current.filter((profile) => profile.id !== id)
      let nextActive = activeId === id ? (nextProfiles[0]?.id ?? null) : activeId
      if (nextActive && !nextProfiles.some((profile) => profile.id === nextActive)) nextActive = nextProfiles[0]?.id ?? null
      await deleteServerToken(id)
      await persistProfiles(nextProfiles, nextActive)
    },
    [activeId, persistProfiles],
  )

  const hasToken = useCallback((id: string) => getServerToken(id), [])

  return {
    ready,
    profiles,
    activeId,
    addOpen,
    addState,
    openAddServer,
    closeAddServer,
    pairAndAddServer,
    discoverHelper,
    discoverHelpers,
    renameServer,
    removeServer,
    selectServer,
    hasToken,
  }
}
