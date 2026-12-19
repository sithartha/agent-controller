import type { Rendezvous } from "./bleProtocol"

export type HelperCandidate = {
  deviceId: string
  name?: string
  rendezvous: Rendezvous
}

/** Pick the helper candidate whose rendezvous matches a server profile. */
export function matchHelperCandidate(
  candidates: HelperCandidate[],
  host: string,
  port: number,
): HelperCandidate | null {
  const target = host.trim().toLowerCase()
  if (!target) return null
  return (
    candidates.find(
      (candidate) =>
        candidate.rendezvous.host.trim().toLowerCase() === target && candidate.rendezvous.port === port,
    ) ??
    candidates.find((candidate) => candidate.rendezvous.host.trim().toLowerCase() === target) ??
    null
  )
}
