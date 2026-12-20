"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion } from "motion/react"
import {
  AlertCircle,
  LoaderCircle,
  X,
  type LucideIcon,
} from "lucide-react"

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
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg font-semibold tracking-[0.1px] whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand/45 disabled:cursor-not-allowed disabled:opacity-60"

const BTN_VARIANTS: Record<BtnVariant, string> = {
  primary: "bg-brand text-white hover:bg-brand-strong",
  outline: "border border-line bg-white text-ink hover:bg-surface",
  soft: "bg-brand-soft/60 text-brand hover:bg-brand-soft",
  ghost: "text-ink-muted hover:bg-surface hover:text-ink",
  danger:
    "bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500/40",
  dangerSoft:
    "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 focus-visible:ring-red-500/40",
}

const BTN_SIZES: Record<BtnSize, string> = {
  md: "h-10 px-4 text-sm",
  sm: "h-8 px-3 text-xs",
  icon: "size-10",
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
  "h-11 w-full rounded-lg border border-line bg-white px-3.5 text-sm text-ink transition-[border-color,box-shadow] outline-none placeholder:text-ink-muted/55 hover:border-ink-muted/40 focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:cursor-not-allowed disabled:bg-surface disabled:text-ink-muted disabled:opacity-80 aria-invalid:border-red-500 aria-invalid:focus:ring-red-500/15"

export const textareaClass =
  "w-full resize-y rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm leading-6 text-ink transition-[border-color,box-shadow] outline-none placeholder:text-ink-muted/55 hover:border-ink-muted/40 focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:cursor-not-allowed disabled:bg-surface aria-invalid:border-red-500 aria-invalid:focus:ring-red-500/15"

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
        "flex items-start gap-1.5 text-xs leading-4 text-red-600",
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
        "relative inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand text-xs font-semibold text-white ring-1 ring-line/60",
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
  amber: "border-amber-200 bg-amber-50 text-amber-800",
  emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
  sky: "border-sky-200 bg-sky-50 text-sky-700",
  brand: "border-brand/20 bg-brand-soft/50 text-brand",
  rose: "border-red-200 bg-red-50 text-red-700",
  slate: "border-line bg-surface text-ink-muted",
}

const STATUS_TONE: Record<string, BadgeTone> = {
  Pending: "amber",
  Unpaid: "amber",
  Confirmed: "emerald",
  Approved: "emerald",
  Active: "emerald",
  Paid: "emerald",
  Open: "emerald",
  "In-Progress": "sky",
  Completed: "brand",
  Cancelled: "rose",
  Rejected: "rose",
  Suspended: "rose",
  Failed: "rose",
  Refunded: "slate",
  Full: "slate",
  Inactive: "slate",
}

export function StatusBadge({
  status,
  label,
  tone,
  dot = true,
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
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] leading-4 font-semibold whitespace-nowrap",
        TONE_CLASS[resolved],
        className
      )}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className="size-1.5 rounded-full bg-current"
        />
      ) : null}
      {label ?? status}
    </span>
  )
}

const ROLE_CLASS: Record<string, string> = {
  Patient: "border-brand/20 bg-brand-soft/50 text-brand",
  Doctor: "border-[#e8c9b8] bg-[#f8ebe3] text-terracotta",
  Admin: "border-ink/15 bg-ink text-white",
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
        "inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[11px] leading-4 font-semibold",
        ROLE_CLASS[role] ?? ROLE_CLASS.Patient,
        className
      )}
    >
      {role}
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
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: DASH_EASE, delay }}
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
        <h1 className="mt-1 font-display text-[26px] leading-[1.15] font-semibold tracking-[-0.7px] text-ink sm:text-[30px]">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">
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
        "rounded-2xl border border-line/70 bg-white shadow-[0_1px_2px_rgba(24,28,29,0.04)]",
        className
      )}
    >
      {title || action ? (
        <header
          className={cn(
            "flex flex-wrap items-center justify-between gap-3 border-b border-line/60 px-5 py-4 sm:px-6",
            headerClassName
          )}
        >
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 font-display text-[15px] leading-5 font-semibold tracking-[-0.2px] text-ink">
              {Icon ? (
                <Icon className="size-4 shrink-0 text-brand" aria-hidden="true" />
              ) : null}
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-xs leading-4 text-ink-muted">
                {description}
              </p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </header>
      ) : null}
      <div className={cn("p-5 sm:p-6", contentClassName)}>{children}</div>
    </section>
  )
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "brand",
  delay = 0,
}: {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  icon: LucideIcon
  tone?: "brand" | "terracotta" | "emerald" | "amber" | "sky"
  delay?: number
}) {
  const toneClass: Record<string, string> = {
    brand: "bg-brand-soft/60 text-brand",
    terracotta: "bg-[#f6e7dd] text-terracotta",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    sky: "bg-sky-50 text-sky-700",
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: DASH_EASE, delay }}
      className="rounded-2xl border border-line/70 bg-white p-5 shadow-[0_1px_2px_rgba(24,28,29,0.04)]"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] leading-4 font-medium text-ink-muted">
          {label}
        </p>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl",
            toneClass[tone]
          )}
        >
          <Icon className="size-[18px]" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 font-display text-[28px] leading-none font-semibold tracking-[-0.8px] text-ink">
        {value}
      </p>
      {hint ? (
        <p className="mt-2.5 text-xs leading-4 text-ink-muted">{hint}</p>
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
      <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-soft/60 text-brand">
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
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft/50 text-brand">
          <Icon className="size-4" aria-hidden="true" />
        </span>
      ) : null}
      <div className="min-w-0">
        <p className="text-[11px] leading-4 font-semibold tracking-[0.08em] text-ink-muted/80 uppercase">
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
        "flex min-w-0 items-center gap-3 rounded-xl border border-line/70 bg-surface/60 px-3.5 py-3",
        className
      )}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-brand ring-1 ring-line/60">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-[10.5px] leading-3.5 font-semibold tracking-[0.1em] text-ink-muted/80 uppercase">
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
              "relative z-10 flex max-h-[calc(100svh-1.5rem)] w-full flex-col overflow-hidden rounded-t-2xl border border-line/70 bg-white shadow-[0_30px_80px_-24px_rgba(24,28,29,0.45)] outline-none sm:rounded-2xl",
              size === "sm"
                ? "sm:max-w-md"
                : size === "lg"
                  ? "sm:max-w-2xl"
                  : "sm:max-w-lg"
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b border-line/60 px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="font-display text-lg leading-6 font-semibold tracking-[-0.3px] text-ink"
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
                className="-mr-1 inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors outline-none hover:bg-surface hover:text-ink focus-visible:ring-2 focus-visible:ring-brand/40"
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
              <div className="flex flex-col-reverse gap-2 border-t border-line/60 bg-surface/50 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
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
