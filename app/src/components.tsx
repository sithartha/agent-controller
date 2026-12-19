import { useEffect, useRef, useState, type ReactNode } from "react"
import { ActivityIndicator, Animated, Linking, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native"
import * as Clipboard from "expo-clipboard"
import { LinearGradient } from "expo-linear-gradient"
import { Ionicons } from "@expo/vector-icons"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import type { PendingRequest, Question, QuestionOption, Session } from "./events"
import { optionValue, MAX_TOOL_LINES } from "./events"
import type { Aggregate } from "./aggregate"
import type { Theme } from "./theme"
import { readableInk } from "./theme"
import { dirName } from "./paths"
import { formatCost } from "./format"
import { FadeIn, GlowDot, GradientSurface, HazardBar, PressableScale, Scanlines, TelemetryBars, useReducedMotion } from "./ui"
import { DURATION, EASE } from "./motion"
import { ThemeMark } from "./themeMark"
import { ScreenBackdrop } from "./terminalArt"
import { AgentAvatar } from "./AgentAvatar"
import type { Styles } from "./styles"
import type { PromptOption, PromptOptions } from "./bridgeClient"
import { CONTRACT } from "./contract"
import { normalizeServerHost } from "./serverProfiles"
import { phaseLabel } from "./copy"
import { haptics } from "./haptics"

export const PHASE_COLORS: Record<string, string> = {
  running: "#2e7d32",
  "waiting-permission": "#ef6c00",
  "waiting-answer": "#1565c0",
  completed: "#616161",
}

/** The colour of a phase indicator; the Terminal skin derives it from its own tokens. */
export function phaseColor(theme: Theme, phase: string): string {
  if (theme.skin !== "terminal") return PHASE_COLORS[phase] ?? theme.textMuted
  if (phase === "running") return theme.allow
  if (phase === "waiting-permission") return theme.permissionBorder[0]
  if (phase === "waiting-answer") return theme.questionBorder[0]
  return theme.textMuted
}

/** The Terminal skin keeps action buttons monochrome; other skins keep their semantic fill. */
function actionFill(theme: Theme, semantic: string): string {
  return theme.skin === "terminal" ? theme.text : semantic
}

/** The label colour for a filled action button; terminal keeps ink/paper inversion. */
function actionLabel(theme: Theme, fill: string): string {
  return theme.skin === "terminal" ? (fill === theme.text ? theme.background : theme.text) : readableInk(fill)
}

export type Resolve = (id: string, action: string, answers?: Record<string, string | string[]>) => void

/** A regular hexagon (flat top/bottom, pointy left/right), built from three views. */
export function Hexagon({ size = 30, color, style, children }: { size?: number; color: string; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const rectWidth = Math.round(size * 0.58)
  const triangleWidth = Math.round(size * 0.29)
  const cap: ViewStyle = {
    width: 0,
    height: 0,
    borderTopWidth: size / 2,
    borderBottomWidth: size / 2,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
  }
  return (
    <View style={[{ flexDirection: "row", alignItems: "center" }, style]}>
      <View style={[cap, { borderRightWidth: triangleWidth, borderRightColor: color }]} />
      <View style={{ width: rectWidth, height: size, backgroundColor: color, alignItems: "center", justifyContent: "center" }}>{children}</View>
      <View style={[cap, { borderLeftWidth: triangleWidth, borderLeftColor: color }]} />
    </View>
  )
}

export function BrandMark({ theme }: { theme: Theme }) {
  return (
    <LinearGradient colors={theme.accentGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={brand.mark}>
      <Text style={brand.markText}>AC</Text>
    </LinearGradient>
  )
}

export function GradientButton({ label, onPress, styles, colors }: { label: string; onPress: () => void; styles: Styles; colors: [string, string] }) {
  return (
    <PressableScale onPress={onPress} accessibilityLabel={label}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gradientButton}>
        <Text style={[styles.gradientButtonText, { color: readableInk(colors[0]) }]}>{label}</Text>
      </LinearGradient>
    </PressableScale>
  )
}

type PromptPickerKind = "commands" | "mentions"

function PromptPickerModal({
  visible,
  kind,
  options,
  loading,
  error,
  onSelect,
  onClose,
  theme,
  styles,
}: {
  visible: boolean
  kind: PromptPickerKind | null
  options: PromptOptions | null
  loading: boolean
  error: string | null
  onSelect: (item: PromptOption) => void
  onClose: () => void
  theme: Theme
  styles: Styles
}) {
  if (!kind) return null
  const sections =
    kind === "commands"
      ? [{ title: "Commands", items: options?.commands ?? [] }]
      : [
          { title: "Skills", items: options?.skills ?? [] },
          { title: "Agents", items: options?.agents ?? [] },
        ]
  const hasItems = sections.some((section) => section.items.length > 0)
  const title = kind === "commands" ? "Slash commands" : "Mentions"
  const emptyText = kind === "commands" ? "No slash commands reported" : "No skills or agents reported"
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.confirmBackdrop}>
        <View style={[styles.confirmCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={styles.confirmTitle}>{title}</Text>
          {loading ? (
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 24 }}>
              <ActivityIndicator color={theme.textMuted} />
              <Text style={styles.empty}>Loading…</Text>
            </View>
          ) : error ? (
            <Text style={styles.empty}>{error}</Text>
          ) : !hasItems ? (
            <Text style={styles.empty}>{emptyText}</Text>
          ) : (
            <ScrollView style={styles.pickerScroll}>
              {sections.map((section) =>
                section.items.length > 0 ? (
                  <View key={section.title}>
                    <Text style={styles.pickerSection}>{section.title}</Text>
                    {section.items.map((item) => (
                      <TouchableOpacity
                        key={`${section.title}-${item.name}`}
                        style={styles.pickerCard}
                        onPress={() => onSelect(item)}
                        accessibilityRole="button"
                        accessibilityLabel={item.description ? `${item.name}, ${item.description}` : item.name}
                      >
                        <Text style={styles.pickerCardTitle}>{item.name}</Text>
                        {item.description ? <Text style={styles.pickerCardDescription}>{item.description}</Text> : null}
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : null,
              )}
            </ScrollView>
          )}
          <View style={styles.confirmActions}>
            <PressableScale onPress={onClose} accessibilityLabel="Close picker">
              <View style={[styles.actionInner, { backgroundColor: theme.badgeBg }]}>
                <Text style={[styles.actionText, { color: theme.text }]}>Done</Text>
              </View>
            </PressableScale>
          </View>
        </View>
      </View>
    </Modal>
  )
}

export function InlineInput({
  placeholder,
  submitLabel = "Send",
  onSubmit,
  styles,
  theme,
  onFieldFocus,
  accent = false,
  textColor,
  loadPromptOptions,
}: {
  placeholder: string
  submitLabel?: string
  onSubmit: (text: string) => void
  styles: Styles
  theme: Theme
  onFieldFocus?: (y: number, h: number) => void
  accent?: boolean
  textColor?: string
  loadPromptOptions?: () => Promise<PromptOptions>
}) {
  const [text, setText] = useState("")
  const [picker, setPicker] = useState<PromptPickerKind | null>(null)
  const [promptOptions, setPromptOptions] = useState<PromptOptions | null>(null)
  const [pickerLoading, setPickerLoading] = useState(false)
  const [pickerError, setPickerError] = useState<string | null>(null)
  const inputRef = useRef<TextInput>(null)
  const focusTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (focusTimer.current) clearTimeout(focusTimer.current)
    },
    [],
  )
  const scheduleFocus = () => {
    if (!onFieldFocus) return
    if (focusTimer.current) clearTimeout(focusTimer.current)
    // Let the keyboard/layout settle before measuring the field once on focus.
    focusTimer.current = setTimeout(() => inputRef.current?.measureInWindow?.((_x, y, _w, h) => onFieldFocus(y, h)), 250)
  }
  const submit = () => {
    const value = text.trim()
    if (!value) return
    onSubmit(value)
    setText("")
  }
  const openPicker = async (kind: PromptPickerKind) => {
    if (!loadPromptOptions) return
    setPicker(kind)
    setPickerLoading(true)
    setPickerError(null)
    try {
      const loaded = await loadPromptOptions()
      setPromptOptions(loaded ?? null)
    } catch {
      setPromptOptions(null)
      setPickerError("Couldn't load options")
    } finally {
      setPickerLoading(false)
    }
  }
  const insertToken = (token: string) => {
    setText((current) => {
      if (!current) return `${token} `
      const separator = /\s$/.test(current) ? "" : " "
      return `${current}${separator}${token} `
    })
    setPicker(null)
  }
  const color = accent ? textColor ?? theme.questionText : theme.text
  const input = (
    <TextInput
      ref={inputRef}
      style={[
        loadPromptOptions ? styles.promptInput : styles.freeformInput,
        accent
          ? { color, backgroundColor: "rgba(127,127,127,0.14)", borderColor: "rgba(127,127,127,0.35)" }
          : { color, backgroundColor: theme.inputBg, borderColor: theme.inputBorder },
      ]}
      value={text}
      onChangeText={setText}
      multiline
      scrollEnabled
      placeholder={placeholder}
      placeholderTextColor={theme.textMuted}
      onFocus={scheduleFocus}
      onBlur={() => {
        if (focusTimer.current) {
          clearTimeout(focusTimer.current)
          focusTimer.current = null
        }
      }}
      accessibilityLabel={placeholder}
    />
  )
  if (!loadPromptOptions) {
    return (
      <View style={styles.freeformRow}>
        {input}
        <PressableScale onPress={submit} accessibilityLabel={submitLabel}>
          <View style={[styles.actionInner, { backgroundColor: actionFill(theme, theme.option) }]}>
            <Text style={[styles.actionText, { color: actionLabel(theme, actionFill(theme, theme.option)) }]}>{submitLabel}</Text>
          </View>
        </PressableScale>
      </View>
    )
  }
  return (
    <View style={styles.promptComposer}>
      {input}
      <View style={styles.promptActionsRow}>
        <View style={styles.promptToolsRow}>
          <PressableScale onPress={() => void openPicker("commands")} accessibilityLabel="Slash commands">
            <View style={styles.promptToolButton}>
              <Text style={styles.promptToolButtonText}>/</Text>
            </View>
          </PressableScale>
          <PressableScale onPress={() => void openPicker("mentions")} accessibilityLabel="Mentions">
            <View style={styles.promptToolButton}>
              <Text style={styles.promptToolButtonText}>@</Text>
            </View>
          </PressableScale>
        </View>
        <PressableScale onPress={submit} accessibilityLabel={submitLabel}>
          <View style={[styles.actionInner, { backgroundColor: actionFill(theme, theme.option) }]}>
            <Text style={[styles.actionText, { color: actionLabel(theme, actionFill(theme, theme.option)) }]}>{submitLabel}</Text>
          </View>
        </PressableScale>
      </View>
      <PromptPickerModal
        visible={picker !== null}
        kind={picker}
        options={promptOptions}
        loading={pickerLoading}
        error={pickerError}
        onSelect={(item) => insertToken(picker === "commands" ? `/${item.name}` : `@${item.name}`)}
        onClose={() => setPicker(null)}
        theme={theme}
        styles={styles}
      />
    </View>
  )
}

const URL_RE = /(https?:\/\/[^\s]+)/g

function isLink(part: string): boolean {
  return /^https?:\/\//.test(part)
}

/** Renders text with http(s) URLs as tappable links that open in the browser. */
export function LinkText({
  text,
  style,
  numberOfLines,
  styles,
}: {
  text: string
  style?: StyleProp<TextStyle>
  numberOfLines?: number
  styles: Styles
}) {
  const parts = text.split(URL_RE)
  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {parts.map((part, index) =>
        isLink(part) ? (
          <Text key={index} style={styles.link} accessibilityRole="link" onPress={() => void Linking.openURL(part)}>
            {part}
          </Text>
        ) : (
          <Text key={index}>{part}</Text>
        ),
      )}
    </Text>
  )
}

export function ExpandableText({
  text,
  style,
  styles,
  numberOfLines = 3,
  threshold = 140,
}: {
  text: string
  style: StyleProp<TextStyle>
  styles: Styles
  numberOfLines?: number
  threshold?: number
}) {
  const [expanded, setExpanded] = useState(false)
  const canExpand = text.length > threshold
  return (
    <TouchableOpacity
      activeOpacity={canExpand ? 0.7 : 1}
      onPress={() => canExpand && setExpanded((value) => !value)}
      accessibilityRole={canExpand ? "button" : undefined}
      accessibilityState={canExpand ? { expanded } : undefined}
    >
      <LinkText text={text} style={style} numberOfLines={expanded ? undefined : numberOfLines} styles={styles} />
      {canExpand ? <Text style={styles.moreLink}>{expanded ? "less" : "more"}</Text> : null}
    </TouchableOpacity>
  )
}

function OptionButton({
  option,
  selected,
  onPress,
  accessibilityLabel,
  theme,
  styles,
}: {
  option: QuestionOption
  selected?: boolean
  onPress: () => void
  accessibilityLabel: string
  theme: Theme
  styles: Styles
}) {
  const opacity = selected === false ? 0.55 : 1
  return (
    <View style={styles.optionRow}>
      <View style={styles.optionButtonWrap}>
        <PressableScale
          onPress={onPress}
          accessibilityLabel={accessibilityLabel}
          accessibilityState={{ selected: selected !== false }}
        >
          <View style={[styles.actionInner, { backgroundColor: actionFill(theme, theme.option), opacity }]}>
            <Text style={[styles.actionText, { color: actionLabel(theme, actionFill(theme, theme.option)) }]}>{option.label}</Text>
          </View>
        </PressableScale>
      </View>
      {option.description ? (
        <Text style={[styles.optionDescription, { color: theme.questionText }]}>{option.description}</Text>
      ) : null}
    </View>
  )
}

function toggleValue(list: string | string[] | undefined, value: string): string[] {
  const current = Array.isArray(list) ? list : []
  return current.includes(value) ? current.filter((entry) => entry !== value) : [...current, value]
}

function isAnswered(value: string | string[] | undefined): boolean {
  return Array.isArray(value) ? value.length > 0 : (value ?? "").trim().length > 0
}

function answerText(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value.join(", ") : value ?? ""
}

/**
 * A question that allows several answers: options toggle on and off and are sent
 * together only when the user submits, so the question never resolves on the
 * first tap.
 */
export function MultiSelectQuestion({
  question,
  requestID,
  resolve,
  styles,
  theme,
  onFieldFocus,
}: {
  question: Question
  requestID: string
  resolve: Resolve
  styles: Styles
  theme: Theme
  onFieldFocus?: (y: number, h: number) => void
}) {
  const [selected, setSelected] = useState<string[]>([])
  const toggle = (value: string) => setSelected((prev) => toggleValue(prev, value))
  const complete = selected.length > 0

  return (
    <View>
      {question.options.length > 0 ? (
        <View style={styles.optionList}>
          {question.options.map((option) => {
            const value = optionValue(option)
            return (
              <OptionButton
                key={option.label}
                option={option}
                selected={selected.includes(value)}
                onPress={() => { haptics.selection(); toggle(value) }}
                accessibilityLabel={`${question.title}: ${option.label}`}
                theme={theme}
                styles={styles}
              />
            )
          })}
        </View>
      ) : null}
      {question.allowFreeform ? (
        <InlineInput
          placeholder="Add an answer"
          onSubmit={(value) => setSelected((prev) => toggleValue(prev, value))}
          styles={styles}
          theme={theme}
          onFieldFocus={onFieldFocus}
          accent
          textColor={theme.questionText}
        />
      ) : null}
      {!complete ? <Text style={styles.fieldDescription}>Choose at least one answer to continue.</Text> : null}
      <View style={styles.actions}>
        <PressableScale
          disabled={!complete}
          onPress={() => complete && resolve(requestID, selected.join(", "), { [question.key]: selected })}
          accessibilityLabel="Submit answers"
        >
          <View style={[styles.actionInner, { backgroundColor: actionFill(theme, theme.allow), opacity: complete ? 1 : 0.5 }]}>
            <Text style={[styles.actionText, { color: actionLabel(theme, actionFill(theme, theme.allow)) }]}>Submit</Text>
          </View>
        </PressableScale>
      </View>
    </View>
  )
}

export function MultiQuestionForm({
  request,
  resolve,
  styles,
  theme,
  onFieldFocus,
}: {
  request: PendingRequest
  resolve: Resolve
  styles: Styles
  theme: Theme
  onFieldFocus?: (y: number, h: number) => void
}) {
  const questions = request.questions ?? []
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({})
  const setAnswer = (key: string, value: string | string[]) => setAnswers((prev) => ({ ...prev, [key]: value }))
  const toggleAnswer = (key: string, value: string) =>
    setAnswers((prev) => ({ ...prev, [key]: toggleValue(prev[key], value) }))
  const complete = questions.length > 0 && questions.every((question) => isAnswered(answers[question.key]))

  return (
    <View>
      {questions.map((question) => {
        const selected = answers[question.key]
        return (
          <View key={question.key} style={styles.questionBlock}>
            <Text style={styles.fieldLabel}>{question.title}</Text>
            {question.summary ? <Text style={styles.fieldDescription}>{question.summary}</Text> : null}
            {question.options.length > 0 ? (
              <View style={styles.optionList}>
                {question.options.map((option) => {
                  const value = optionValue(option)
                  return (
                    <OptionButton
                      key={option.label}
                      option={option}
                      selected={question.multiple ? Array.isArray(selected) && selected.includes(value) : selected === value}
                      onPress={() => (question.multiple ? toggleAnswer(question.key, value) : setAnswer(question.key, value))}
                      accessibilityLabel={`${question.title}: ${option.label}`}
                      theme={theme}
                      styles={styles}
                    />
                  )
                })}
              </View>
            ) : null}
            {question.allowFreeform ? (
              <InlineInput
                placeholder="Type an answer"
                onSubmit={(value) =>
                  question.multiple
                    ? setAnswer(question.key, [...(Array.isArray(selected) ? selected : []), value])
                    : setAnswer(question.key, value)
                }
                styles={styles}
                theme={theme}
                onFieldFocus={onFieldFocus}
                accent
                textColor={theme.questionText}
              />
            ) : null}
          </View>
        )
      })}
      {!complete ? <Text style={styles.fieldDescription}>Answer every question to continue.</Text> : null}
      <View style={styles.actions}>
        <PressableScale
          disabled={!complete}
          onPress={() => complete && resolve(request.requestID, answerText(answers[questions[0].key]), answers)}
          accessibilityLabel="Submit answers"
        >
          <View style={[styles.actionInner, { backgroundColor: actionFill(theme, theme.allow), opacity: complete ? 1 : 0.5 }]}>
            <Text style={[styles.actionText, { color: actionLabel(theme, actionFill(theme, theme.allow)) }]}>Submit</Text>
          </View>
        </PressableScale>
      </View>
    </View>
  )
}

export function PendingActions({
  request,
  resolve,
  styles,
  theme,
  onFieldFocus,
}: {
  request: PendingRequest
  resolve: Resolve
  styles: Styles
  theme: Theme
  onFieldFocus?: (y: number, h: number) => void
}) {
  if (request.kind === "permission") {
    return (
      <View style={styles.actions}>
        <PressableScale onPress={() => { haptics.impact(); resolve(request.requestID, "allow") }} accessibilityLabel="Allow">
          <View style={[styles.actionInner, { backgroundColor: actionFill(theme, theme.allow) }]}>
            <Text style={[styles.actionText, { color: actionLabel(theme, actionFill(theme, theme.allow)) }]}>Allow</Text>
          </View>
        </PressableScale>
        <PressableScale onPress={() => { haptics.impact(); resolve(request.requestID, "deny") }} accessibilityLabel="Deny">
          <View style={[styles.actionInner, { backgroundColor: actionFill(theme, theme.deny) }]}>
            <Text style={[styles.actionText, { color: actionLabel(theme, actionFill(theme, theme.deny)) }]}>Deny</Text>
          </View>
        </PressableScale>
      </View>
    )
  }

  if ((request.questions?.length ?? 0) > 1) {
    return <MultiQuestionForm request={request} resolve={resolve} styles={styles} theme={theme} onFieldFocus={onFieldFocus} />
  }

  const question =
    request.questions?.[0] ??
    (request.multiple
      ? { key: "q0", title: request.title, options: request.options ?? [], allowFreeform: request.allowFreeform ?? false, multiple: true }
      : undefined)
  if (request.multiple && question) {
    return (
      <MultiSelectQuestion
        question={question}
        requestID={request.requestID}
        resolve={resolve}
        styles={styles}
        theme={theme}
        onFieldFocus={onFieldFocus}
      />
    )
  }

  const options = request.options ?? []
  return (
    <>
      {options.length > 0 ? (
        <View style={styles.optionList}>
          {options.map((option) => (
            <OptionButton
              key={option.label}
              option={option}
              onPress={() => { haptics.impact(); resolve(request.requestID, optionValue(option)) }}
              accessibilityLabel={option.label}
              theme={theme}
              styles={styles}
            />
          ))}
        </View>
      ) : null}
      {request.allowFreeform ? (
        <InlineInput
          placeholder="Type an answer"
          onSubmit={(value) => resolve(request.requestID, value)}
          styles={styles}
          theme={theme}
          onFieldFocus={onFieldFocus}
          accent
          textColor={theme.questionText}
        />
      ) : null}
    </>
  )
}

export function HeroCard({
  agg,
  theme,
  styles,
  onStart,
  onReviewWaiting,
  starting = false,
}: {
  agg: Aggregate
  theme: Theme
  styles: Styles
  onStart?: () => void
  onReviewWaiting?: () => void
  starting?: boolean
}) {
  const needsYou = agg.waitingApproval + agg.waitingAnswer
  const hasAttention = needsYou > 0
  const idle = agg.total === 0
  const border = agg.waitingApproval > 0 ? theme.permissionBorder : agg.waitingAnswer > 0 ? theme.questionBorder : theme.cardBorder
  const glow = agg.waitingApproval > 0 ? theme.permissionGlow : agg.waitingAnswer > 0 ? theme.questionGlow : theme.glow
  const nerv = theme.skin === "evangelion"
  const isStarWars = theme.skin === "starwars"
  const isSanrio = theme.skin === "sanrio"
  const isTunes = theme.skin === "tunes"
  const isClassicOS = theme.skin === "classic-os"
  const isWizard = theme.skin === "wizard"
  const isTerminal = theme.skin === "terminal"
  const unit = theme.variant === "unit00" ? "00" : theme.variant === "unit02" ? "02" : "01"
  // MAGI cores: the three supercomputer brains mapped to the attention states.
  const cores = [
    { label: "MELCHIOR", color: PHASE_COLORS.running, count: agg.running, active: agg.running > 0 },
    { label: "BALTHASAR", color: PHASE_COLORS["waiting-permission"], count: agg.waitingApproval, active: agg.waitingApproval > 0 },
    { label: "CASPER", color: PHASE_COLORS["waiting-answer"], count: agg.waitingAnswer, active: agg.waitingAnswer > 0 },
  ]
  return (
    <GradientSurface
      colors={border}
      glow={glow}
      pulse={hasAttention}
      shimmer={hasAttention && !isTerminal}
      shimmerLoop={hasAttention && !isTerminal}
      animatedBorder={hasAttention && !isTerminal}
      radius={isTerminal ? 0 : isSanrio ? 30 : isTunes ? 0 : isClassicOS ? 10 : 22}
      nerv={nerv}
      rail={isStarWars}
      innerStyle={{ backgroundColor: theme.surface }}
    >
      {nerv ? (
        <HazardBar
          color={hasAttention ? (agg.waitingApproval > 0 ? "#f5a524" : theme.accent) : theme.accent}
          contrast={theme.dark ? "rgba(0,0,0,0.85)" : "#ffffff"}
        />
      ) : null}
      {nerv ? (
        <Scanlines color={theme.dark ? "rgba(255,255,255,0.05)" : "rgba(10,25,50,0.05)"} count={26} />
      ) : null}
      {isSanrio ? (
        <LinearGradient
          pointerEvents="none"
          colors={[`${theme.accent}22`, `${theme.accent}00`]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={styles.kittyHeroGlow}
        />
      ) : null}
      <View pointerEvents="none" style={styles.heroWatermark}>
        <ThemeMark theme={theme} size={168} />
      </View>
      <View style={styles.heroInner}>
        {isStarWars ? (
          <>
            <View style={styles.swHeader}>
              <Text style={styles.swFaction}>{theme.dark ? "SITH ORDER" : "JEDI ORDER"}</Text>
              <Text style={styles.swStatus}>{hasAttention ? "◆ ALERT" : idle ? "◇ IDLE" : "◆ READY"}</Text>
            </View>
            <View style={styles.swSaberGlow}>
              <LinearGradient
                colors={[theme.accent, "#ffffff", theme.accent]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.swSaber}
              />
            </View>
          </>
        ) : null}
        {nerv ? (
          <>
            <View style={styles.magiHeader}>
              <Text style={styles.magiTitle}>MAGI SYSTEM</Text>
              <Text style={styles.nervTag}>EVA-{unit}</Text>
              <Text style={styles.magiStatus}>{hasAttention ? "ATTENTION" : idle ? "STANDBY" : "NOMINAL"}</Text>
            </View>
            <View style={styles.magiCores}>
              {cores.map((core) => (
                <View key={core.label} style={styles.magiCore}>
                  <Hexagon size={30} color={core.color} style={{ opacity: core.active ? 1 : 0.28 }}>
                    <Text style={styles.magiHexCount}>{core.count}</Text>
                  </Hexagon>
                  <Text style={styles.magiCoreLabel}>{core.label}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}
        {isSanrio ? (
          <>
            <View style={styles.kittyHeader}>
              <View style={styles.kittyBrand}>
                <Ionicons name={theme.dark ? "paw" : "heart"} size={16} color={theme.accent} testID="kitty-brand-icon" />
                <Text style={styles.kittyTitle}>{theme.dark ? "CHOCOCAT" : "HELLO KITTY"}</Text>
              </View>
              <Text style={styles.kittyStatus}>{hasAttention ? "NEEDS YOU" : idle ? "QUIET" : "ALL GOOD"}</Text>
            </View>
            <LinearGradient
              colors={[`${theme.accent}00`, theme.accent, `${theme.accent}00`]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.kittyDivider}
            />
          </>
        ) : null}
        {isTunes ? (
          <>
            <View style={styles.tunesHeader}>
              <Text style={styles.tunesTitle}>{`▶ ${theme.dark ? "CLASSIC" : "BENTO"}`}</Text>
              <Text style={styles.tunesStatus}>{hasAttention ? "NEEDS YOU" : idle ? "STOPPED" : "PLAYING"}</Text>
            </View>
            <View style={styles.tunesLevelBar}>
              <View style={styles.tunesLevelFill} />
            </View>
          </>
        ) : null}
        {isClassicOS ? (
          <>
            <LinearGradient
              colors={theme.accentGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.osTitleRow, { borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 }]}
            >
              <Text style={styles.osTitleText}>CLASSIC OS</Text>
              <Text style={styles.osStatus}>{hasAttention ? "NEEDS YOU" : idle ? "IDLE" : "ACTIVE"}</Text>
            </LinearGradient>
            <View style={styles.osStartChip}>
              <Text style={styles.osStartText}>start</Text>
            </View>
          </>
        ) : null}
        {isWizard ? (
          <>
            <View style={styles.swHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <ThemeMark theme={theme} size={18} />
                <Text style={styles.swFaction}>{(theme.variant ?? "gryffindor").toUpperCase()}</Text>
              </View>
              <Text style={styles.swStatus}>{hasAttention ? "ALERT" : idle ? "IDLE" : "READY"}</Text>
            </View>
          </>
        ) : null}
        {isTerminal ? (
          <>
            <View style={styles.termTitleBar}>
              <Text style={styles.termTitle}>+-- agent-controller --+</Text>
              <Text style={styles.termStatus}>{hasAttention ? "[ needs you ]" : idle ? "[ idle ]" : "[ ready ]"}</Text>
            </View>
            <Text style={styles.termPrompt}>$ status --needs-you</Text>
          </>
        ) : null}
        {hasAttention ? (
          <>
            <Text style={styles.heroCount}>{needsYou}</Text>
            <Text style={styles.heroLabel}>{needsYou === 1 ? "agent needs you" : "agents need you"}</Text>
          </>
        ) : (
          <>
            <Text style={styles.heroStatus}>{idle ? "No active agents" : "All clear"}</Text>
            <Text style={styles.heroLabel}>{idle ? "Nothing is running" : "Nothing needs you"}</Text>
          </>
        )}
        {isStarWars ? (
          <View style={styles.swReadout}>
            <Text style={styles.swReadoutText}>WRK {agg.running}</Text>
            <Text style={styles.swReadoutText}>PRM {agg.waitingApproval}</Text>
            <Text style={styles.swReadoutText}>QST {agg.waitingAnswer}</Text>
            <Text style={styles.swReadoutText}>INA {agg.stopped}</Text>
          </View>
        ) : null}
        {nerv ? (
          <>
            <View style={{ width: "100%", marginTop: 2 }}>
              <TelemetryBars color={theme.accent} height={14} count={26} />
            </View>
            <View style={styles.magiCores}>
              {[
                { label: "RUN", count: agg.running, active: agg.running > 0 },
                { label: "PRM", count: agg.waitingApproval, active: agg.waitingApproval > 0 },
                { label: "QST", count: agg.waitingAnswer, active: agg.waitingAnswer > 0 },
                { label: "INA", count: agg.stopped, active: false },
                { label: "TOT", count: agg.total, active: false },
              ].map((item) => (
                <View key={item.label} style={styles.magiCore}>
                  <Hexagon size={34} color={item.active ? theme.accent : theme.border}>
                    <Text style={[styles.magiHexCount, { color: item.active ? "#ffffff" : theme.textMuted }]}>{item.count}</Text>
                  </Hexagon>
                  <Text style={styles.magiCoreLabel}>{item.label}</Text>
                </View>
              ))}
            </View>
          </>
        ) : isSanrio ? (
          <View style={styles.kittyChips}>
            <View style={styles.kittyChip}>
              <Ionicons name="paw" size={13} color={theme.accent} />
              <Text style={styles.kittyChipValue}>{agg.running}</Text>
              <Text style={styles.kittyChipLabel}>working</Text>
            </View>
            <View style={styles.kittyChip}>
              <Ionicons name="moon" size={13} color={theme.accent} />
              <Text style={styles.kittyChipValue}>{agg.stopped}</Text>
              <Text style={styles.kittyChipLabel}>inactive</Text>
            </View>
            {agg.waitingApproval > 0 ? (
              <View style={styles.kittyChip}>
                <Ionicons name="notifications" size={13} color={theme.accent} />
                <Text style={styles.kittyChipValue}>{agg.waitingApproval}</Text>
                <Text style={styles.kittyChipLabel}>permission</Text>
              </View>
            ) : null}
            {agg.waitingAnswer > 0 ? (
              <View style={styles.kittyChip}>
                <Ionicons name="chatbubble-ellipses" size={13} color={theme.accent} />
                <Text style={styles.kittyChipValue}>{agg.waitingAnswer}</Text>
                <Text style={styles.kittyChipLabel}>question</Text>
              </View>
            ) : null}
          </View>
        ) : isStarWars || isTunes ? null : (
          <>
            <View style={styles.heroBreakdown}>
              <View style={styles.heroStat}>
                <GlowDot color={phaseColor(theme, "running")} size={7} pulse={agg.running > 0} glyph={isTerminal} />
                <Text style={styles.heroStatText}>{agg.running} working</Text>
              </View>
              <View style={styles.heroStat}>
                <GlowDot color={phaseColor(theme, "completed")} size={7} glyph={isTerminal} />
                <Text style={styles.heroStatText}>{agg.stopped} inactive</Text>
              </View>
            </View>
            {hasAttention ? (
              <View style={[styles.heroBreakdown, styles.heroBreakdownSecond]}>
                <View style={styles.heroStat}>
                  <GlowDot color={phaseColor(theme, "waiting-permission")} size={7} pulse={agg.waitingApproval > 0} glyph={isTerminal} />
                  <Text style={styles.heroStatText}>{agg.waitingApproval} permission</Text>
                </View>
                <View style={styles.heroStat}>
                  <GlowDot color={phaseColor(theme, "waiting-answer")} size={7} pulse={agg.waitingAnswer > 0} glyph={isTerminal} />
                  <Text style={styles.heroStatText}>{agg.waitingAnswer} question</Text>
                </View>
              </View>
            ) : null}
          </>
        )}
        {isTunes ? (
          <View style={styles.tunesReadout}>
            <Text style={styles.tunesReadoutText}>WRK {agg.running}</Text>
            <Text style={styles.tunesReadoutText}>PRM {agg.waitingApproval}</Text>
            <Text style={styles.tunesReadoutText}>QST {agg.waitingAnswer}</Text>
            <Text style={styles.tunesReadoutText}>INA {agg.stopped}</Text>
          </View>
        ) : null}
        {(hasAttention && onReviewWaiting) || onStart ? (
          <View style={styles.heroActions}>
            {hasAttention && onReviewWaiting ? (
              <GradientButton
                label={`Review ${needsYou} waiting`}
                onPress={onReviewWaiting}
                styles={styles}
                colors={isTerminal ? theme.accentGradient : agg.waitingApproval > 0 ? theme.permissionBorder : theme.questionBorder}
              />
            ) : null}
            {onStart ? (
              <PressableScale
                onPress={onStart}
                disabled={starting}
                accessibilityLabel={starting ? "Starting a session" : "Start a new session"}
                accessibilityState={{ busy: starting, disabled: starting }}
              >
                <View style={styles.heroSecondary}>
                  <Text style={styles.heroSecondaryText}>{starting ? "Starting…" : "New session"}</Text>
                </View>
              </PressableScale>
            ) : null}
          </View>
        ) : null}
      </View>
      {nerv ? (
        <HazardBar
          color={hasAttention ? (agg.waitingApproval > 0 ? "#f5a524" : theme.accent) : theme.accent}
          contrast={theme.dark ? "rgba(0,0,0,0.85)" : "#ffffff"}
          height={3}
        />
      ) : null}
    </GradientSurface>
  )
}

export function CompactHero({
  agg,
  server,
  connected,
  theme,
  styles,
}: {
  agg: Aggregate
  server?: string
  connected?: boolean
  theme: Theme
  styles: Styles
}) {
  const stats = [
    { color: phaseColor(theme, "running"), count: agg.running, pulse: agg.running > 0 },
    { color: phaseColor(theme, "waiting-permission"), count: agg.waitingApproval, pulse: agg.waitingApproval > 0 },
    { color: phaseColor(theme, "waiting-answer"), count: agg.waitingAnswer, pulse: agg.waitingAnswer > 0 },
    { color: phaseColor(theme, "completed"), count: agg.stopped, pulse: false },
  ]
  return (
    <View style={styles.compactRow}>
      <View style={styles.compactBrand}>
        <ThemeMark theme={theme} size={26} />
        {server ? (
          <View style={styles.compactServerPill}>
            <GlowDot color={connected ? theme.allow : theme.deny} size={6} pulse={!connected} glyph={theme.skin === "terminal"} />
            <Text style={styles.compactServerText} numberOfLines={1}>
              {server}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.compactDots}>
        {stats.map((stat, index) => (
          <View key={index} style={styles.compactItem}>
            <GlowDot color={stat.color} size={8} pulse={stat.pulse} glyph={theme.skin === "terminal"} />
            <Text style={styles.compactCount}>{stat.count}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}

export function ConfirmModal({
  visible,
  title,
  message,
  confirmLabel = "Confirm",
  onConfirm,
  onCancel,
  theme,
  styles,
}: {
  visible: boolean
  title: string
  message?: string
  confirmLabel?: string
  onConfirm: () => void
  onCancel: () => void
  theme: Theme
  styles: Styles
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.confirmBackdrop}>
        <View style={[styles.confirmCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={styles.confirmTitle}>{title}</Text>
          {message ? <Text style={styles.confirmMessage}>{message}</Text> : null}
          <View style={styles.confirmActions}>
            <PressableScale onPress={onCancel} accessibilityLabel="Cancel">
              <View style={[styles.actionInner, { backgroundColor: theme.badgeBg }]}>
                <Text style={[styles.actionText, { color: theme.text }]}>Cancel</Text>
              </View>
            </PressableScale>
            <PressableScale onPress={onConfirm} accessibilityLabel={confirmLabel}>
              <View style={[styles.actionInner, { backgroundColor: actionFill(theme, theme.deny) }]}>
                <Text style={[styles.actionText, { color: actionLabel(theme, actionFill(theme, theme.deny)) }]}>{confirmLabel}</Text>
              </View>
            </PressableScale>
          </View>
        </View>
      </View>
    </Modal>
  )
}

type SwitcherModel = { providerID: string; id: string; name?: string; variant?: string; variants?: string[] }

function parseModelValue(value?: string): { base?: string; providerID?: string; id?: string; variant?: string } {
  if (!value) return {}
  const hash = value.indexOf("#")
  const base = hash >= 0 ? value.slice(0, hash) : value
  const variant = hash >= 0 ? value.slice(hash + 1) : undefined
  const slash = base.indexOf("/")
  if (slash <= 0) return { base, id: base, variant }
  return { base, providerID: base.slice(0, slash), id: base.slice(slash + 1), variant }
}

function effortLabel(variant: string): string {
  return variant.length > 0 ? `${variant[0].toUpperCase()}${variant.slice(1)}` : variant
}

export function SwitcherModal({
  visible,
  agents,
  models,
  currentAgent,
  currentModel,
  onSelectAgent,
  onSelectModel,
  onClose,
  theme,
  styles,
  loading = false,
}: {
  visible: boolean
  agents: string[]
  models: SwitcherModel[]
  currentAgent?: string
  currentModel?: string
  onSelectAgent: (agent: string) => void
  onSelectModel: (model: { providerID: string; id: string; variant?: string }) => void
  onClose: () => void
  theme: Theme
  styles: Styles
  loading?: boolean
}) {
  const [effortModel, setEffortModel] = useState<SwitcherModel | null>(null)
  const current = parseModelValue(currentModel)

  useEffect(() => {
    if (!visible) setEffortModel(null)
  }, [visible])

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.confirmBackdrop}>
        <View style={[styles.confirmCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={styles.confirmTitle}>Mode &amp; model</Text>
          {loading ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 24 }}>
              <ActivityIndicator color={theme.textMuted} />
              <Text style={styles.empty}>Loading modes and models…</Text>
            </View>
          ) : (
          <ScrollView style={styles.switcherScroll}>
            <Text style={styles.section}>Mode</Text>
            {agents.length === 0 ? (
              <Text style={styles.empty}>No modes reported</Text>
            ) : (
              agents.map((agent) => (
                <TouchableOpacity
                  key={agent}
                  style={styles.switcherItem}
                  onPress={() => onSelectAgent(agent)}
                  accessibilityRole="button"
                  accessibilityLabel={agent}
                  accessibilityState={{ selected: agent === currentAgent }}
                >
                  <Text style={[styles.switcherItemText, agent === currentAgent ? { color: theme.accent } : null]}>{agent}</Text>
                  {agent === currentAgent ? <Text style={styles.switcherCheck}>✓</Text> : null}
                </TouchableOpacity>
              ))
            )}
            {effortModel ? (
              <>
                <TouchableOpacity
                  style={styles.switcherItem}
                  onPress={() => setEffortModel(null)}
                  accessibilityRole="button"
                  accessibilityLabel="Back to models"
                >
                  <Text style={styles.switcherItemText}>‹ Models</Text>
                </TouchableOpacity>
                <Text style={styles.section}>Effort · {effortModel.providerID}/{effortModel.id}</Text>
                {(effortModel.variants ?? []).map((variant) => {
                  const selected =
                    current.providerID === effortModel.providerID &&
                    current.id === effortModel.id &&
                    current.variant === variant
                  const modelLabel = `${effortModel.providerID}/${effortModel.id}`
                  return (
                    <TouchableOpacity
                      key={variant}
                      style={styles.switcherItem}
                      onPress={() => {
                        setEffortModel(null)
                        onSelectModel({ providerID: effortModel.providerID, id: effortModel.id, variant })
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${modelLabel} ${effortLabel(variant)}`}
                      accessibilityState={{ selected }}
                    >
                      <Text style={[styles.switcherItemText, selected ? { color: theme.accent } : null]}>{effortLabel(variant)}</Text>
                      {selected ? <Text style={styles.switcherCheck}>✓</Text> : null}
                    </TouchableOpacity>
                  )
                })}
              </>
            ) : (
              <>
                <Text style={styles.section}>Model</Text>
                {models.length === 0 ? (
                  <Text style={styles.empty}>No models reported</Text>
                ) : (
                  models.map((model) => {
                    const label = `${model.providerID}/${model.id}`
                    const selected = current.base === label
                    const variants = Array.isArray(model.variants) ? model.variants : []
                    return (
                      <TouchableOpacity
                        key={label}
                        style={styles.switcherItem}
                        onPress={() => {
                          if (variants.length > 0) {
                            setEffortModel({ ...model, variants })
                            return
                          }
                          onSelectModel({ providerID: model.providerID, id: model.id })
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={label}
                        accessibilityState={{ selected }}
                      >
                        <Text style={[styles.switcherItemText, selected ? { color: theme.accent } : null]}>{label}</Text>
                        {selected ? <Text style={styles.switcherCheck}>✓</Text> : null}
                      </TouchableOpacity>
                    )
                  })
                )}
              </>
            )}
          </ScrollView>
          )}
          <View style={styles.confirmActions}>
            <PressableScale onPress={onClose} accessibilityLabel="Done">
              <View style={[styles.actionInner, { backgroundColor: theme.badgeBg }]}>
                <Text style={[styles.actionText, { color: theme.text }]}>Done</Text>
              </View>
            </PressableScale>
          </View>
        </View>
      </View>
    </Modal>
  )
}

export function PluginUpdateWarning({
  requiredVersion,
  installedVersion,
  updateState,
  onAskAgent,
  onDismiss,
  theme,
  styles,
}: {
  requiredVersion: string
  installedVersion?: string | null
  updateState: { status: "idle" | "sending" | "sent" | "error"; error?: string }
  onAskAgent: () => void
  onDismiss: () => void
  theme: Theme
  styles: Styles
}) {
  const busy = updateState.status === "sending" || updateState.status === "sent"
  const askLabel =
    updateState.status === "sending"
      ? "Asking…"
      : updateState.status === "sent"
        ? "Asked agent"
        : "Ask agent to update"
  return (
    <View style={styles.pluginWarningCard} accessibilityRole="alert">
      <Text style={styles.pluginWarningTitle}>OpenCode plugin needs update</Text>
      <Text style={styles.pluginWarningText}>
        {`Required plugin version: ${requiredVersion}. `}
        {installedVersion ? `Detected: ${installedVersion}. ` : "Detected version: unknown. "}
        Version mismatch may cause errors.
      </Text>
      {updateState.status === "sent" ? (
        <Text style={styles.pluginWarningStatus}>Asked the agent to update the plugin.</Text>
      ) : null}
      {updateState.status === "error" && updateState.error ? (
        <Text style={styles.pluginWarningError}>{updateState.error}</Text>
      ) : null}
      <View style={styles.pluginWarningActions}>
        <PressableScale disabled={busy} onPress={onAskAgent} accessibilityLabel="Ask agent to update plugin">
          <View style={[styles.actionInner, { backgroundColor: actionFill(theme, theme.option), opacity: busy ? 0.6 : 1 }]}>
            <Text style={[styles.actionText, { color: actionLabel(theme, actionFill(theme, theme.option)) }]}>{askLabel}</Text>
          </View>
        </PressableScale>
        <PressableScale onPress={onDismiss} accessibilityLabel="I'll update myself">
          <View style={styles.pluginWarningButton}>
            <Text style={styles.pluginWarningButtonText}>I'll update myself</Text>
          </View>
        </PressableScale>
      </View>
    </View>
  )
}

export function RenameServerModal({
  visible,
  name,
  host,
  onSave,
  onClose,
  theme,
  styles,
}: {
  visible: boolean
  name: string
  host: string
  onSave: (name: string) => void
  onClose: () => void
  theme: Theme
  styles: Styles
}) {
  const [value, setValue] = useState(name)
  const [localError, setLocalError] = useState<string | null>(null)
  useEffect(() => {
    if (!visible) return
    setValue(name)
    setLocalError(null)
  }, [name, visible])
  const submit = () => {
    const trimmed = value.trim()
    if (!trimmed) {
      setLocalError("Enter a server name.")
      return
    }
    setLocalError(null)
    onSave(trimmed)
  }
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.confirmBackdrop}>
        <View style={[styles.confirmCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={styles.confirmTitle}>Rename server</Text>
          <Text style={styles.confirmMessage}>{host}</Text>
          <Text style={styles.fieldLabel}>Name</Text>
          <TextInput
            style={styles.inputFull}
            value={value}
            onChangeText={setValue}
            placeholder="My server"
            placeholderTextColor={theme.textMuted}
            autoCapitalize="words"
            autoCorrect={false}
            accessibilityLabel="Server name"
            onSubmitEditing={submit}
          />
          {localError ? <Text style={styles.error}>{localError}</Text> : null}
          <View style={styles.confirmActions}>
            <PressableScale onPress={onClose} accessibilityLabel="Cancel rename server">
              <View style={[styles.actionInner, { backgroundColor: theme.badgeBg }]}>
                <Text style={[styles.actionText, { color: theme.text }]}>Cancel</Text>
              </View>
            </PressableScale>
            <PressableScale onPress={submit} accessibilityLabel="Save server name">
              <View style={[styles.actionInner, { backgroundColor: actionFill(theme, theme.option) }]}>
                <Text style={[styles.actionText, { color: actionLabel(theme, actionFill(theme, theme.option)) }]}>Save</Text>
              </View>
            </PressableScale>
          </View>
        </View>
      </View>
    </Modal>
  )
}

export function AddServerModal({
  visible,
  state,
  onAdd,
  onDiscover,
  onClose,
  theme,
  styles,
}: {
  visible: boolean
  state: { status: "idle" | "pairing" | "discovering" | "error"; message?: string }
  onAdd: (input: { host: string; port: number; name?: string; code: string }) => void
  onDiscover: () => Promise<{ host: string; port: number } | null>
  onClose: () => void
  theme: Theme
  styles: Styles
}) {
  const [host, setHost] = useState("")
  const [port, setPort] = useState(String(CONTRACT.bridge.defaultPort))
  const [name, setName] = useState("")
  const [code, setCode] = useState("")
  const [localError, setLocalError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current)
    },
    [],
  )
  const busy = state.status === "pairing" || state.status === "discovering"
  const codeCommand = "agent-controller-helper --pair-code"
  const copyCommand = async () => {
    try {
      await Clipboard.setStringAsync(codeCommand)
      setCopied(true)
      if (copyTimer.current) clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(false), 1500)
    } catch {
      // clipboard unavailable
    }
  }
  const submit = () => {
    const value = Number(port)
    if (!normalizeServerHost(host) || !Number.isInteger(value) || value <= 0 || value > 65535) {
      setLocalError("Enter a valid address.")
      return
    }
    if (!code.trim()) {
      setLocalError("Enter the pairing code shown on the server.")
      return
    }
    setLocalError(null)
    onAdd({ host: host.trim(), port: value, name: name.trim() || undefined, code: code.trim() })
  }
  const discover = async () => {
    setLocalError(null)
    const found = await onDiscover()
    if (found) {
      setHost(found.host)
      setPort(String(found.port))
    }
  }
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.confirmBackdrop}>
        <View style={[styles.confirmCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={styles.confirmTitle}>Add a server</Text>
          <Text style={styles.confirmMessage}>
            Add another OpenCode computer by address. Existing servers stay connected.
          </Text>
          <Text style={styles.fieldLabel}>Name (optional)</Text>
          <TextInput
            style={styles.inputFull}
            value={name}
            onChangeText={setName}
            placeholder="My server"
            placeholderTextColor={theme.textMuted}
            accessibilityLabel="Server name"
          />
          <Text style={styles.fieldLabel}>Address</Text>
          <TextInput
            style={styles.inputFull}
            value={host}
            onChangeText={setHost}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            placeholder="192.168.1.10"
            placeholderTextColor={theme.textMuted}
            accessibilityLabel="Server address"
          />
          <Text style={styles.fieldLabel}>Pairing code</Text>
          <TextInput
            style={styles.inputFull}
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            placeholder="6-digit code"
            placeholderTextColor={theme.textMuted}
            accessibilityLabel="Pairing code"
          />
          <Text style={styles.fieldDescription}>
            Headless server (for example a Raspberry Pi): run the command below on the server (for example over SSH) to read the code, approve the request with agent-controller-helper --pair-approve or the loopback approval page, then enter the code here.
          </Text>
          <PressableScale
            onPress={() => void copyCommand()}
            accessibilityLabel="Copy helper pairing command"
          >
            <View style={[styles.rowButton, { marginBottom: 4 }]}>
              <Text style={[styles.rowButtonText, { fontSize: 12, flexShrink: 1 }]}>{codeCommand}</Text>
              <Text style={styles.hint}>{copied ? "Copied" : "Copy"}</Text>
            </View>
          </PressableScale>
          {localError || state.status === "error" ? (
            <Text style={styles.error}>{localError ?? state.message}</Text>
          ) : null}
          {state.status === "pairing" || state.status === "discovering" ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <ActivityIndicator color={theme.textMuted} />
              <Text style={styles.hint}>{state.message ?? "Waiting…"}</Text>
            </View>
          ) : null}
          <PressableScale disabled={busy} onPress={() => void discover()} accessibilityLabel="Find nearby helper">
            <View style={styles.rowButton}>
              <Text style={styles.rowButtonText}>Find nearby helper</Text>
              <Text style={styles.chevron}>›</Text>
            </View>
          </PressableScale>
          <View style={styles.confirmActions}>
            <PressableScale onPress={onClose} accessibilityLabel="Cancel add server">
              <View style={[styles.actionInner, { backgroundColor: theme.badgeBg }]}>
                <Text style={[styles.actionText, { color: theme.text }]}>Cancel</Text>
              </View>
            </PressableScale>
            <PressableScale disabled={busy} onPress={submit} accessibilityLabel="Add server">
              <View style={[styles.actionInner, { backgroundColor: actionFill(theme, theme.option), opacity: busy ? 0.6 : 1 }]}>
                <Text style={[styles.actionText, { color: actionLabel(theme, actionFill(theme, theme.option)) }]}>
                  {state.status === "pairing" ? "Waiting…" : "Add server"}
                </Text>
              </View>
            </PressableScale>
          </View>
        </View>
      </View>
    </Modal>
  )
}

export function ManualConnectModal({
  visible,
  error,
  onConnect,
  onClose,
  theme,
  styles,
}: {
  visible: boolean
  error?: string | null
  onConnect: (address: string, port: string) => void
  onClose: () => void
  theme: Theme
  styles: Styles
}) {
  const [address, setAddress] = useState("")
  const [localError, setLocalError] = useState<string | null>(null)
  const defaultPort = String(CONTRACT.bridge.defaultPort)
  const validate = (): string | null => {
    if (!normalizeServerHost(address)) return "Enter the computer's address."
    return null
  }
  const submit = () => {
    const problem = validate()
    setLocalError(problem)
    if (!problem) onConnect(normalizeServerHost(address), defaultPort)
  }
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.confirmBackdrop}>
        <View style={[styles.confirmCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={styles.confirmTitle}>Connect by address</Text>
          <Text style={styles.confirmMessage}>
            Use this when the Mac is not discoverable over Bluetooth. Enter the address the helper shows.
          </Text>
          <Text style={styles.fieldLabel}>Address</Text>
          <TextInput
            style={styles.inputFull}
            value={address}
            onChangeText={setAddress}
            onBlur={() => setLocalError(validate())}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            placeholder="192.168.1.10"
            placeholderTextColor={theme.textMuted}
            accessibilityLabel="Address"
          />
          {error || localError ? <Text style={styles.error} accessibilityLiveRegion="polite">{error || localError}</Text> : null}
          <View style={styles.confirmActions}>
            <PressableScale onPress={onClose} accessibilityLabel="Cancel">
              <View style={[styles.actionInner, { backgroundColor: theme.badgeBg }]}>
                <Text style={[styles.actionText, { color: theme.text }]}>Cancel</Text>
              </View>
            </PressableScale>
            <PressableScale onPress={submit} accessibilityLabel="Connect">
              <View style={[styles.actionInner, { backgroundColor: actionFill(theme, theme.allow) }]}>
                <Text style={[styles.actionText, { color: actionLabel(theme, actionFill(theme, theme.allow)) }]}>Connect</Text>
              </View>
            </PressableScale>
          </View>
        </View>
      </View>
    </Modal>
  )
}

export function PairingCodeModal({
  visible,
  error,
  busy = false,
  onSubmit,
  onCancel,
  theme,
  styles,
}: {
  visible: boolean
  error?: string | null
  busy?: boolean
  onSubmit: (code: string) => void
  onCancel: () => void
  theme: Theme
  styles: Styles
}) {
  const [code, setCode] = useState("")
  const [localError, setLocalError] = useState<string | null>(null)
  const submit = () => {
    if (busy) return
    if (code.trim().length < 6) {
      setLocalError("Enter the six-digit code shown on the server.")
      return
    }
    setLocalError(null)
    onSubmit(code.trim())
  }
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.confirmBackdrop}>
        <View style={[styles.confirmCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={styles.confirmTitle}>Enter the pairing code</Text>
          <Text style={styles.confirmMessage}>
            Type the code shown on this server. On a Mac it is in the informer helper menu; on a headless server run agent-controller-helper --pair-code over SSH.
          </Text>
          <TextInput
            style={styles.inputFull}
            value={code}
            onChangeText={setCode}
            editable={!busy}
            keyboardType="number-pad"
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
            maxLength={6}
            placeholder="123456"
            placeholderTextColor={theme.textMuted}
            accessibilityLabel="Pairing code"
          />
          {busy ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <ActivityIndicator color={theme.textMuted} />
              <Text style={styles.hint}>Waiting for approval on the server…</Text>
            </View>
          ) : null}
          {!busy ? (
            <Text style={styles.fieldDescription}>
              Approve the request on the server. On a headless server run agent-controller-helper --pair-approve over SSH (or use the loopback approval page).
            </Text>
          ) : null}
          {error || localError ? <Text style={styles.error} accessibilityLiveRegion="polite">{error || localError}</Text> : null}
          <View style={styles.confirmActions}>
            <PressableScale onPress={onCancel} accessibilityLabel="Cancel">
              <View style={[styles.actionInner, { backgroundColor: theme.badgeBg }]}>
                <Text style={[styles.actionText, { color: theme.text }]}>Cancel</Text>
              </View>
            </PressableScale>
            <PressableScale disabled={busy} onPress={submit} accessibilityLabel="Pair">
              <View style={[styles.actionInner, { backgroundColor: actionFill(theme, theme.allow), opacity: busy ? 0.6 : 1 }]}>
                <Text style={[styles.actionText, { color: actionLabel(theme, actionFill(theme, theme.allow)) }]}>{busy ? "Waiting…" : "Pair"}</Text>
              </View>
            </PressableScale>
          </View>
        </View>
      </View>
    </Modal>
  )
}

function MessageModal({
  text,
  onClose,
  theme,
  styles,
}: {
  text: string
  onClose: () => void
  theme: Theme
  styles: Styles
}) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle")
  const reduceMotion = useReducedMotion()
  const pop = useRef(new Animated.Value(1)).current
  const confirmationOpacity = useRef(new Animated.Value(0)).current
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (resetTimer.current) clearTimeout(resetTimer.current)
    },
    [],
  )

  const copyMessage = async () => {
    try {
      const result = await Clipboard.setStringAsync(text)
      if (result === false) throw new Error("clipboard write failed")
      setCopyState("copied")
      if (!reduceMotion) {
        pop.setValue(0.88)
        confirmationOpacity.setValue(0)
        Animated.parallel([
          Animated.spring(pop, { toValue: 1, tension: 220, friction: 12, useNativeDriver: true }),
          Animated.timing(confirmationOpacity, { toValue: 1, duration: DURATION.fast, easing: EASE.out, useNativeDriver: true }),
        ]).start()
      } else {
        pop.setValue(1)
        confirmationOpacity.setValue(1)
      }
      if (resetTimer.current) clearTimeout(resetTimer.current)
      resetTimer.current = setTimeout(() => {
        setCopyState("idle")
        pop.setValue(1)
        confirmationOpacity.setValue(0)
      }, 1500)
    } catch {
      setCopyState("error")
    }
  }

  const copied = copyState === "copied"
  const copyFill = actionFill(theme, theme.option)
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.confirmBackdrop}>
        <View style={[styles.confirmCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={styles.confirmTitle}>Message</Text>
          <ScrollView style={styles.messageScroll}>
            <LinkText text={text} style={styles.messageFull} styles={styles} />
          </ScrollView>
          {copied ? (
            <Animated.Text
              accessibilityLiveRegion="polite"
              style={[styles.copyStatus, { opacity: reduceMotion ? 1 : confirmationOpacity }]}
            >
              Copied to clipboard
            </Animated.Text>
          ) : null}
          {copyState === "error" ? <Text style={styles.copyError}>Couldn't copy message.</Text> : null}
          <View style={styles.confirmActions}>
            <PressableScale
              onPress={() => void copyMessage()}
              accessibilityLabel={copied ? "Message copied" : "Copy message"}
            >
              <Animated.View
                style={[
                  styles.copyAction,
                  { backgroundColor: copyFill, transform: [{ scale: reduceMotion ? 1 : pop }] },
                ]}
              >
                <Text style={[styles.actionText, { color: actionLabel(theme, copyFill) }]}>{copied ? "Copied" : "Copy"}</Text>
              </Animated.View>
            </PressableScale>
            <PressableScale onPress={onClose} accessibilityLabel="Close">
              <View style={[styles.actionInner, { backgroundColor: theme.badgeBg }]}>
                <Text style={[styles.actionText, { color: theme.text }]}>Close</Text>
              </View>
            </PressableScale>
          </View>
        </View>
      </View>
    </Modal>
  )
}

function ActivityCard({ text, theme, styles }: { text: string; theme: Theme; styles: Styles }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <PressableScale onPress={() => setOpen(true)} accessibilityLabel="Read full message">
        <View style={styles.messageCard}>
          <LinkText text={text} style={styles.activityText} numberOfLines={3} styles={styles} />
        </View>
      </PressableScale>
      {open ? <MessageModal text={text} onClose={() => setOpen(false)} theme={theme} styles={styles} /> : null}
    </>
  )
}

function ActivityHistory({
  session,
  theme,
  styles,
  expand = false,
}: {
  session: Session
  theme: Theme
  styles: Styles
  expand?: boolean
}) {
  const [showEarlier, setShowEarlier] = useState(false)
  const history = session.activityHistory ?? (session.lastActivity ? [session.lastActivity] : [])
  if (history.length === 0) return null
  const latest = history[history.length - 1]
  const older = history.slice(0, -1)
  const visible = expand || showEarlier ? history : [latest]
  return (
    <View style={styles.activityBlock}>
      {!expand && older.length > 0 ? (
        <TouchableOpacity onPress={() => setShowEarlier((value) => !value)} activeOpacity={0.7}>
          <Text style={styles.moreLink}>{showEarlier ? "hide earlier" : `show earlier (${older.length})`}</Text>
        </TouchableOpacity>
      ) : null}
      {visible.map((text, index) => (
        <ActivityCard key={`${index}-${text.slice(0, 16)}`} text={text} theme={theme} styles={styles} />
      ))}
    </View>
  )
}

/** The tail of the running shell command, refreshed live while it runs. */
function ToolOutputBlock({ command, lines, styles }: { command?: string; lines?: string[]; styles: Styles }) {
  const output = lines ?? []
  if (!command && output.length === 0) return null
  return (
    <View style={styles.toolOutput} testID="tool-output" accessibilityLabel="Shell output">
      {command ? (
        <Text style={[styles.toolOutputLine, styles.toolOutputCommand]} numberOfLines={1} ellipsizeMode="tail">
          {`$ ${command}`}
        </Text>
      ) : null}
      {output.slice(-MAX_TOOL_LINES).map((line, index) => (
        <Text key={`${index}-${line.slice(0, 12)}`} style={styles.toolOutputLine} numberOfLines={1} ellipsizeMode="tail">
          {line.length > 0 ? line : " "}
        </Text>
      ))}
    </View>
  )
}

export function SessionCard({
  session,
  requests,
  resolve,
  theme,
  styles,
  onFieldFocus,
  onSendPrompt,
  onLoadPromptOptions,
  onStop,
  onClose,
  onOpenSwitcher,
  onCollapse,
  attentionActive = true,
  avatarAnimated = true,
}: {
  session: Session
  requests: PendingRequest[]
  resolve: Resolve
  theme: Theme
  styles: Styles
  onFieldFocus?: (y: number, h: number) => void
  onSendPrompt?: (sessionID: string, text: string) => void
  onLoadPromptOptions?: (sessionID: string) => Promise<PromptOptions>
  onStop?: (sessionID: string) => void
  onClose?: (sessionID: string) => void
  onOpenSwitcher?: (session: Session) => void
  onCollapse?: () => void
  attentionActive?: boolean
  avatarAnimated?: boolean
}) {
  const request = requests[0]
  const isQuestion = request?.kind === "question"
  const isClassicOS = theme.skin === "classic-os"
  const isTerminal = theme.skin === "terminal"
  const border = request ? (isQuestion ? theme.questionBorder : theme.permissionBorder) : theme.cardBorder
  const glow = request ? (isQuestion ? theme.questionGlow : theme.permissionGlow) : undefined
  const bgGradient = isQuestion ? theme.questionBgGradient : theme.permissionBgGradient
  const pendingText = isQuestion ? theme.questionText : theme.permissionText
  return (
    <GradientSurface
      colors={border}
      glow={glow}
      pulse={Boolean(request) && attentionActive}
      shimmer={Boolean(request) && attentionActive && !isTerminal}
      animatedBorder={Boolean(request) && attentionActive && !isTerminal}
      radius={isTerminal ? 0 : theme.skin === "tunes" ? 0 : theme.skin === "classic-os" ? 10 : 18}
      nerv={theme.skin === "evangelion"}
      rail={theme.skin === "starwars"}
      innerStyle={{ backgroundColor: theme.surface }}
    >
      {isClassicOS ? (
        <LinearGradient colors={theme.accentGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.osWindowBar}>
          <AgentAvatar
            agent={session.agent}
            sessionId={session.id}
            phase={session.phase}
            currentTool={session.currentTool}
            theme={theme}
            size={22}
            animated={avatarAnimated}
          />
          <GlowDot color="#ffffff" size={8} pulse={session.phase === "running"} />
          {onCollapse ? (
            <PressableScale onPress={onCollapse} style={styles.titleGrow} accessibilityLabel="Collapse session">
              <Text style={styles.osWindowTitle} numberOfLines={1}>
                {session.title || dirName(session.cwd) || session.id}
              </Text>
            </PressableScale>
          ) : (
            <Text style={styles.osWindowTitle} numberOfLines={1}>
              {session.title || dirName(session.cwd) || session.id}
            </Text>
          )}
          <Text style={styles.osWindowPhase}>{phaseLabel(session.phase)}</Text>
          {(session.phase === "running" || session.phase === "waiting-permission" || session.phase === "waiting-answer") && onStop ? (
            <PressableScale onPress={() => onStop(session.id)} accessibilityLabel="Stop">
              <View style={styles.osCtlBtn}>
                <Text style={styles.osCtlGlyph}>■</Text>
              </View>
            </PressableScale>
          ) : null}
          {onClose ? (
            <PressableScale onPress={() => onClose(session.id)} accessibilityLabel="Close session">
              <View style={[styles.osCtlBtn, styles.osCloseBtn]}>
                <Text style={styles.osCloseGlyph}>✕</Text>
              </View>
            </PressableScale>
          ) : null}
        </LinearGradient>
      ) : null}
      {isClassicOS && session.cwd ? (
        <View style={styles.osAddressBar}>
          <Ionicons name="folder" size={13} color={theme.textSecondary} testID="os-folder-icon" />
          <Text style={styles.osAddressText} numberOfLines={1}>
            {dirName(session.cwd)}
          </Text>
        </View>
      ) : null}
      <View style={styles.cardPad}>
        {isClassicOS ? null : (
          <View style={styles.sessionHeader}>
            <AgentAvatar
              agent={session.agent}
              sessionId={session.id}
              phase={session.phase}
              currentTool={session.currentTool}
              theme={theme}
              size={40}
              animated={avatarAnimated}
            />
            <GlowDot color={phaseColor(theme, session.phase)} size={9} pulse={session.phase === "running"} glyph={theme.skin === "terminal"} />
            {onCollapse ? (
              <PressableScale onPress={onCollapse} style={styles.titleGrow} accessibilityLabel="Collapse session">
                <Text style={styles.sessionTitle} numberOfLines={1}>
                  {session.title || dirName(session.cwd) || session.id}
                </Text>
              </PressableScale>
            ) : (
              <Text style={styles.sessionTitle} numberOfLines={1}>
                {session.title || dirName(session.cwd) || session.id}
              </Text>
            )}
            {(session.phase === "running" || session.phase === "waiting-permission" || session.phase === "waiting-answer") && onStop ? (
              <PressableScale onPress={() => onStop(session.id)} accessibilityLabel="Stop" hitSlop={8}>
                <View style={styles.stopButton}>
                  <Text style={styles.stopButtonText}>Stop</Text>
                </View>
              </PressableScale>
            ) : null}
            <Text style={styles.sessionPhase}>{phaseLabel(session.phase)}</Text>
            {onClose ? (
              <PressableScale onPress={() => onClose(session.id)} accessibilityLabel="Close session" hitSlop={8}>
                <Text style={styles.closeButton}>×</Text>
              </PressableScale>
            ) : null}
          </View>
        )}
        <View style={styles.metaRow}>
          {session.cwd && !isClassicOS ? <Text style={styles.dirChip}>{dirName(session.cwd)}</Text> : null}
          <PressableScale onPress={() => onOpenSwitcher?.(session)} accessibilityLabel="Change mode and model">
            <Text style={styles.metaChip}>
              {session.agent || "agent"}
              {session.model ? ` · ${session.model}` : ""}
            </Text>
          </PressableScale>
          {typeof session.cost === "number" ? <Text style={styles.costChip}>{formatCost(session.cost)}</Text> : null}
        </View>
        <View style={styles.badges}>
          {session.currentTool ? <Text style={styles.badge}>tool · {session.currentTool}</Text> : null}
          {(session.subagents ?? 0) > 0 ? <Text style={styles.badge}>{session.subagents} subagents</Text> : null}
          {(session.shells ?? 0) > 0 ? <Text style={styles.badge}>{session.shells} shells</Text> : null}
        </View>
        <ActivityHistory session={session} theme={theme} styles={styles} expand={Boolean(request)} />
        <ToolOutputBlock command={session.shellCommand} lines={session.toolLines} styles={styles} />
        {request ? (
          <View style={[styles.inlineGlow, { shadowColor: glow }]}>
            <LinearGradient colors={bgGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.inlineGradient}>
              <Text style={[styles.inlinePendingTitle, { color: pendingText }]}>{request.title}</Text>
              {request.summary ? (
                <ExpandableText text={request.summary} style={[styles.inlinePendingBody, { color: pendingText }]} styles={styles} numberOfLines={4} threshold={120} />
              ) : null}
              <PendingActions request={request} resolve={resolve} styles={styles} theme={theme} onFieldFocus={onFieldFocus} />
            </LinearGradient>
          </View>
        ) : null}
        {!request && (session.phase === "completed" || session.phase === "ended") && onSendPrompt ? (
          <InlineInput
            placeholder="Send a prompt"
            onSubmit={(value) => onSendPrompt(session.id, value)}
            styles={styles}
            theme={theme}
            onFieldFocus={onFieldFocus}
            loadPromptOptions={onLoadPromptOptions ? () => onLoadPromptOptions(session.id) : undefined}
          />
        ) : null}
      </View>
    </GradientSurface>
  )
}

/** Column gap used by the compact session grid; keep in sync with styles.sessionGrid. */
export const SESSION_GRID_GAP = 12

/**
 * Lays sessions out in two columns and hands each item the measured width, so
 * percentage-plus-gap rounding cannot disagree with the visible columns.
 */
export function SessionGrid({ styles, children }: { styles: Styles; children: (itemWidth: number | undefined) => ReactNode }) {
  const [width, setWidth] = useState(0)
  const itemWidth = width > 0 ? (width - SESSION_GRID_GAP) / 2 : undefined
  return (
    <View testID="session-grid" style={styles.sessionGrid} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {children(itemWidth)}
    </View>
  )
}

export function SessionsLayoutToggle({
  layout,
  onChange,
  styles,
}: {
  layout: "compact" | "full"
  onChange: (layout: "compact" | "full") => void
  styles: Styles
}) {
  return (
    <View style={styles.layoutToggle}>
      {(["compact", "full"] as const).map((value) => {
        const active = layout === value
        return (
          <TouchableOpacity
            key={value}
            onPress={() => onChange(value)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={value === "compact" ? "Compact grid" : "Full list"}
            accessibilityState={{ selected: active }}
          >
            <View style={[styles.layoutToggleItem, active ? styles.layoutToggleItemActive : null]}>
              <Text style={[styles.layoutToggleText, active ? styles.layoutToggleTextActive : null]}>
                {value === "compact" ? "Grid" : "List"}
              </Text>
            </View>
          </TouchableOpacity>
        )
      })}
    </View>
  )
}

/** A small session card for the two-column grid: avatar, name, phase and one line. */
export function CompactSessionCard({
  session,
  request,
  theme,
  styles,
  onOpen,
  attentionActive = true,
  avatarAnimated = true,
}: {
  session: Session
  request?: PendingRequest
  theme: Theme
  styles: Styles
  onOpen: () => void
  attentionActive?: boolean
  avatarAnimated?: boolean
}) {
  // The compact card is a directory-first overview: the working directory is what
  // tells sessions apart in the grid, so it replaces the session title.
  const name = dirName(session.cwd) || session.title || session.id
  const activity = session.currentTool ? `tool · ${session.currentTool}` : session.lastActivity
  const attention = request?.kind === "question" ? "question" : request ? "permission" : null
  const colors = attention === "question" ? theme.questionBorder : attention === "permission" ? theme.permissionBorder : theme.cardBorder
  const glow = attention === "question" ? theme.questionGlow : attention === "permission" ? theme.permissionGlow : undefined
  const isTerminal = theme.skin === "terminal"
  return (
    <PressableScale onPress={onOpen} accessibilityLabel={`${name}, ${phaseLabel(session.phase)}`} style={styles.titleGrow}>
      <GradientSurface
        colors={colors}
        glow={glow}
        pulse={Boolean(attention) && attentionActive}
        shimmer={Boolean(attention) && attentionActive && !isTerminal}
        animatedBorder={Boolean(attention) && attentionActive && !isTerminal}
        radius={isTerminal ? 0 : theme.skin === "tunes" ? 0 : theme.skin === "classic-os" ? 10 : 18}
        nerv={theme.skin === "evangelion"}
        rail={theme.skin === "starwars"}
        style={styles.titleGrow}
        innerStyle={{ backgroundColor: theme.surface, flex: 1 }}
      >
        <View style={styles.compactCard}>
          <Text style={styles.compactTitle} numberOfLines={1}>
            {name}
          </Text>
          <View style={styles.compactCardRow}>
            <AgentAvatar
              agent={session.agent}
              sessionId={session.id}
              phase={session.phase}
              currentTool={session.currentTool}
              theme={theme}
              size={48}
              animated={avatarAnimated}
            />
            <View style={styles.compactCardBody}>
              <Text style={styles.compactPhase}>{phaseLabel(session.phase)}</Text>
              {activity ? (
                <Text style={styles.compactMeta} numberOfLines={1}>
                  {activity}
                </Text>
              ) : null}
            </View>
          </View>
        </View>
      </GradientSurface>
    </PressableScale>
  )
}

export function NeedsAttentionCard({
  request,
  resolve,
  theme,
  styles,
  onFieldFocus,
  attentionActive = true,
}: {
  request: PendingRequest
  resolve: Resolve
  theme: Theme
  styles: Styles
  onFieldFocus?: (y: number, h: number) => void
  attentionActive?: boolean
}) {
  const isQuestion = request.kind === "question"
  const border = isQuestion ? theme.questionBorder : theme.permissionBorder
  const glow = isQuestion ? theme.questionGlow : theme.permissionGlow
  const bgGradient = isQuestion ? theme.questionBgGradient : theme.permissionBgGradient
  const text = isQuestion ? theme.questionText : theme.permissionText
  const isTerminal = theme.skin === "terminal"
  return (
    <GradientSurface colors={border} glow={glow} pulse={attentionActive} shimmer={attentionActive && !isTerminal} animatedBorder={attentionActive && !isTerminal} radius={isTerminal ? 0 : theme.skin === "tunes" ? 0 : theme.skin === "classic-os" ? 10 : 18} nerv={theme.skin === "evangelion"} rail={theme.skin === "starwars"} innerStyle={{ backgroundColor: theme.surface }}>
      <View style={styles.cardPad}>
        <View style={[styles.inlineGlow, { marginTop: 0, shadowColor: glow }]}>
          <LinearGradient colors={bgGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.inlineGradient}>
            <View style={styles.termTitleRow}>
              {isTerminal ? <Text style={[styles.termMarker, { color: isQuestion ? theme.questionBorder[0] : theme.permissionBorder[0] }]}>{isQuestion ? "[?]" : "[!]"}</Text> : null}
              <Text style={[styles.cardTitle, { color: text }]}>{request.title}</Text>
            </View>
            {request.summary ? (
              <ExpandableText text={request.summary} style={[styles.cardBody, { color: text }]} styles={styles} numberOfLines={4} threshold={120} />
            ) : null}
            <PendingActions request={request} resolve={resolve} styles={styles} theme={theme} onFieldFocus={onFieldFocus} />
          </LinearGradient>
        </View>
      </View>
    </GradientSurface>
  )
}

export function PreviewScreen({ onClose, theme, styles, resolve }: { onClose: () => void; theme: Theme; styles: Styles; resolve: Resolve }) {
  const noop: Resolve = () => {}
  const insets = useSafeAreaInsets()
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <LinearGradient colors={theme.bgGradient} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.root}>
        <ScreenBackdrop theme={theme} />
        <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 }]} showsVerticalScrollIndicator={false}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>Card preview</Text>
            <PressableScale onPress={onClose} accessibilityLabel="Done">
              <Text style={styles.settingsLink}>Done</Text>
            </PressableScale>
          </View>
          <Text style={styles.hint}>Every card state, with sample data.</Text>

          <Text style={styles.section}>Sessions · compact grid</Text>
          <SessionGrid styles={styles}>
            {(itemWidth) => (
              <View style={{ width: itemWidth ?? "48%" }}>
                <CompactSessionCard
                  session={{ id: "s-grid", agent: "opencode", cwd: "/Users/dev/api", phase: "running", currentTool: "Bash", lastActivity: "Running the test suite", updatedAt: 0 }}
                  theme={theme}
                  styles={styles}
                  onOpen={() => {}}
                />
              </View>
            )}
          </SessionGrid>

          <Text style={styles.section}>Hero · idle</Text>
          <FadeIn>
            <HeroCard agg={{ total: 0, running: 0, waitingApproval: 0, waitingAnswer: 0, stopped: 0 }} theme={theme} styles={styles} />
          </FadeIn>

          <Text style={styles.section}>Hero · working</Text>
          <FadeIn delay={40}>
            <HeroCard agg={{ total: 2, running: 2, waitingApproval: 0, waitingAnswer: 0, stopped: 1 }} theme={theme} styles={styles} />
          </FadeIn>

          <Text style={styles.section}>Hero · needs you</Text>
          <FadeIn delay={40}>
            <HeroCard agg={{ total: 4, running: 2, waitingApproval: 1, waitingAnswer: 1, stopped: 0 }} theme={theme} styles={styles} />
          </FadeIn>

          <Text style={styles.section}>Hero · needs you (questions only)</Text>
          <FadeIn delay={40}>
            <HeroCard agg={{ total: 2, running: 1, waitingApproval: 0, waitingAnswer: 1, stopped: 0 }} theme={theme} styles={styles} />
          </FadeIn>

          <Text style={styles.section}>Hero · with stopped sessions</Text>
          <FadeIn delay={40}>
            <HeroCard agg={{ total: 1, running: 1, waitingApproval: 0, waitingAnswer: 0, stopped: 3 }} theme={theme} styles={styles} />
          </FadeIn>

          <Text style={styles.section}>Session · running</Text>
          <FadeIn>
            <SessionCard
              session={{ id: "s1", agent: "opencode", cwd: "/Users/dev/api", phase: "running", currentTool: "Bash", lastActivity: "Running the test suite", subagents: 2, shells: 3, updatedAt: 0 }}
              requests={[]}
              resolve={noop}
              theme={theme}
              styles={styles}
            />
          </FadeIn>

          <Text style={styles.section}>Session · waiting for approval</Text>
          <FadeIn delay={40}>
            <SessionCard
              session={{ id: "s2", agent: "opencode", cwd: "/Users/dev/api", phase: "waiting-permission", currentTool: null, lastActivity: "Permission: bash", subagents: 0, shells: 1, updatedAt: 0 }}
              requests={[{ requestID: "p1", sessionID: "s2", kind: "permission", title: "Allow Bash", summary: "rm -rf build/" }]}
              resolve={resolve}
              theme={theme}
              styles={styles}
            />
          </FadeIn>

          <Text style={styles.section}>Session · waiting for an answer</Text>
          <FadeIn delay={40}>
            <SessionCard
              session={{ id: "s3", agent: "opencode", cwd: "/Users/dev/web", phase: "waiting-answer", currentTool: null, lastActivity: "Which database should I use?", subagents: 1, shells: 0, updatedAt: 0 }}
              requests={[{ requestID: "q1", sessionID: "s3", kind: "question", title: "Which database should I use?", options: [{ label: "PostgreSQL", description: "Managed relational database" }, { label: "SQLite" }, { label: "MySQL" }] }]}
              resolve={resolve}
              theme={theme}
              styles={styles}
            />
          </FadeIn>

          <Text style={styles.section}>Session · completed</Text>
          <FadeIn delay={40}>
            <SessionCard
              session={{ id: "s4", agent: "opencode", cwd: "/Users/dev/docs", phase: "completed", currentTool: null, lastActivity: "Added the health endpoint", subagents: 0, shells: 0, updatedAt: 0 }}
              requests={[]}
              resolve={noop}
              theme={theme}
              styles={styles}
            />
          </FadeIn>

          <Text style={styles.section}>Needs attention (no session)</Text>
          <FadeIn>
            <NeedsAttentionCard
              request={{ requestID: "o1", sessionID: "orphan", kind: "question", title: "A session asked something", options: [{ label: "Yes" }, { label: "No" }] }}
              resolve={resolve}
              theme={theme}
              styles={styles}
            />
          </FadeIn>

          <Text style={styles.section}>Controls</Text>
          <GradientButton label="Primary action" onPress={() => {}} styles={styles} colors={theme.accentGradient} />
          <View style={styles.actions}>
            <View style={[styles.actionInner, { backgroundColor: actionFill(theme, theme.allow) }]}>
              <Text style={[styles.actionText, { color: actionLabel(theme, actionFill(theme, theme.allow)) }]}>Allow</Text>
            </View>
            <View style={[styles.actionInner, { backgroundColor: actionFill(theme, theme.deny) }]}>
              <Text style={[styles.actionText, { color: actionLabel(theme, actionFill(theme, theme.deny)) }]}>Deny</Text>
            </View>
            <View style={[styles.actionInner, { backgroundColor: actionFill(theme, theme.option) }]}>
              <Text style={[styles.actionText, { color: actionLabel(theme, actionFill(theme, theme.option)) }]}>Option</Text>
            </View>
          </View>
          <View style={styles.badges}>
            <Text style={styles.badge}>tool · Bash</Text>
            <Text style={styles.badge}>2 subagents</Text>
            <Text style={styles.badge}>3 shells</Text>
          </View>
        </ScrollView>
      </LinearGradient>
    </Modal>
  )
}

const brand = StyleSheet.create({
  mark: { width: 30, height: 30, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  markText: { color: "#ffffff", fontWeight: "800", fontSize: 13, letterSpacing: 0.3 },
})

// Re-exported for convenience in tests.
export type { ReactNode }
