"use client"

import * as React from "react"
import Link from "next/link"
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "motion/react"
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Baby,
  BadgeCheck,
  Bone,
  Bot,
  Brain,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Ear,
  Heart,
  HeartPulse,
  Info,
  LoaderCircle,
  MessageSquareText,
  Plus,
  Ribbon,
  ScanFace,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  UserRound,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import {
  ApiError,
  aiApi,
  departmentApi,
  doctorApi,
  type AiChatResponse,
  type AiUrgency,
  type BackendDepartment,
  type BackendDoctor,
  type BackendUser,
} from "@/lib/api"
import { cn } from "@/lib/utils"

/* -------------------------------------------------------------------------- */
/*  Configuration                                                             */
/* -------------------------------------------------------------------------- */

const MAX_MESSAGE_LENGTH = 2000
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

const GREETING: ChatEntry = {
  id: "greeting",
  role: "assistant",
  content:
    "Hello, I'm HealthLink, HealLink's AI health assistant. Tell me what you're experiencing — where it is, how long it's been going on, and anything that makes it better or worse. I'll suggest a department and match verified specialists you can book.",
  isGreeting: true,
}

const QUICK_PROMPTS: Array<{
  label: string
  description: string
  text: string
  icon: LucideIcon
}> = [
  {
    label: "Throbbing headache & dizziness",
    description: "Two days of headache with left-hand numbness",
    text: "I've had a throbbing headache and dizziness for two days, and my left hand feels a little numb.",
    icon: Brain,
  },
  {
    label: "Itchy, spreading skin rash",
    description: "Rash on the forearm spreading for three days",
    text: "I have an itchy skin rash on my forearm that has been spreading for three days.",
    icon: ScanFace,
  },
  {
    label: "Child with a fever",
    description: "4-year-old with 38.5°C fever and poor appetite",
    text: "My 4-year-old child has had a fever of 38.5°C since last night and is not eating well.",
    icon: Baby,
  },
  {
    label: "Persistent knee pain",
    description: "Swelling and aching when climbing stairs",
    text: "My right knee has been aching and swelling when I climb stairs for the past two weeks.",
    icon: Bone,
  },
]

const PLACEHOLDER_EXAMPLES = [
  "Describe your symptoms, e.g. 'I've had a dry cough and fever for three days'…",
  "e.g. 'My knee has been swelling when I climb stairs for two weeks'…",
  "e.g. 'I have an itchy rash on my forearm that keeps spreading'…",
  "e.g. 'My child has a fever and is not eating well'…",
]

const THINKING_STEPS = [
  "Reading your symptoms…",
  "Reviewing HealLink departments…",
  "Matching verified specialists…",
]

const URGENCY_META: Record<
  AiUrgency,
  { label: string; badge: string; dot: string }
> = {
  ROUTINE: {
    label: "Routine",
    badge:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  SOON: {
    label: "See a clinician soon",
    badge:
      "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300",
    dot: "bg-sky-500",
  },
  URGENT: {
    label: "Urgent care advised",
    badge:
      "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200",
    dot: "bg-amber-500",
  },
  EMERGENCY: {
    label: "Emergency — seek help now",
    badge:
      "border-red-300 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300",
    dot: "bg-red-500",
  },
}

const DEPARTMENT_ICONS: Record<string, LucideIcon> = {
  cardiology: HeartPulse,
  neurology: Brain,
  orthopedics: Bone,
  pediatrics: Baby,
  dermatology: ScanFace,
  gynecology: Heart,
  oncology: Ribbon,
  ent: Ear,
  urology: Activity,
  "general-medicine": Stethoscope,
}

const STAGGER_CONTAINER: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.07, delayChildren: 0.04 },
  },
}

const STAGGER_ITEM: Variants = {
  hidden: { opacity: 0, y: 10, scale: 0.985 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.28, ease: EASE },
  },
}

/* -------------------------------------------------------------------------- */
/*  Types & helpers                                                           */
/* -------------------------------------------------------------------------- */

type ChatEntry = {
  id: string
  role: "user" | "assistant"
  content: string
  response?: AiChatResponse
  error?: boolean
  isGreeting?: boolean
}

type DirectoryStats = {
  departments: number
  specialists: number
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function getUser(doctor: BackendDoctor): BackendUser | null {
  return typeof doctor.userId === "object" && doctor.userId
    ? doctor.userId
    : null
}

function getDoctorName(doctor: BackendDoctor): string {
  return getUser(doctor)?.name?.trim() || "Medical Specialist"
}

function getDoctorImage(doctor: BackendDoctor): string | null {
  return getUser(doctor)?.image?.trim() || null
}

function getInitials(name: string): string {
  const parts = name
    .replace(/^(dr|prof|mr|mrs|ms|md)\.?\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

function formatMoney(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(safe)
}

function getDepartmentIcon(slug?: string): LucideIcon {
  return DEPARTMENT_ICONS[slug ?? ""] ?? Stethoscope
}

/* -------------------------------------------------------------------------- */
/*  Animated primitives                                                       */
/* -------------------------------------------------------------------------- */

function AnimatedNumber({ value }: { value: number }) {
  const reduceMotion = useReducedMotion()
  const [display, setDisplay] = React.useState(0)

  React.useEffect(() => {
    if (reduceMotion) return

    let frame = 0
    const startedAt = performance.now()
    const duration = 900

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(value * eased))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, reduceMotion])

  return (
    <span className="tabular-nums">{reduceMotion ? value : display}</span>
  )
}

function StatPill({
  icon: Icon,
  loading,
  children,
}: {
  icon: LucideIcon
  loading?: boolean
  children: React.ReactNode
}) {
  return (
    <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-line bg-card/80 px-2.5 text-[11px] leading-4 font-medium text-ink-muted backdrop-blur-sm">
      <Icon className="size-3.5 text-brand" aria-hidden="true" />
      {loading ? (
        <span
          className="inline-block h-3 w-20 animate-pulse rounded bg-surface"
          aria-hidden="true"
        />
      ) : (
        children
      )}
    </span>
  )
}

function LiveDot() {
  return (
    <span className="relative flex size-2" aria-hidden="true">
      <span className="absolute inline-flex size-full rounded-full bg-emerald-400 opacity-70 motion-safe:animate-ping" />
      <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
    </span>
  )
}

function TypewriterText({
  text,
  enabled,
  onDone,
}: {
  text: string
  enabled: boolean
  onDone?: () => void
}) {
  const reduceMotion = useReducedMotion()
  const shouldAnimate = enabled && !reduceMotion
  const [shown, setShown] = React.useState(() =>
    shouldAnimate ? "" : text
  )
  const onDoneRef = React.useRef(onDone)

  React.useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  React.useEffect(() => {
    if (!shouldAnimate) {
      onDoneRef.current?.()
      return
    }

    let index = 0
    const step = Math.max(2, Math.ceil(text.length / 70))
    const interval = window.setInterval(() => {
      index = Math.min(text.length, index + step)
      setShown(text.slice(0, index))
      if (index >= text.length) {
        window.clearInterval(interval)
        onDoneRef.current?.()
      }
    }, 22)

    return () => window.clearInterval(interval)
  }, [text, shouldAnimate])

  const visibleText = shouldAnimate ? shown : text
  const typing = shouldAnimate && shown.length < text.length

  return (
    <p className="min-w-0 break-words whitespace-pre-line [overflow-wrap:anywhere]">
      {visibleText}
      {typing ? (
        <span
          className="ml-0.5 inline-block h-4 w-[2px] animate-pulse rounded-full bg-brand align-middle motion-reduce:animate-none"
          aria-hidden="true"
        />
      ) : null}
    </p>
  )
}

/* -------------------------------------------------------------------------- */
/*  Presentational pieces                                                     */
/* -------------------------------------------------------------------------- */

function DoctorAvatar({
  name,
  image,
}: {
  name: string
  image: string | null
}) {
  const [failed, setFailed] = React.useState(false)
  const showImage = Boolean(image && !failed)

  return (
    <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-brand-soft text-xs font-semibold text-brand">
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- avatars may come from ImgBB or OAuth URLs
        <img
          src={image as string}
          alt={name}
          loading="lazy"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{getInitials(name) || "DR"}</span>
      )}
    </div>
  )
}

function UrgencyBadge({
  urgency,
  pulse = false,
}: {
  urgency: AiUrgency
  pulse?: boolean
}) {
  const meta = URGENCY_META[urgency]

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] leading-4 font-semibold",
        meta.badge
      )}
    >
      <span className="relative flex size-1.5" aria-hidden="true">
        {pulse ? (
          <span
            className={cn(
              "absolute inline-flex size-full rounded-full opacity-70 motion-safe:animate-ping",
              meta.dot
            )}
          />
        ) : null}
        <span className={cn("relative inline-flex size-1.5 rounded-full", meta.dot)} />
      </span>
      {meta.label}
    </span>
  )
}

function TriageDetails({ response }: { response: AiChatResponse }) {
  const isEmergency = response.triage.urgency === "EMERGENCY"
  const { redFlags, selfCare } = response.triage

  return (
    <motion.div
      variants={STAGGER_CONTAINER}
      initial="hidden"
      animate="show"
      className="min-w-0 max-w-full space-y-3"
    >
      {isEmergency ? (
        <motion.div
          variants={STAGGER_ITEM}
          className="flex min-w-0 items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 px-3 py-3 text-red-800 sm:px-3.5 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          <ShieldAlert
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <p className="min-w-0 break-words text-xs leading-5 font-medium">
            Emergency warning: call your local emergency number or go to the
            nearest emergency department now. Do not wait for an online reply.
          </p>
        </motion.div>
      ) : null}

      <motion.div
        variants={STAGGER_ITEM}
        className="flex flex-wrap items-center gap-2"
      >
        <UrgencyBadge
          urgency={response.triage.urgency}
          pulse={response.triage.urgency === "URGENT" || isEmergency}
        />
        {response.source === "rule-based" ? (
          <span
            className="inline-flex items-center gap-1 rounded-full border border-line bg-card px-2.5 py-1 text-[11px] leading-4 font-medium text-ink-muted"
            title="The AI provider was temporarily unavailable, so HealLink's symptom rules produced this guidance."
          >
            <Info className="size-3" aria-hidden="true" />
            Limited mode
          </span>
        ) : null}
      </motion.div>

      {redFlags.length > 0 ? (
        <motion.div
          variants={STAGGER_ITEM}
          className="min-w-0 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2.5 dark:border-amber-900/50 dark:bg-amber-950/25 sm:px-3.5"
        >
          <p className="flex items-start gap-1.5 text-[11px] leading-4 font-semibold tracking-[0.4px] text-amber-800 uppercase dark:text-amber-200">
            <AlertTriangle
              className="mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
            <span className="min-w-0 break-words">Seek care sooner if you notice</span>
          </p>
          <ul className="mt-1.5 space-y-1 text-xs leading-5 text-amber-900 dark:text-amber-100">
            {redFlags.map((flag) => (
              <li key={flag} className="flex min-w-0 gap-1.5">
                <span className="shrink-0" aria-hidden="true">•</span>
                <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                  {flag}
                </span>
              </li>
            ))}
          </ul>
        </motion.div>
      ) : null}

      {selfCare.length > 0 ? (
        <motion.div
          variants={STAGGER_ITEM}
          className="min-w-0 rounded-xl border border-line bg-card px-3 py-2.5 sm:px-3.5"
        >
          <p className="flex items-start gap-1.5 text-[11px] leading-4 font-semibold tracking-[0.4px] text-ink-muted uppercase">
            <CheckCircle2
              className="mt-0.5 size-3.5 shrink-0 text-brand"
              aria-hidden="true"
            />
            <span className="min-w-0 break-words">General comfort measures</span>
          </p>
          <ul className="mt-1.5 space-y-1 text-xs leading-5 text-ink">
            {selfCare.map((item) => (
              <li key={item} className="flex min-w-0 gap-1.5">
                <span className="shrink-0" aria-hidden="true">•</span>
                <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                  {item}
                </span>
              </li>
            ))}
          </ul>
        </motion.div>
      ) : null}

      {response.followUpQuestions.length > 0 ? (
        <motion.div variants={STAGGER_ITEM} className="min-w-0">
          <p className="text-[11px] leading-4 font-semibold tracking-[0.4px] text-ink-muted uppercase">
            Helpful details to share next
          </p>
          <div className="mt-1.5 flex min-w-0 flex-wrap gap-1.5">
            {response.followUpQuestions.map((question) => (
              <span
                key={question}
                className="inline-flex max-w-full items-start gap-1.5 rounded-2xl border border-line bg-card px-2.5 py-1 text-[11px] leading-4 text-ink-muted"
              >
                <MessageSquareText
                  className="mt-0.5 size-3 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                  {question}
                </span>
              </span>
            ))}
          </div>
        </motion.div>
      ) : null}
    </motion.div>
  )
}

function MessageBubble({
  entry,
  onRetry,
}: {
  entry: ChatEntry
  onRetry: () => void
}) {
  const [copied, setCopied] = React.useState(false)
  const [detailsVisible, setDetailsVisible] = React.useState(false)

  const handleCopy = React.useCallback(async () => {
    try {
      await navigator.clipboard.writeText(entry.content)
      setCopied(true)
      toast.success("Response copied to clipboard")
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      toast.error("Couldn't copy the response")
    }
  }, [entry.content])

  if (entry.role === "user") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.24, ease: EASE }}
        className="flex min-w-0 justify-end gap-2.5"
      >
        <div className="min-w-0 max-w-[92%] rounded-2xl rounded-br-md bg-brand px-3.5 py-2.5 text-sm leading-6 text-white shadow-soft sm:max-w-[86%] sm:px-4 sm:py-3">
          <p className="break-words whitespace-pre-line [overflow-wrap:anywhere]">
            {entry.content}
          </p>
        </div>
        <span
          className="mt-0.5 hidden size-8 shrink-0 items-center justify-center rounded-full bg-surface text-ink-muted sm:flex"
          aria-hidden="true"
        >
          <UserRound className="size-4" />
        </span>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: EASE }}
      className="group flex min-w-0 items-start gap-2 sm:gap-2.5"
    >
      <motion.span
        className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand sm:size-8"
        aria-hidden="true"
        whileHover={{ rotate: 12, scale: 1.08 }}
        transition={{ type: "spring", stiffness: 320, damping: 16 }}
      >
        <Sparkles className="size-3.5 sm:size-4" />
      </motion.span>
      <div className="min-w-0 flex-1 space-y-3">
        <div
          className={cn(
            "relative w-fit max-w-full rounded-2xl rounded-tl-md border px-3.5 py-2.5 text-[13px] leading-6 sm:px-4 sm:py-3 sm:text-sm",
            entry.error
              ? "border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-200"
              : "border-line bg-surface text-ink"
          )}
        >
          {entry.error ? (
            <p className="min-w-0 break-words whitespace-pre-line [overflow-wrap:anywhere]">
              {entry.content}
            </p>
          ) : (
            <>
              <div className="min-w-0 pr-7" aria-hidden="true">
                <TypewriterText
                  text={entry.content}
                  enabled
                  onDone={() => setDetailsVisible(true)}
                />
              </div>
              <p className="sr-only">{entry.content}</p>
              <button
                type="button"
                onClick={handleCopy}
                aria-label={copied ? "Response copied" : "Copy response"}
                title="Copy response"
                className="absolute top-2 right-2 inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-line/70 bg-card/85 text-ink-muted opacity-100 transition-all hover:border-brand/40 hover:text-brand focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
              >
                {copied ? (
                  <Check className="size-3.5 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Copy className="size-3.5" aria-hidden="true" />
                )}
              </button>
            </>
          )}
          {entry.error ? (
            <button
              type="button"
              onClick={onRetry}
              className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-red-300 bg-card px-2.5 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 dark:border-red-800 dark:text-red-200 dark:hover:bg-red-950/60"
            >
              Try again
            </button>
          ) : null}
        </div>

        <AnimatePresence>
          {entry.response && detailsVisible ? (
            <motion.div
              key="triage-details"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="min-w-0 max-w-full overflow-hidden"
            >
              <TriageDetails response={entry.response} />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

function TypingIndicator() {
  const reduceMotion = useReducedMotion()
  const [step, setStep] = React.useState(0)

  React.useEffect(() => {
    const id = window.setInterval(() => {
      setStep((current) => (current + 1) % THINKING_STEPS.length)
    }, 1600)
    return () => window.clearInterval(id)
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22 }}
      className="flex min-w-0 items-start gap-2 sm:gap-2.5"
      aria-label="HealthLink is thinking"
    >
      <span
        className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand sm:size-8"
        aria-hidden="true"
      >
        <Sparkles className="size-3.5 sm:size-4" />
      </span>
      <div className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl rounded-tl-md border border-line bg-surface px-3 py-3 sm:px-4 sm:py-3.5">
        <span className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
          {[0, 1, 2].map((dot) => (
            <motion.span
              key={dot}
              className="size-1.5 rounded-full bg-brand"
              animate={
                reduceMotion
                  ? undefined
                  : { y: [0, -4, 0], opacity: [0.4, 1, 0.4] }
              }
              transition={{
                duration: 0.9,
                repeat: Infinity,
                delay: dot * 0.15,
                ease: "easeInOut",
              }}
            />
          ))}
        </span>
        <span className="relative inline-flex h-4 min-w-0 flex-1 items-center overflow-hidden text-xs text-ink-muted">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={step}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="block truncate"
            >
              {THINKING_STEPS[step]}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>
    </motion.div>
  )
}

function QuickPrompts({
  onPick,
  disabled,
}: {
  onPick: (text: string) => void
  disabled: boolean
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE, delay: 0.12 }}
      className="min-w-0 max-w-full sm:ml-10"
    >
      <p className="flex items-center gap-1.5 text-[11px] leading-4 font-semibold tracking-[0.4px] text-ink-muted uppercase">
        <MessageSquareText className="size-3.5 shrink-0" aria-hidden="true" />
        Try describing
      </p>
      <motion.div
        variants={STAGGER_CONTAINER}
        initial="hidden"
        animate="show"
        className="mt-2 grid min-w-0 gap-2 sm:grid-cols-2"
      >
        {QUICK_PROMPTS.map((prompt) => {
          const Icon = prompt.icon
          return (
            <motion.button
              key={prompt.label}
              type="button"
              variants={STAGGER_ITEM}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              disabled={disabled}
              onClick={() => onPick(prompt.text)}
              className="group flex min-w-0 max-w-full cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-page px-3 py-2.5 text-left transition-colors hover:border-brand/45 hover:bg-brand-soft/60 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand transition-transform group-hover:scale-110"
                aria-hidden="true"
              >
                <Icon className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs leading-5 font-semibold text-ink">
                  {prompt.label}
                </span>
                <span className="mt-0.5 line-clamp-2 block break-words text-[11px] leading-4 text-ink-muted">
                  {prompt.description}
                </span>
              </span>
              <ArrowUpRight
                className="mt-0.5 size-3.5 shrink-0 text-ink-muted transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand"
                aria-hidden="true"
              />
            </motion.button>
          )
        })}
      </motion.div>
    </motion.div>
  )
}

function SpecialistCard({
  doctor,
  reason,
}: {
  doctor: BackendDoctor
  reason: string
}) {
  const name = getDoctorName(doctor)
  const image = getDoctorImage(doctor)
  const department =
    doctor.departmentName?.trim() ||
    (typeof doctor.departmentId === "object" && doctor.departmentId
      ? doctor.departmentId.name
      : "") ||
    "General Medicine"
  const clinicLine = [
    doctor.clinic?.city?.trim(),
    doctor.experienceYears > 0 ? `${doctor.experienceYears} yrs exp` : "",
  ]
    .filter(Boolean)
    .join(" · ")
  const rating = Number.isFinite(doctor.ratingAvg) ? doctor.ratingAvg : 0
  const ratingCount = Number.isFinite(doctor.ratingCount)
    ? doctor.ratingCount
    : 0

  return (
    <motion.article
      variants={STAGGER_ITEM}
      whileHover={{ y: -2 }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
      className="min-w-0 rounded-xl border border-line bg-page/70 p-3 transition-colors hover:border-brand/40 hover:shadow-soft sm:p-3.5"
    >
      <div className="flex min-w-0 items-start gap-2.5 sm:gap-3">
        <DoctorAvatar name={name} image={image} />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <h3 className="min-w-0 truncate font-display text-sm leading-5 font-bold text-ink">
              {name}
            </h3>
            {doctor.isVerified || doctor.verificationStatus === "APPROVED" ? (
              <BadgeCheck
                className="size-4 shrink-0 text-brand"
                aria-label="Verified specialist"
              />
            ) : null}
          </div>
          <p className="truncate text-xs leading-5 font-medium text-brand">
            {department}
          </p>
          <p className="truncate text-[11px] leading-4 text-ink-muted">
            {clinicLine || "Consultation available on HealLink"}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-display text-sm leading-5 font-bold text-ink tabular-nums">
            {formatMoney(doctor.baseFee)}
          </p>
          <p className="text-[10px] leading-4 text-ink-muted">consultation</p>
        </div>
      </div>

      <p className="mt-2.5 line-clamp-2 break-words text-[11px] leading-4 text-ink-muted">
        {reason}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-[11px] leading-4 font-semibold text-ink tabular-nums">
          <Star
            className="size-3.5 fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400"
            aria-hidden="true"
          />
          {rating.toFixed(1)}
          <span className="font-normal text-ink-muted">({ratingCount})</span>
        </span>
        <Link
          href={`/specialists/${doctor._id}`}
          className="group/btn inline-flex h-8 shrink-0 items-center gap-1 rounded-md bg-brand px-3 text-[11px] leading-4 font-semibold tracking-[0.2px] text-white transition-colors outline-none hover:bg-brand-strong focus-visible:ring-2 focus-visible:ring-brand/45 focus-visible:ring-offset-2 focus-visible:ring-offset-card dark:text-[#04201f]"
        >
          Book Consultation
          <ArrowRight
            className="size-3.5 transition-transform group-hover/btn:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      </div>
    </motion.article>
  )
}

function CarePanel({
  response,
  loading,
  departments,
  stats,
  statsLoading,
}: {
  response: AiChatResponse | null
  loading: boolean
  departments: BackendDepartment[]
  stats: DirectoryStats | null
  statsLoading: boolean
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      {response ? (
        <motion.div
          key={`response-${response.generatedAt}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="min-w-0 max-w-full space-y-4"
        >
          <section className="min-w-0 rounded-2xl border border-line bg-card p-4 shadow-soft sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="min-w-0 font-display text-sm leading-5 font-bold text-ink">
                Care summary
              </h2>
              {loading ? (
                <LoaderCircle
                  className="size-4 animate-spin text-brand"
                  aria-label="Updating"
                />
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[10px] leading-4 font-semibold tracking-[0.4px] text-ink-muted uppercase">
                  <LiveDot />
                  Updated
                </span>
              )}
            </div>

            <div className="mt-3">
              <UrgencyBadge
                urgency={response.triage.urgency}
                pulse={
                  response.triage.urgency === "URGENT" ||
                  response.triage.urgency === "EMERGENCY"
                }
              />
            </div>
            <p className="mt-2.5 break-words text-xs leading-5 text-ink-muted">
              {response.triage.summary}
            </p>

            <div className="mt-4">
              <p className="text-[11px] leading-4 font-semibold tracking-[0.4px] text-ink-muted uppercase">
                Recommended departments
              </p>
              <motion.div
                variants={STAGGER_CONTAINER}
                initial="hidden"
                animate="show"
                className="mt-2 space-y-2"
              >
                {response.recommendedDepartments.length > 0 ? (
                  response.recommendedDepartments.map((department) => {
                    const Icon = getDepartmentIcon(department.slug)
                    return (
                      <motion.div
                        key={department._id}
                        variants={STAGGER_ITEM}
                        className="min-w-0 rounded-xl border border-line bg-page/70 p-3 transition-colors hover:border-brand/40"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand"
                              aria-hidden="true"
                            >
                              <Icon className="size-3.5" />
                            </span>
                            <p className="truncate text-xs leading-5 font-bold text-ink">
                              {department.name}
                            </p>
                          </div>
                          <Link
                            href={`/specialists?departmentId=${encodeURIComponent(department._id)}`}
                            className="group/link inline-flex shrink-0 items-center gap-1 text-[11px] leading-4 font-semibold text-brand hover:underline"
                          >
                            Browse
                            <ArrowRight
                              className="size-3 transition-transform group-hover/link:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                        <p className="mt-1.5 break-words text-[11px] leading-4 text-ink-muted">
                          {department.reason}
                        </p>
                      </motion.div>
                    )
                  })
                ) : (
                  <p className="text-xs leading-5 text-ink-muted">
                    No specific department was identified. Start with General
                    Medicine.
                  </p>
                )}
              </motion.div>
            </div>
          </section>

          <section className="min-w-0 rounded-2xl border border-line bg-card p-4 shadow-soft sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand"
                  aria-hidden="true"
                >
                  <Stethoscope className="size-4" />
                </span>
                <h2 className="min-w-0 font-display text-sm leading-5 font-bold text-ink">
                  Matched Specialists
                </h2>
              </div>
              {response.matchedSpecialists.length > 0 ? (
                <motion.span
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.15, type: "spring", stiffness: 300, damping: 18 }}
                  className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] leading-4 font-semibold text-brand"
                >
                  {response.matchedSpecialists.length} found
                </motion.span>
              ) : null}
            </div>

            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              animate="show"
              className="mt-3.5 space-y-3"
            >
              {response.matchedSpecialists.length > 0 ? (
                response.matchedSpecialists.map(({ doctor, reason }) => (
                  <SpecialistCard
                    key={String(doctor._id)}
                    doctor={doctor}
                    reason={reason}
                  />
                ))
              ) : (
                <motion.div
                  variants={STAGGER_ITEM}
                  className="rounded-xl border border-dashed border-line bg-page/70 px-4 py-5 text-center"
                >
                  <span
                    className="mx-auto flex size-10 items-center justify-center rounded-full bg-surface text-ink-muted"
                    aria-hidden="true"
                  >
                    <Stethoscope className="size-4.5" />
                  </span>
                  <p className="mt-2.5 text-xs leading-5 font-semibold text-ink">
                    No verified specialist listed yet
                  </p>
                  <p className="mt-1 text-[11px] leading-4 text-ink-muted">
                    {response.recommendedDepartments.length > 0
                      ? `There is no approved ${response.recommendedDepartments.map((d) => d.name).join(" or ")} specialist on HealLink right now. You can still browse the full directory.`
                      : "Browse the full directory to find an available verified specialist."}
                  </p>
                  <Link
                    href="/specialists"
                    className="mt-3 inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-line bg-card px-3 text-[11px] font-semibold text-ink transition-colors hover:border-brand/40 hover:text-brand"
                  >
                    Browse all specialists
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </motion.div>
              )}
            </motion.div>

            {response.matchedSpecialists.length > 0 ? (
              <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-4 text-ink-muted">
                <ShieldCheck
                  className="mt-0.5 size-3.5 shrink-0 text-brand"
                  aria-hidden="true"
                />
                Matched from verified HealLink specialists. Availability and
                fees are confirmed on the booking page.
              </p>
            ) : null}
          </section>
        </motion.div>
      ) : (
        <motion.div
          key="empty-panel"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="min-w-0 max-w-full rounded-2xl border border-line bg-card p-4 shadow-soft sm:p-5"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex size-9 items-center justify-center rounded-lg bg-brand-soft text-brand"
              aria-hidden="true"
            >
              <Stethoscope className="size-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-sm leading-5 font-bold text-ink">
                Matched Specialists
              </h2>
              <p className="text-[11px] leading-4 text-ink-muted">
                Appears after your first message
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-page px-2 py-1 text-[10px] leading-3 font-semibold text-ink-muted">
              <LiveDot />
              {statsLoading
                ? "Loading"
                : stats
                  ? `${stats.specialists} verified`
                  : "Live directory"}
            </span>
          </div>

          <motion.ol
            variants={STAGGER_CONTAINER}
            initial="hidden"
            animate="show"
            className="mt-4 space-y-3.5"
          >
            {[
              {
                title: "Describe your symptoms",
                body: "Share what you feel, how long it has lasted, and any triggers in the chat.",
              },
              {
                title: "Get triage & a department",
                body: "HealthLink gives initial guidance and recommends the right HealLink department.",
              },
              {
                title: "Book a verified specialist",
                body: "Matched doctors from the live directory appear here with direct booking.",
              },
            ].map((step, index) => (
              <motion.li
                key={step.title}
                variants={STAGGER_ITEM}
                className="flex gap-3"
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-line bg-page text-[11px] font-bold text-brand">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-xs leading-5 font-semibold text-ink">
                    {step.title}
                  </p>
                  <p className="break-words text-[11px] leading-4 text-ink-muted">
                    {step.body}
                  </p>
                </div>
              </motion.li>
            ))}
          </motion.ol>

          {departments.length > 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.3, ease: EASE }}
              className="mt-4 border-t border-line pt-4"
            >
              <p className="text-[11px] leading-4 font-semibold tracking-[0.4px] text-ink-muted uppercase">
                Browse departments
              </p>
              <motion.div
                variants={STAGGER_CONTAINER}
                initial="hidden"
                animate="show"
                className="mt-2 flex flex-wrap gap-1.5"
              >
                {departments.slice(0, 8).map((department) => {
                  const Icon = getDepartmentIcon(department.slug)
                  return (
                    <motion.div key={department._id} variants={STAGGER_ITEM}>
                      <Link
                        href={`/specialists?departmentId=${encodeURIComponent(department._id)}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-page px-2.5 py-1.5 text-[11px] leading-4 font-medium text-ink transition-colors hover:border-brand/45 hover:bg-brand-soft hover:text-brand"
                      >
                        <Icon className="size-3.5 text-brand" aria-hidden="true" />
                        {department.name}
                      </Link>
                    </motion.div>
                  )
                })}
              </motion.div>
            </motion.div>
          ) : null}

          <div className="mt-4 flex min-w-0 items-start gap-2 rounded-lg border border-line bg-page px-3 py-2.5">
            <ShieldCheck
              className="mt-0.5 size-3.5 shrink-0 text-brand"
              aria-hidden="true"
            />
            <p className="min-w-0 break-words text-[11px] leading-4 text-ink-muted">
              Only verified, approved specialists from the live HealLink
              directory are matched.
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* -------------------------------------------------------------------------- */
/*  Main assistant                                                            */
/* -------------------------------------------------------------------------- */

export function AiAssistant() {
  const reduceMotion = useReducedMotion()
  const [messages, setMessages] = React.useState<ChatEntry[]>([GREETING])
  const [input, setInput] = React.useState("")
  const [loading, setLoading] = React.useState(false)
  const [placeholderIndex, setPlaceholderIndex] = React.useState(0)
  const [departments, setDepartments] = React.useState<BackendDepartment[]>([])
  const [stats, setStats] = React.useState<DirectoryStats | null>(null)
  const [statsLoading, setStatsLoading] = React.useState(true)

  const scrollRef = React.useRef<HTMLDivElement>(null)
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  const loadingRef = React.useRef(false)

  const latestResponse = React.useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].response) return messages[i].response as AiChatResponse
    }
    return null
  }, [messages])

  // Live directory counts shown in the hero and the empty care panel.
  React.useEffect(() => {
    let active = true

    Promise.allSettled([
      departmentApi.list(),
      doctorApi.listPaginated({
        isVerified: true,
        isSuspended: false,
        limit: 1,
      }),
    ]).then(([departmentResult, doctorResult]) => {
      if (!active) return

      const departmentList =
        departmentResult.status === "fulfilled"
          ? departmentResult.value.filter(
              (department) => department.isActive !== false
            )
          : []

      if (departmentList.length > 0) setDepartments(departmentList)

      if (
        departmentResult.status === "fulfilled" ||
        doctorResult.status === "fulfilled"
      ) {
        setStats({
          departments: departmentList.length,
          specialists:
            doctorResult.status === "fulfilled"
              ? doctorResult.value.meta.total
              : 0,
        })
      }

      setStatsLoading(false)
    })

    return () => {
      active = false
    }
  }, [])

  // Rotate the composer placeholder while the patient is idle.
  React.useEffect(() => {
    if (input || loading) return

    const id = window.setInterval(() => {
      setPlaceholderIndex(
        (current) => (current + 1) % PLACEHOLDER_EXAMPLES.length
      )
    }, 4200)

    return () => window.clearInterval(id)
  }, [input, loading])

  React.useEffect(() => {
    const container = scrollRef.current
    if (!container) return
    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" })
  }, [messages, loading])

  const resizeTextarea = React.useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`
  }, [])

  const toHistory = React.useCallback(
    (entries: ChatEntry[]) =>
      entries
        .filter((entry) => !entry.isGreeting && !entry.error)
        .map((entry) => ({ role: entry.role, content: entry.content }))
        .slice(-10),
    []
  )

  const runAssistant = React.useCallback(
    async (historyEntries: ChatEntry[], userText: string) => {
      loadingRef.current = true
      setLoading(true)

      try {
        const data = await aiApi.chat({
          message: userText,
          history: toHistory(historyEntries),
        })

        setMessages((prev) => [
          ...prev,
          {
            id: makeId("assistant"),
            role: "assistant",
            content: data.reply,
            response: data,
          },
        ])
      } catch (error) {
        const message =
          error instanceof ApiError
            ? error.message
            : "The AI assistant could not respond right now. Please try again."

        setMessages((prev) => [
          ...prev,
          {
            id: makeId("assistant"),
            role: "assistant",
            content: message,
            error: true,
          },
        ])

        toast.error("The assistant could not respond", {
          description: message,
        })
      } finally {
        loadingRef.current = false
        setLoading(false)
      }
    },
    [toHistory]
  )

  const sendMessage = React.useCallback(
    (raw: string) => {
      const text = raw.trim()
      if (!text || loadingRef.current) return

      if (text.length > MAX_MESSAGE_LENGTH) {
        toast.error("Your message is too long", {
          description: `Please keep it under ${MAX_MESSAGE_LENGTH} characters.`,
        })
        return
      }

      const userEntry: ChatEntry = {
        id: makeId("user"),
        role: "user",
        content: text,
      }

      setMessages((prev) => [...prev, userEntry])
      setInput("")
      requestAnimationFrame(resizeTextarea)
      void runAssistant(messages, text)
    },
    [messages, resizeTextarea, runAssistant]
  )

  const retryLast = React.useCallback(() => {
    if (loadingRef.current) return

    let errorIndex = -1
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].error) {
        errorIndex = i
        break
      }
    }
    if (errorIndex === -1) return

    let userIndex = -1
    for (let i = errorIndex - 1; i >= 0; i -= 1) {
      if (messages[i].role === "user") {
        userIndex = i
        break
      }
    }
    if (userIndex === -1) return

    const userText = messages[userIndex].content
    const historyEntries = messages.slice(0, userIndex)

    setMessages(messages.slice(0, errorIndex))
    void runAssistant(historyEntries, userText)
  }, [messages, runAssistant])

  const startNewChat = React.useCallback(() => {
    if (loadingRef.current) return
    setMessages([GREETING])
    setInput("")
    requestAnimationFrame(resizeTextarea)
    toast.success("Started a new conversation", {
      description: "Describe your symptoms whenever you're ready.",
    })
  }, [resizeTextarea])

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    sendMessage(input)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault()
      sendMessage(input)
    }
  }

  const showQuickPrompts = messages.length === 1 && !loading

  return (
    <main className="relative isolate min-h-[calc(100svh-64px)] w-full max-w-full overflow-hidden bg-page py-8 sm:py-10">
      {/* Animated ambient background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(ellipse 70% 45% at 12% 0%, color-mix(in srgb, var(--hl-brand) 14%, transparent), transparent 70%), radial-gradient(ellipse 55% 40% at 96% 18%, color-mix(in srgb, var(--hl-brand) 10%, transparent), transparent 70%)",
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.04] dark:opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, var(--hl-ink) 1px, transparent 1px), linear-gradient(to bottom, var(--hl-ink) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
            maskImage:
              "radial-gradient(ellipse 70% 50% at 50% 0%, black, transparent 75%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 70% 50% at 50% 0%, black, transparent 75%)",
          }}
        />
        <motion.div
          className="absolute -top-32 -left-24 size-[420px] rounded-full bg-brand/10 blur-3xl"
          animate={
            reduceMotion
              ? undefined
              : { x: [0, 50, 0], y: [0, 30, 0], scale: [1, 1.1, 1] }
          }
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute top-48 -right-24 size-[380px] rounded-full bg-brand/10 blur-3xl"
          animate={
            reduceMotion
              ? undefined
              : { x: [0, -40, 0], y: [0, -24, 0], scale: [1, 1.08, 1] }
          }
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="mx-auto w-full max-w-[1280px] min-w-0 px-3 sm:px-6">
        {/* Page heading */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between"
        >
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/20 bg-brand-soft px-3 py-1 text-[11px] leading-4 font-semibold tracking-[0.5px] text-brand uppercase">
              <Sparkles className="size-3.5" aria-hidden="true" />
              HealLink AI
              <span className="ml-1 inline-flex items-center gap-1 text-[10px] font-medium normal-case opacity-80">
                <LiveDot />
                Live
              </span>
            </span>
            <h1 className="mt-3 font-display text-[28px] leading-9 font-bold tracking-[-0.6px] text-ink sm:text-[36px] sm:leading-11">
              AI Health{" "}
              <span className="bg-gradient-to-r from-brand via-brand to-brand/60 bg-clip-text text-transparent">
                Assistant
              </span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">
              Describe your symptoms in plain language. HealthLink offers initial
              triage guidance, recommends the right department, and matches
              verified HealLink specialists you can book.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <StatPill icon={Stethoscope} loading={statsLoading}>
                {stats ? (
                  <>
                    <AnimatedNumber value={stats.specialists} /> verified
                    specialists
                  </>
                ) : (
                  "Verified specialists"
                )}
              </StatPill>
              <StatPill icon={Building2} loading={statsLoading}>
                {stats ? (
                  <>
                    <AnimatedNumber value={stats.departments} /> care
                    departments
                  </>
                ) : (
                  "Care departments"
                )}
              </StatPill>
              <StatPill icon={ShieldCheck} loading={false}>
                Safety-checked guidance
              </StatPill>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-xs leading-4 font-medium text-ink-muted">
              <LiveDot />
              HealthLink online
            </span>
            <motion.button
              type="button"
              onClick={startNewChat}
              disabled={loading}
              whileHover={reduceMotion ? undefined : { y: -1 }}
              whileTap={reduceMotion ? undefined : { scale: 0.97 }}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-line bg-card px-3 text-xs leading-4 font-semibold text-ink transition-colors hover:border-brand/40 hover:text-brand disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus className="size-4" aria-hidden="true" />
              New chat
            </motion.button>
          </div>
        </motion.div>

        {/* Safety notice */}
        <motion.div
          role="note"
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE, delay: 0.08 }}
          className="mt-6 flex items-start gap-3 rounded-xl border border-amber-300/80 bg-amber-50 px-4 py-3.5 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100"
        >
          <span className="relative mt-0.5 flex size-5 shrink-0 items-center justify-center">
            <motion.span
              className="absolute inset-0 rounded-full bg-amber-400/30"
              animate={
                reduceMotion
                  ? undefined
                  : { scale: [1, 1.35, 1], opacity: [0.6, 0.15, 0.6] }
              }
              transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
              aria-hidden="true"
            />
            <ShieldAlert className="relative size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm leading-5 font-semibold">Safety notice</p>
            <p className="mt-0.5 break-words text-xs leading-5">
              AI recommendations are for general information only and do not
              replace professional medical advice, diagnosis, or emergency
              care. If you have chest pain, difficulty breathing, stroke
              symptoms, severe bleeding, or thoughts of self-harm, call your
              local emergency number immediately.
            </p>
          </div>
        </motion.div>

        <div className="mt-6 grid w-full max-w-full min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* Chat card */}
          <motion.section
            aria-label="HealthLink AI chat"
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE, delay: 0.12 }}
            className="flex h-[70svh] max-h-[700px] min-h-[460px] w-full max-w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-soft sm:h-[700px] sm:max-h-none"
          >
            <header className="flex min-w-0 items-center justify-between gap-2 border-b border-line px-3.5 py-3 sm:gap-3 sm:px-5 sm:py-3.5">
              <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                <span className="relative flex size-9 shrink-0 items-center justify-center sm:size-10">
                  <motion.span
                    className="absolute inset-0 rounded-full bg-brand/25 blur-md"
                    animate={
                      reduceMotion
                        ? undefined
                        : { opacity: [0.35, 0.8, 0.35], scale: [0.9, 1.08, 0.9] }
                    }
                    transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
                    aria-hidden="true"
                  />
                  <span
                    className="relative flex size-9 items-center justify-center rounded-full bg-brand text-white sm:size-10 dark:text-[#04201f]"
                    aria-hidden="true"
                  >
                    <Bot className="size-4.5 sm:size-5" />
                  </span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-sm leading-5 font-bold text-ink">
                    HealthLink AI
                  </p>
                  <p className="break-words text-[10px] leading-4 text-ink-muted sm:text-[11px]">
                    Symptom triage · Department guidance · Specialist matching
                  </p>
                </div>
              </div>
              <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] leading-4 font-semibold text-emerald-700 sm:inline-flex dark:bg-emerald-950/40 dark:text-emerald-300">
                <LiveDot />
                Online
              </span>
            </header>

            <div
              ref={scrollRef}
              className="min-w-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto px-3 py-4 sm:space-y-5 sm:px-5 sm:py-5"
              aria-live="polite"
              aria-busy={loading}
            >
              {messages.map((entry) => (
                <MessageBubble
                  key={entry.id}
                  entry={entry}
                  onRetry={retryLast}
                />
              ))}

              {showQuickPrompts ? (
                <QuickPrompts onPick={sendMessage} disabled={loading} />
              ) : null}

              <AnimatePresence mode="wait" initial={false}>
                {loading ? <TypingIndicator key="typing" /> : null}
              </AnimatePresence>
            </div>

            <footer className="min-w-0 border-t border-line bg-page/60 p-3 sm:p-4">
              <form
                onSubmit={handleSubmit}
                className="min-w-0 rounded-xl border border-line bg-card p-2 transition-colors focus-within:border-brand/60 focus-within:ring-2 focus-within:ring-brand/15"
              >
                <label htmlFor="ai-assistant-input" className="sr-only">
                  Describe your symptoms or ask a health question
                </label>
                <textarea
                  id="ai-assistant-input"
                  ref={textareaRef}
                  value={input}
                  onChange={(event) => {
                    setInput(event.target.value)
                    resizeTextarea()
                  }}
                  onKeyDown={handleKeyDown}
                  rows={1}
                  maxLength={MAX_MESSAGE_LENGTH}
                  disabled={loading}
                  placeholder={PLACEHOLDER_EXAMPLES[placeholderIndex]}
                  className="block max-h-[140px] min-h-[44px] w-full resize-none bg-transparent px-2 py-1.5 text-sm leading-6 text-ink outline-none placeholder:text-ink-muted/70 disabled:opacity-60"
                />
                <div className="mt-1 flex min-w-0 flex-wrap items-center justify-between gap-2 px-1">
                  <p className="min-w-0 text-[10px] leading-4 text-ink-muted sm:text-[11px]">
                    <span className="sm:hidden">Enter to send</span>
                    <span className="hidden sm:inline">
                      Enter to send · Shift + Enter for a new line
                    </span>
                  </p>
                  <motion.button
                    type="submit"
                    disabled={!input.trim() || loading}
                    whileHover={
                      reduceMotion || !input.trim() || loading
                        ? undefined
                        : { y: -1 }
                    }
                    whileTap={
                      reduceMotion || !input.trim() || loading
                        ? undefined
                        : { scale: 0.97 }
                    }
                    className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-brand px-3.5 text-xs leading-4 font-semibold tracking-[0.2px] text-white transition-colors outline-none hover:bg-brand-strong focus-visible:ring-2 focus-visible:ring-brand/45 focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#04201f]"
                  >
                    {loading ? (
                      <LoaderCircle
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Send className="size-4" aria-hidden="true" />
                    )}
                    Ask AI
                  </motion.button>
                </div>
              </form>
              <p className="mt-2.5 text-center text-[11px] leading-4 text-ink-muted">
                HealthLink can make mistakes. Always confirm with a licensed
                clinician. In an emergency, call your local emergency number.
              </p>
            </footer>
          </motion.section>

          {/* Right-side care panel */}
          <motion.aside
            aria-label="Recommended care and matched specialists"
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE, delay: 0.2 }}
            className="w-full max-w-full min-w-0"
          >
            <CarePanel
              response={latestResponse}
              loading={loading}
              departments={departments}
              stats={stats}
              statsLoading={statsLoading}
            />
          </motion.aside>
        </div>
      </div>
    </main>
  )
}
