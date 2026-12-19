import type { Theme } from "./theme"

/**
 * Theme-aware colours for the live shell/tool output block. Kept as a pure
 * helper so every skin can share the same readable token choices and the
 * contrast test can verify the actual foreground/background pairs.
 */
export function shellOutputColors(t: Theme) {
  return {
    background: t.badgeBg,
    border: t.border,
    text: t.badgeText,
    command: t.badgeText,
  }
}

export function shellOutputStyles(t: Theme, radius = 12, fontFamily?: string) {
  const colors = shellOutputColors(t)
  return {
    toolOutput: {
      borderRadius: radius,
      paddingVertical: 10,
      paddingHorizontal: 12,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 4,
    },
    toolOutputLine: {
      fontSize: 11,
      lineHeight: 15,
      color: colors.text,
      ...(fontFamily ? { fontFamily } : {}),
    },
    toolOutputCommand: {
      color: colors.command,
      fontWeight: "700" as const,
    },
  }
}
