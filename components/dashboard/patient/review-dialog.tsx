"use client"

import * as React from "react"
import { LoaderCircle, Star } from "lucide-react"

import {
  FieldError,
  Modal,
  buttonClass,
  labelClass,
  textareaClass,
} from "@/components/dashboard/ui"
import type { PatientAppointment } from "@/lib/dashboard-data"
import { cn } from "@/lib/utils"

const MAX_COMMENT_LENGTH = 1000

const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very good",
  5: "Excellent",
}

type SubmitResult = { ok: true } | { ok: false; error: string }

export function ReviewDialog({
  appointment,
  onClose,
  onSubmit,
}: {
  appointment: PatientAppointment | null
  onClose: () => void
  onSubmit: (
    id: string,
    payload: { rating: number; comment?: string }
  ) => Promise<SubmitResult>
}) {
  if (!appointment) return null

  return (
    <ReviewDialogForm
      key={appointment.id}
      appointment={appointment}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  )
}

function ReviewDialogForm({
  appointment,
  onClose,
  onSubmit,
}: {
  appointment: PatientAppointment
  onClose: () => void
  onSubmit: (
    id: string,
    payload: { rating: number; comment?: string }
  ) => Promise<SubmitResult>
}) {
  const [rating, setRating] = React.useState(0)
  const [hovered, setHovered] = React.useState(0)
  const [comment, setComment] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)

  const preview = hovered || rating

  async function handleSubmit() {
    if (busy) return

    if (rating < 1) {
      setError("Select a star rating from 1 to 5.")
      return
    }

    const trimmed = comment.trim()
    if (trimmed.length > MAX_COMMENT_LENGTH) {
      setError(`Review cannot exceed ${MAX_COMMENT_LENGTH} characters.`)
      return
    }

    setBusy(true)
    setError(null)

    const result = await onSubmit(appointment.id, {
      rating,
      ...(trimmed ? { comment: trimmed } : {}),
    })

    setBusy(false)

    if (!result.ok) {
      setError(result.error)
      return
    }

    onClose()
  }

  return (
    <Modal
      open
      onClose={() => {
        if (!busy) onClose()
      }}
      title="Rate your consultation"
      description={`How was your visit with ${appointment.doctorName}?`}
      size="sm"
      closeOnBackdrop={!busy}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className={buttonClass("outline")}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={busy}
            className={buttonClass("primary")}
          >
            {busy ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <Star className="size-3.5" aria-hidden="true" />
            )}
            {busy ? "Submitting…" : "Submit Rating"}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex items-center gap-3 rounded-lg border border-line bg-page px-3.5 py-3">
          <span
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white dark:text-[#04201f]"
            aria-hidden="true"
          >
            {appointment.doctorName
              .replace(/^(dr|prof|mr|mrs|ms|md)\.?\s+/i, "")
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0]?.toUpperCase() ?? "")
              .join("") || "DR"}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm leading-5 font-semibold text-ink">
              {appointment.doctorName}
            </p>
            <p className="truncate text-xs leading-4 text-ink-muted">
              {appointment.doctorSpecialty || appointment.departmentName}
              {appointment.appointmentCode
                ? ` · ${appointment.appointmentCode}`
                : ""}
            </p>
          </div>
        </div>

        <div>
          <p className={labelClass} id="review-rating-label">
            Your rating
          </p>
          <div
            role="radiogroup"
            aria-labelledby="review-rating-label"
            className="mt-2 flex items-center gap-1.5"
            onMouseLeave={() => setHovered(0)}
          >
            {[1, 2, 3, 4, 5].map((value) => {
              const active = value <= preview
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={rating === value}
                  aria-label={`${value} star${value === 1 ? "" : "s"}${
                    RATING_LABELS[value] ? ` — ${RATING_LABELS[value]}` : ""
                  }`}
                  disabled={busy}
                  onMouseEnter={() => setHovered(value)}
                  onFocus={() => setHovered(value)}
                  onBlur={() => setHovered(0)}
                  onClick={() => {
                    setRating(value)
                    setError(null)
                  }}
                  className="inline-flex size-9 cursor-pointer items-center justify-center rounded-md transition-transform outline-none hover:scale-110 focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Star
                    className={cn(
                      "size-7 transition-colors",
                      active
                        ? "fill-amber-400 text-amber-400"
                        : "fill-transparent text-ink-muted/45"
                    )}
                    aria-hidden="true"
                  />
                </button>
              )
            })}
            <span className="ml-1.5 text-xs leading-4 font-semibold text-ink-muted">
              {preview > 0 ? RATING_LABELS[preview] : "Select stars"}
            </span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="review-comment" className={labelClass}>
              Share a few words{" "}
              <span className="font-normal text-ink-muted">(optional)</span>
            </label>
            <span className="text-[11px] leading-4 text-ink-muted tabular-nums">
              {comment.length}/{MAX_COMMENT_LENGTH}
            </span>
          </div>
          <textarea
            id="review-comment"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            disabled={busy}
            rows={4}
            maxLength={MAX_COMMENT_LENGTH}
            placeholder="Tell other patients about your experience with this specialist…"
            className={cn(textareaClass, "mt-1.5")}
          />
        </div>

        {error ? <FieldError>{error}</FieldError> : null}

        <p className="text-[11px] leading-4 text-ink-muted">
          Your rating is shown on this specialist&apos;s profile and helps
          top-rated doctors get featured on the HealLink homepage. You can
          submit one rating per completed consultation.
        </p>
      </div>
    </Modal>
  )
}
