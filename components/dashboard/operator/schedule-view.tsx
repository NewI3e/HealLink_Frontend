"use client"

import * as React from "react"
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  CalendarPlus,
  Check,
  DollarSign,
  Pencil,
  Plus,
  Trash2,
  Video,
} from "lucide-react"
import { toast } from "sonner"

import { useAuth } from "@/components/auth-provider"
import { TextField } from "@/components/auth/text-field"
import {
  DEMO_TODAY_ISO,
  getRelativeDayLabel,
  useDashboardStore,
  type SlotActionResult,
} from "@/components/dashboard/dashboard-store"
import {
  ConfirmDialog,
  EmptyState,
  Modal,
  PageHeader,
  Reveal,
  StatusBadge,
  buttonClass,
} from "@/components/dashboard/ui"
import {
  formatDate,
  formatMoney,
  formatTimeRange,
  formatWeekdayLong,
  OPERATOR_PRACTICE,
  sortScheduleSlots,
  type ConsultationMode,
  type ScheduleSlot,
  type SlotInput,
} from "@/lib/dashboard-data"
import { cn } from "@/lib/utils"

type DialogState =
  | { type: "create" }
  | { type: "edit"; slot: ScheduleSlot }
  | null

const EMPTY_SLOT: SlotInput = {
  date: "2026-12-22",
  start: "09:00",
  end: "11:00",
  mode: "In-Person",
  fee: OPERATOR_PRACTICE.baseFee,
}

function SlotForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: SlotInput
  submitLabel: string
  onSubmit: (input: SlotInput) => SlotActionResult
  onCancel: () => void
}) {
  const [date, setDate] = React.useState(initial.date)
  const [start, setStart] = React.useState(initial.start)
  const [end, setEnd] = React.useState(initial.end)
  const [fee, setFee] = React.useState(String(initial.fee))
  const [mode, setMode] = React.useState<ConsultationMode>(initial.mode)
  const [formError, setFormError] = React.useState<string | null>(null)

  function clearError() {
    setFormError(null)
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const parsedFee = fee.trim() === "" ? Number.NaN : Number(fee)
    const roundedFee =
      Number.isFinite(parsedFee) && parsedFee > 0
        ? Math.round(parsedFee * 100) / 100
        : Number.NaN

    const result = onSubmit({
      date,
      start,
      end,
      mode,
      fee: roundedFee,
    })

    if (!result.ok) setFormError(result.error)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-[13px] leading-5 text-red-700"
        >
          <AlertCircle
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{formError}</span>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="slot-date"
          label="Date"
          type="date"
          value={date}
          min={DEMO_TODAY_ISO}
          onChange={(event) => {
            setDate(event.target.value)
            clearError()
          }}
        />

        <div className="flex flex-col gap-1.5">
          <span
            id="slot-mode-label"
            className="text-[13px] leading-4 font-semibold tracking-[0.1px] text-ink"
          >
            Consultation mode
          </span>
          <div
            role="radiogroup"
            aria-labelledby="slot-mode-label"
            className="grid grid-cols-2 gap-2"
          >
            {(["In-Person", "Online"] as const).map((option) => {
              const selected = mode === option
              const OptionIcon = option === "Online" ? Video : Building2

              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setMode(option)
                    clearError()
                  }}
                  className={cn(
                    "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-base font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40 sm:text-sm",
                    selected
                      ? "border-brand bg-brand-soft/45 text-brand ring-1 ring-brand/25"
                      : "border-line bg-white text-ink-muted hover:bg-surface hover:text-ink"
                  )}
                >
                  <OptionIcon className="size-4" aria-hidden="true" />
                  {option}
                </button>
              )
            })}
          </div>
          <p className="text-xs leading-4 text-ink-muted">
            In-person visits happen at {OPERATOR_PRACTICE.clinic}.
          </p>
        </div>

        <TextField
          id="slot-start"
          label="Start time"
          type="time"
          value={start}
          onChange={(event) => {
            setStart(event.target.value)
            clearError()
          }}
        />
        <TextField
          id="slot-end"
          label="End time"
          type="time"
          value={end}
          onChange={(event) => {
            setEnd(event.target.value)
            clearError()
          }}
        />
        <TextField
          id="slot-fee"
          label="Consultation fee (USD)"
          type="number"
          inputMode="decimal"
          min={1}
          max={2000}
          step={1}
          value={fee}
          icon={DollarSign}
          placeholder="65"
          onChange={(event) => {
            setFee(event.target.value)
            clearError()
          }}
          hint="Charged to the patient when they confirm a booking inside this window."
        />
      </div>

      <div className="rounded-xl border border-line/70 bg-surface/60 px-3.5 py-3 text-xs leading-5 text-ink-muted">
        <span className="font-semibold text-ink">Overlap protection:</span> two
        windows on the same date can never share time. Slot ID, doctor ID and
        clinic affiliation are attached from your signed-in session.
      </div>

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} className={buttonClass("outline")}>
          Cancel
        </button>
        <button type="submit" className={buttonClass("primary")}>
          <Check className="size-4" aria-hidden="true" />
          {submitLabel}
        </button>
      </div>
    </form>
  )
}

export function OperatorScheduleView() {
  const { user } = useAuth()
  const { slots, createSlot, updateSlot, removeSlot } = useDashboardStore()

  const [dialog, setDialog] = React.useState<DialogState>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<ScheduleSlot | null>(
    null
  )

  const sorted = sortScheduleSlots(slots)
  const groups = new Map<string, ScheduleSlot[]>()

  for (const slot of sorted) {
    const list = groups.get(slot.date) ?? []
    list.push(slot)
    groups.set(slot.date, list)
  }

  const openCount = slots.filter((slot) => slot.status === "Open").length
  const fullCount = slots.filter((slot) => slot.status === "Full").length

  function handleSubmit(input: SlotInput): SlotActionResult {
    if (dialog?.type === "edit") {
      const result = updateSlot(dialog.slot.id, input)

      if (!result.ok) {
        toast.error("Slot not saved", { description: result.error })
        return result
      }

      toast.success("Slot updated", {
        description: `${formatDate(input.date, { weekday: true, year: false })} · ${formatTimeRange(input.start, input.end)} is live on your schedule.`,
      })
      setDialog(null)
      return result
    }

    const result = createSlot(input)

    if (!result.ok) {
      toast.error("Slot not created", { description: result.error })
      return result
    }

    toast.success("Slot published", {
      description: `Patients can now book ${formatDate(input.date, { weekday: true, year: false })} · ${formatTimeRange(input.start, input.end)}.`,
    })
    setDialog(null)
    return result
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return

    const summary = `${formatDate(deleteTarget.date, { weekday: true, year: false })} · ${formatTimeRange(deleteTarget.start, deleteTarget.end)}`

    removeSlot(deleteTarget.id)
    setDeleteTarget(null)
    toast.success("Slot removed", {
      description: `${summary} is no longer bookable.`,
    })
  }

  const dialogInitial: SlotInput =
    dialog?.type === "edit"
      ? {
          date: dialog.slot.date,
          start: dialog.slot.start,
          end: dialog.slot.end,
          mode: dialog.slot.mode,
          fee: dialog.slot.fee,
        }
      : EMPTY_SLOT

  return (
    <div>
      <PageHeader
        eyebrow="Availability"
        title="Schedule & Slots"
        description="Create consultation windows patients can book. Overlapping windows on the same day are blocked automatically, and every slot is published under your specialist profile."
        actions={
          <button
            type="button"
            onClick={() => setDialog({ type: "create" })}
            className={buttonClass("primary")}
          >
            <Plus className="size-4" aria-hidden="true" />
            New slot
          </button>
        }
      />

      <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-line/70 bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p className="flex items-start gap-2.5 text-xs leading-5 text-ink-muted">
          <BadgeCheck
            className="mt-0.5 size-4 shrink-0 text-brand"
            aria-hidden="true"
          />
          <span>
            Publishing as{" "}
            <strong className="font-semibold text-ink">
              {user?.name ?? "Specialist"}
            </strong>{" "}
            · {OPERATOR_PRACTICE.department} · {OPERATOR_PRACTICE.clinic}.
            Clinic and doctor details are injected from your signed-in session.
          </span>
        </p>
        <span className="shrink-0 rounded-full bg-surface px-3 py-1 text-[11px] leading-4 font-semibold whitespace-nowrap text-ink-muted">
          {openCount} open · {fullCount} full
        </span>
      </div>

      {groups.size === 0 ? (
        <div className="mt-5 rounded-2xl border border-line/70 bg-white">
          <EmptyState
            icon={CalendarPlus}
            title="No consultation slots yet"
            description="Publish your first window so patients can book an in-person or online visit with you."
            action={
              <button
                type="button"
                onClick={() => setDialog({ type: "create" })}
                className={buttonClass("primary", "sm")}
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Create a slot
              </button>
            }
            className="py-12"
          />
        </div>
      ) : (
        <div className="mt-7 flex flex-col gap-7">
          {Array.from(groups.entries()).map(([date, items], index) => {
            const dateParts = formatDate(date, { year: false }).split(" ")
            const headingId = `slot-date-${date}`

            return (
              <Reveal key={date} delay={Math.min(0.08 + index * 0.06, 0.3)}>
                <section aria-labelledby={headingId}>
                  <div className="flex items-center gap-3">
                    <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl border border-line/70 bg-white">
                      <span className="text-[10px] leading-3 font-semibold tracking-[0.1em] text-brand uppercase">
                        {dateParts[1]}
                      </span>
                      <span className="font-display text-lg leading-5 font-semibold text-ink">
                        {dateParts[0]}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2
                        id={headingId}
                        className="font-display text-[15px] leading-5 font-semibold tracking-[-0.2px] text-ink"
                      >
                        {formatWeekdayLong(date)}, {formatDate(date)}
                      </h2>
                      <p className="mt-0.5 text-xs leading-4 text-ink-muted">
                        {getRelativeDayLabel(date)} · {items.length}{" "}
                        {items.length === 1 ? "window" : "windows"}
                      </p>
                    </div>
                  </div>

                  <ul className="mt-3 grid gap-3 md:grid-cols-2">
                    {items.map((slot) => {
                      const ModeIcon = slot.mode === "Online" ? Video : Building2
                      const slotLabel = `${formatDate(slot.date)} · ${formatTimeRange(slot.start, slot.end)}`

                      return (
                        <li key={slot.id}>
                          <article className="flex h-full flex-col gap-3 rounded-2xl border border-line/70 bg-white p-4 shadow-[0_1px_2px_rgba(24,28,29,0.04)] sm:flex-row sm:items-center">
                            <span
                              className={cn(
                                "flex size-11 shrink-0 items-center justify-center rounded-xl",
                                slot.mode === "Online"
                                  ? "bg-sky-50 text-sky-700"
                                  : "bg-brand-soft/60 text-brand"
                              )}
                            >
                              <ModeIcon
                                className="size-[18px]"
                                aria-hidden="true"
                              />
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-display text-[15px] leading-5 font-semibold tracking-[-0.2px] text-ink">
                                  {formatTimeRange(slot.start, slot.end)}
                                </h3>
                                <StatusBadge
                                  status={slot.status}
                                  dot={false}
                                  className="px-2"
                                />
                              </div>
                              <p className="mt-1 text-xs leading-4 text-ink-muted">
                                {slot.mode} consultation ·{" "}
                                <span className="font-semibold text-ink">
                                  {formatMoney(slot.fee)}
                                </span>{" "}
                                · {slot.id}
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                              <button
                                type="button"
                                onClick={() => setDialog({ type: "edit", slot })}
                                aria-label={`Edit slot on ${slotLabel}`}
                                title="Edit slot"
                                className={buttonClass("outline", "smIcon")}
                              >
                                <Pencil
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(slot)}
                                aria-label={`Delete slot on ${slotLabel}`}
                                title="Delete slot"
                                className={buttonClass(
                                  "ghost",
                                  "smIcon",
                                  "hover:bg-red-50 hover:text-red-600"
                                )}
                              >
                                <Trash2
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          </article>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              </Reveal>
            )
          })}
        </div>
      )}

      <Modal
        open={dialog !== null}
        onClose={() => setDialog(null)}
        title={
          dialog?.type === "edit"
            ? "Edit consultation slot"
            : "New consultation slot"
        }
        description={
          dialog?.type === "edit"
            ? "Update the timing, mode or fee. Overlaps with your other windows are still blocked."
            : "Publish a bookable window. Patients pick a time inside it and pay the consultation fee you set."
        }
        size="lg"
      >
        {dialog ? (
          <SlotForm
            key={dialog.type === "edit" ? dialog.slot.id : "new-slot"}
            initial={dialogInitial}
            submitLabel={
              dialog.type === "edit" ? "Save changes" : "Publish slot"
            }
            onSubmit={handleSubmit}
            onCancel={() => setDialog(null)}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Remove this slot?"
        description={
          deleteTarget
            ? `${formatDate(deleteTarget.date, { weekday: true })} · ${formatTimeRange(deleteTarget.start, deleteTarget.end)} (${deleteTarget.mode}, ${formatMoney(deleteTarget.fee)}) will be removed from your schedule. Existing bookings are not cancelled automatically.`
            : ""
        }
        confirmLabel="Remove slot"
        cancelLabel="Keep slot"
      />
    </div>
  )
}
