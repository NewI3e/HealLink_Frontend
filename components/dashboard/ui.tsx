"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion } from "motion/react"
import { AlertCircle, LoaderCircle, X, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { getInitials } from "@/lib/dashboard-data"

export const DASH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

/* -------------------------------------------------------------------------- */
/*  Buttons & form controls                                                    */
/* -------------------------------------------------------------------------- */

export type BtnVariant =
  | "primary"
  | "outline"
  | "soft"
  | "ghost"
  | "danger"
  | "dangerSoft"
export type BtnSize = "md" | "sm" | "icon" | "smIcon"

const BTN_BASE =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md font-semibold tracking-[0.2px] whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/45 focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:opacity-60"

const BTN_VARIANTS: Record<BtnVariant, string> = {
  primary:
    "bg-brand text-white hover:bg-brand-strong dark:text-[#04201f]",
  outline: "border border-line bg-card text-ink hover:bg-surface",
  soft: "bg-brand-soft text-brand hover:bg-brand-soft/80",
  ghost: "text-ink-muted hover:bg-surface hover:text-ink",
  danger:
    "border border-[#ba1a1a] bg-card text-[#ba1a1a] hover:bg-[#fef2f2] dark:hover:bg-red-950/30",
  dangerSoft:
    "border border-[#ba1a1a] bg-card text-[#ba1a1a] hover:bg-[#fef2f2] dark:hover:bg-red-950/30 focus-visible:ring-red-500/40",
}

const BTN_SIZES: Record<BtnSize, string> = {
  md: "h-9 px-4 text-xs leading-4",
  sm: "h-7 px-3 text-[11px] leading-4",
  icon: "size-9",
  smIcon: "size-8",
}

export function buttonClass(
  variant: BtnVariant = "primary",
  size: BtnSize = "md",
  className?: string
) {
  return cn(BTN_BASE, BTN_VARIANTS[variant], BTN_SIZES[size], className)
}

export const inputClass =
  "h-[39px] w-full rounded-md border border-line bg-page px-3 text-sm leading-[21px] text-ink transition-[border-color,box-shadow] outline-none placeholder:text-ink-muted/55 hover:border-ink-muted/40 focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:cursor-not-allowed disabled:bg-surface disabled:text-ink-muted disabled:opacity-80 aria-invalid:border-[#ba1a1a] aria-invalid:focus:ring-red-500/15"

export const textareaClass =
  "w-full resize-y rounded-md border border-line bg-page px-3 py-2.5 text-sm leading-[21px] text-ink transition-[border-color,box-shadow] outline-none placeholder:text-ink-muted/55 hover:border-ink-muted/40 focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:cursor-not-allowed disabled:bg-surface disabled:text-ink-muted aria-invalid:border-[#ba1a1a] aria-invalid:focus:ring-red-500/15"

export const labelClass =
  "text-xs leading-4 font-semibold tracking-[0.2px] text-ink"

/** Small inline validation message used by dashboard forms. */
export function FieldError({
  id,
  children,
  className,
}: {
  id?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <p
      id={id}
      role="alert"
      className={cn(
        "flex items-start gap-1.5 text-xs leading-4 text-[#ba1a1a]",
        className
      )}
    >
      <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

/* -------------------------------------------------------------------------- */
/*  Avatars & badges                                                          */
/* -------------------------------------------------------------------------- */

export function InitialsAvatar({
  name,
  image,
  className,
  textClassName,
}: {
  name: string
  image?: string | null
  className?: string
  textClassName?: string
}) {
  return (
    <span
      className={cn(
        "relative inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand text-xs font-semibold text-white ring-1 ring-line/60 dark:text-[#04201f]",
        className
      )}
    >
      <span aria-hidden="true" className={textClassName}>
        {getInitials(name) || "HL"}
      </span>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element -- profile photos can live on ImgBB or the local backend origin
        <img
          src={image}
          alt=""
          loading="lazy"
          className="absolute inset-0 size-full object-cover"
        />
      ) : null}
    </span>
  )
}

type BadgeTone = "amber" | "emerald" | "sky" | "brand" | "rose" | "slate"

const TONE_CLASS: Record<BadgeTone, string> = {
  amber:
    "bg-[#fef3c7] text-[#78350f] dark:bg-amber-950/60 dark:text-amber-200",
  emerald:
    "bg-[#dcfce7] text-[#14532d] dark:bg-emerald-950/60 dark:text-emerald-200",
  sky: "bg-[#e0f2fe] text-[#0c4a6e] dark:bg-sky-950/60 dark:text-sky-200",
  brand: "bg-brand-soft text-brand",
  rose: "bg-[#fee2e2] text-[#991b1b] dark:bg-red-950/60 dark:text-red-200",
  slate: "bg-surface text-ink-muted",
}

const STATUS_TONE: Record<string, BadgeTone> = {
  Pending: "amber",
  "Pending Review": "amber",
  Unpaid: "amber",
  Confirmed: "emerald",
  Approved: "emerald",
  Active: "emerald",
  Paid: "emerald",
  Open: "emerald",
  Booked: "sky",
  "In-Progress": "sky",
  Completed: "brand",
  Cancelled: "rose",
  Rejected: "rose",
  Suspended: "rose",
  Failed: "rose",
  Refunded: "slate",
  Full: "slate",
  Locked: "slate",
  Inactive: "slate",
}

export function StatusBadge({
  status,
  label,
  tone,
  dot = false,
  className,
}: {
  status: string
  label?: string
  tone?: BadgeTone
  dot?: boolean
  className?: string
}) {
  const resolved = tone ?? STATUS_TONE[status] ?? "slate"

  return (
    <span
      className={cn(
        "inline-flex h-[22px] shrink-0 items-center justify-center gap-1.5 rounded-full px-[10px] text-[11px] leading-4 font-semibold tracking-[0.3px] whitespace-nowrap",
        TONE_CLASS[resolved],
        className
      )}
    >
      {dot ? (
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      ) : null}
      {label ?? status}
    </span>
  )
}

const ROLE_CLASS: Record<string, string> = {
  Patient: "bg-[#ebeeee] text-ink dark:bg-surface dark:text-ink",
  Doctor: "bg-brand-soft text-brand",
  Operator: "bg-brand-soft text-brand",
  Specialist: "bg-brand-soft text-brand",
  Admin: "bg-brand-soft text-brand",
}

export function RoleBadge({
  role,
  className,
}: {
  role: string
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex h-[20px] shrink-0 items-center justify-center rounded-full px-[10px] text-[11px] leading-4 font-semibold tracking-[0.2px] whitespace-nowrap",
        ROLE_CLASS[role] ?? ROLE_CLASS.Patient,
        className
      )}
    >
      {role === "Doctor" ? "Specialist" : role}
    </span>
  )
}

/* -------------------------------------------------------------------------- */
/*  Layout primitives                                                          */
/* -------------------------------------------------------------------------- */

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode
  delay?: number
  className?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, ease: DASH_EASE, delay }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string
  title: React.ReactNode
  description?: string
  actions?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="text-[11px] font-semibold tracking-[0.16em] text-brand uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="mt-1 font-display text-[24px] leading-[30px] font-bold tracking-[-0.25px] text-ink">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-2xl text-sm leading-5 text-ink-muted">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      ) : null}
    </div>
  )
}

/** Section heading used above tables and standalone cards (Figma H2). */
export function SectionTitle({
  title,
  description,
  action,
  className,
  id,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  className?: string
  id?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="min-w-0">
        <h2
          id={id}
          className="font-display text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink"
        >
          {title}
        </h2>
        {description ? (
          <p className="mt-0.5 text-xs leading-[18px] text-ink-muted">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}

export function Panel({
  title,
  description,
  icon: Icon,
  action,
  children,
  className,
  headerClassName,
  contentClassName,
}: {
  title?: React.ReactNode
  description?: string
  icon?: LucideIcon
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  headerClassName?: string
  contentClassName?: string
}) {
  return (
    <section
      className={cn(
        "rounded-lg border border-line bg-card",
        className
      )}
    >
      {title || action ? (
        <header
          className={cn(
            "flex flex-wrap items-center justify-between gap-3 px-5 py-4",
            Boolean(children) && "border-b border-line",
            headerClassName
          )}
        >
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 font-display text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink">
              {Icon ? (
                <Icon className="size-4 shrink-0 text-brand" aria-hidden="true" />
              ) : null}
              {title}
            </h2>
            {description ? (
              <p className="mt-0.5 text-xs leading-[18px] text-ink-muted">
                {description}
              </p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </header>
      ) : null}
      <div className={cn("p-5", contentClassName)}>{children}</div>
    </section>
  )
}

export function StatCard({
  label,
  value,
  hint,
  hintClassName,
  icon: Icon,
  tone = "brand",
  delay = 0,
}: {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  hintClassName?: string
  icon: LucideIcon
  tone?: "brand" | "terracotta" | "emerald" | "amber" | "sky" | "rating"
  delay?: number
}) {
  const toneClass: Record<string, string> = {
    brand: "text-brand",
    terracotta: "text-terracotta",
    emerald: "text-[#15803d] dark:text-emerald-400",
    amber: "text-rating",
    sky: "text-sky-700 dark:text-sky-400",
    rating: "text-rating",
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, ease: DASH_EASE, delay }}
      className="flex min-h-[134px] flex-col rounded-lg border border-line bg-card p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted">
          {label}
        </p>
        <Icon
          className={cn("size-5 shrink-0", toneClass[tone])}
          aria-hidden="true"
        />
      </div>
      <p className="mt-[15px] font-display text-[32px] leading-[38px] font-bold tracking-[-0.4px] text-ink">
        {value}
      </p>
      {hint ? (
        <p
          className={cn(
            "mt-auto pt-2 text-xs leading-[18px] text-ink-muted",
            hintClassName
          )}
        >
          {hint}
        </p>
      ) : null}
    </motion.div>
  )
}

export function ProgressBar({
  value,
  className,
  barClassName,
  delay = 0,
  label,
}: {
  value: number
  className?: string
  barClassName?: string
  delay?: number
  label?: string
}) {
  const clamped = Math.min(100, Math.max(0, value))

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-surface",
        className
      )}
    >
      <motion.span
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.8, ease: DASH_EASE, delay }}
        className={cn("block h-full rounded-full bg-brand", barClassName)}
      />
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-4 py-10 text-center",
        className
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-lg bg-brand-soft text-brand">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <h3 className="mt-3.5 font-display text-base font-semibold tracking-[-0.2px] text-ink">
        {title}
      </h3>
      {description ? (
        <p className="mt-1 max-w-sm text-[13px] leading-5 text-ink-muted">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function InfoRow({
  icon: Icon,
  label,
  children,
  className,
}: {
  icon?: LucideIcon
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex items-start gap-3", className)}>
      {Icon ? (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand">
          <Icon className="size-4" aria-hidden="true" />
        </span>
      ) : null}
      <div className="min-w-0">
        <p className="text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink-muted">
          {label}
        </p>
        <div className="mt-0.5 text-sm leading-5 font-medium text-ink">
          {children}
        </div>
      </div>
    </div>
  )
}

export function DetailTile({
  icon: Icon,
  label,
  value,
  className,
}: {
  icon: LucideIcon
  label: string
  value: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-3 rounded-md border border-line bg-page px-3.5 py-3",
        className
      )}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-card text-brand ring-1 ring-line">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink-muted">
          {label}
        </p>
        <p className="mt-0.5 truncate text-[13px] leading-5 font-semibold text-ink">
          {value}
        </p>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Modal & confirmation dialog                                                */
/* -------------------------------------------------------------------------- */

const MODAL_OVERLAY = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
}

const MODAL_PANEL = {
  hidden: { opacity: 0, y: 28, scale: 0.98 },
  visible: { opacity: 1, y: 0, scale: 1 },
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  closeOnBackdrop = true,
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: React.ReactNode
  footer?: React.ReactNode
  size?: "sm" | "md" | "lg"
  closeOnBackdrop?: boolean
}) {
  const titleId = React.useId()
  const descriptionId = React.useId()
  const panelRef = React.useRef<HTMLDivElement>(null)
  const onCloseRef = React.useRef(onClose)

  React.useEffect(() => {
    onCloseRef.current = onClose
  })

  React.useEffect(() => {
    if (!open) return

    const previouslyFocused = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    panelRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault()
        onCloseRef.current()
        return
      }

      if (event.key !== "Tab") return

      const panel = panelRef.current
      if (!panel) return

      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.offsetParent !== null)

      if (focusable.length === 0) {
        event.preventDefault()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement

      if (
        event.shiftKey &&
        (active === first || active === panel || !panel.contains(active))
      ) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener("keydown", handleKeyDown)

    return () => {
      document.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [open])

  if (typeof document === "undefined") return null

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          key="dashboard-modal"
          initial="hidden"
          animate="visible"
          exit="hidden"
          transition={{ duration: 0.24, ease: DASH_EASE }}
          className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6"
        >
          <motion.div
            aria-hidden="true"
            variants={MODAL_OVERLAY}
            className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
            onClick={closeOnBackdrop ? () => onCloseRef.current() : undefined}
          />
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            variants={MODAL_PANEL}
            className={cn(
              "relative z-10 flex max-h-[calc(100svh-1.5rem)] w-full flex-col overflow-hidden rounded-t-lg border border-line bg-card shadow-[0_30px_80px_-24px_rgba(24,28,29,0.45)] outline-none sm:rounded-lg",
              size === "sm"
                ? "sm:max-w-md"
                : size === "lg"
                  ? "sm:max-w-2xl"
                  : "sm:max-w-lg"
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="font-display text-lg leading-6 font-semibold tracking-[-0.1px] text-ink"
                >
                  {title}
                </h2>
                {description ? (
                  <p
                    id={descriptionId}
                    className="mt-1 text-[13px] leading-5 text-ink-muted"
                  >
                    {description}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => onCloseRef.current()}
                aria-label="Close dialog"
                className="-mr-1 inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors outline-none hover:bg-surface hover:text-ink focus-visible:ring-2 focus-visible:ring-brand/40"
              >
                <X className="size-[18px]" aria-hidden="true" />
              </button>
            </div>

            {children ? (
              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
                {children}
              </div>
            ) : null}

            {footer ? (
              <div className="flex flex-col-reverse gap-2 border-t border-line bg-page px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                {footer}
              </div>
            ) : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body
  )
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger",
  busy = false,
}: {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: "danger" | "primary"
  busy?: boolean
}) {
  function handleClose() {
    if (busy) return
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={title}
      description={description}
      size="sm"
      closeOnBackdrop={!busy}
      footer={
        <>
          <button
            type="button"
            onClick={handleClose}
            disabled={busy}
            className={buttonClass("outline")}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={buttonClass(tone === "danger" ? "danger" : "primary")}
          >
            {busy ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            ) : null}
            {confirmLabel}
          </button>
        </>
      }
    />
  )
}
