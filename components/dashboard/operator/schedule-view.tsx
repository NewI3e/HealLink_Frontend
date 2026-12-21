"use client"

import * as React from "react"
import Link from "next/link"
import {
  Building2,
  CalendarPlus,
  Check,
  DollarSign,
  LoaderCircle,
  Pencil,
  Video,
} from "lucide-react"
import { toast } from "sonner"

import { TextField } from "@/components/auth/text-field"
import {
  getTodayIso,
  useDashboardStore,
  type SlotActionResult,
} from "@/components/dashboard/dashboard-store"
import { useOperatorDoctorProfile } from "@/components/dashboard/operator/use-doctor-profile"
import {
  ConfirmDialog,
  EmptyState,
  FieldError,
  Modal,
  SectionTitle,
  StatusBadge,
  buttonClass,
  inputClass,
} from "@/components/dashboard/ui"
import {
  formatLongDate,
  formatMoney,
  formatTime,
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

function createEmptySlot(fee: number): SlotInput {
  return {
    date: getTodayIso(),
    start: "09:00",
    end: "11:00",
    mode: "In-Person",
    fee,
  }
}

const FIELD_LABEL =
  "text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-ink"

function addMinutes(value: string, minutes: number) {
  const [hours, mins] = value.split(":").map(Number)
  if (Number.isNaN(hours) || Number.isNaN(mins)) return value
  const total = Math.min(23 * 60 + 59, Math.max(0, hours * 60 + mins + minutes))
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(
    total % 60
  ).padStart(2, "0")}`
}

function SlotForm({
  initial,
  clinicName,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: SlotInput
  clinicName: string
  submitLabel: string
  onSubmit: (input: SlotInput) => Promise<SlotActionResult>
  onCancel: () => void
}) {
  const [date, setDate] = React.useState(initial.date)
  const [start, setStart] = React.useState(initial.start)
  const [end, setEnd] = React.useState(initial.end)
  const [fee, setFee] = React.useState(String(initial.fee))
  const [mode, setMode] = React.useState<ConsultationMode>(initial.mode)
  const [formError, setFormError] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)

  function clearError() {
    setFormError(null)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const parsedFee = fee.trim() === "" ? Number.NaN : Number(fee)
    const roundedFee =
      Number.isFinite(parsedFee) && parsedFee > 0
        ? Math.round(parsedFee * 100) / 100
        : Number.NaN

    setSubmitting(true)
    try {
      const result = await onSubmit({
        date,
        start,
        end,
        mode,
        fee: roundedFee,
      })

      if (!result.ok) setFormError(result.error)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {formError ? <FieldError>{formError}</FieldError> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="slot-date"
          label="Date"
          type="date"
          value={date}
          min={getTodayIso()}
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
                    "inline-flex h-[39px] cursor-pointer items-center justify-center gap-2 rounded-md border px-3 text-[13px] font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                    selected
                      ? "border-brand bg-brand-soft/45 text-brand"
                      : "border-line bg-page text-ink-muted hover:bg-surface hover:text-ink"
                  )}
                >
                  <OptionIcon className="size-4" aria-hidden="true" />
                  {option === "Online" ? "Online Video" : option}
                </button>
              )
            })}
          </div>
          <p className="text-xs leading-4 text-ink-muted">
            In-person visits happen at {clinicName}.
          </p>
        </div>

        <TextField
          id="slot-start"
          label="Start time"
          type="time"
          value={start}
          onChange={(event) => {
            const nextStart = event.target.value
            setStart(nextStart)
            if (nextStart && (!end || nextStart >= end)) {
              setEnd(addMinutes(nextStart, 30))
            }
            clearError()
          }}
        />
        <TextField
          id="slot-end"
          label="End time"
          type="time"
          value={end}
          min={start}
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

      <div className="rounded-md bg-surface px-3.5 py-3 text-xs leading-5 text-ink-muted">
        <span className="font-semibold text-ink">Overlap protection:</span> two
        windows on the same date can never share time. Slot ID, doctor ID and
        clinic affiliation are attached from your signed-in session.
      </div>

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className={buttonClass("outline")}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className={buttonClass("primary")}
        >
          {submitting ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Check className="size-4" aria-hidden="true" />
          )}
          {submitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  )
}

export function OperatorScheduleView() {
  const {
    slots,
    slotsLoading,
    slotsError,
    createSlot,
    updateSlot,
    removeSlot,
  } = useDashboardStore()
  const { doctor } = useOperatorDoctorProfile()

  const defaultFee =
    doctor?.baseFee && doctor.baseFee > 0
      ? doctor.baseFee
      : OPERATOR_PRACTICE.baseFee
  const clinicName = doctor?.clinic?.name || OPERATOR_PRACTICE.clinic

  const [date, setDate] = React.useState(getTodayIso)
  const [start, setStart] = React.useState("10:00")
  const [end, setEnd] = React.useState("10:30")
  const [mode, setMode] = React.useState<ConsultationMode>("Online")
  const [formError, setFormError] = React.useState<string | null>(null)
  const [publishing, setPublishing] = React.useState(false)

  const [dateFilter, setDateFilter] = React.useState<string>("all")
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

  const dates = Array.from(groups.keys())
  const effectiveFilter =
    dateFilter !== "all" && groups.has(dateFilter) ? dateFilter : "all"
  const visibleSlots =
    effectiveFilter === "all" ? sorted : (groups.get(effectiveFilter) ?? [])

  const openCount = slots.filter((slot) => slot.status === "Open").length
  const bookedCount = slots.filter((slot) => slot.status === "Full").length

  async function handlePublish(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (publishing) return

    setPublishing(true)
    try {
      const result = await createSlot({
        date,
        start,
        end,
        mode,
        fee: defaultFee,
      })

      if (!result.ok) {
        setFormError(result.error)
        toast.error("Slot not created", { description: result.error })
        return
      }

      setFormError(null)
      toast.success("Slot published", {
        description: `Patients can now book ${formatDateLabel(date)} · ${formatTimeRange(start, end)}.`,
      })
    } finally {
      setPublishing(false)
    }
  }

  async function handleSubmit(input: SlotInput): Promise<SlotActionResult> {
    if (dialog?.type === "edit") {
      const result = await updateSlot(dialog.slot.id, input)

      if (!result.ok) {
        toast.error("Slot not saved", { description: result.error })
        return result
      }

      toast.success("Slot updated", {
        description: `${formatDateLabel(input.date)} · ${formatTimeRange(input.start, input.end)} is live on your schedule.`,
      })
      setDialog(null)
      return result
    }

    const result = await createSlot(input)

    if (!result.ok) {
      toast.error("Slot not created", { description: result.error })
      return result
    }

    toast.success("Slot published", {
      description: `Patients can now book ${formatDateLabel(input.date)} · ${formatTimeRange(input.start, input.end)}.`,
    })
    setDialog(null)
    return result
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return

    const summary = `${formatDateLabel(deleteTarget.date)} · ${formatTimeRange(deleteTarget.start, deleteTarget.end)}`
    const result = await removeSlot(deleteTarget.id)

    if (!result.ok) {
      toast.error("Could not remove slot", { description: result.error })
      return
    }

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
      : createEmptySlot(defaultFee)

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-lg border border-line bg-card p-5">
        <SectionTitle title="Create Consultation Slot" />

        <form
          onSubmit={handlePublish}
          noValidate
          className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
        >
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor="new-slot-date" className={FIELD_LABEL}>
              Date
            </label>
            <input
              id="new-slot-date"
              type="date"
              value={date}
              min={getTodayIso()}
              onChange={(event) => {
                setDate(event.target.value)
                setFormError(null)
              }}
              className={inputClass}
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor="new-slot-start" className={FIELD_LABEL}>
              Start Time
            </label>
            <input
              id="new-slot-start"
              type="time"
              value={start}
              onChange={(event) => {
                const nextStart = event.target.value
                setStart(nextStart)
                if (nextStart && (!end || nextStart >= end)) {
                  setEnd(addMinutes(nextStart, 30))
                }
                setFormError(null)
              }}
              className={inputClass}
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor="new-slot-end" className={FIELD_LABEL}>
              End Time
            </label>
            <input
              id="new-slot-end"
              type="time"
              value={end}
              min={start}
              onChange={(event) => {
                setEnd(event.target.value)
                setFormError(null)
              }}
              className={inputClass}
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor="new-slot-mode" className={FIELD_LABEL}>
              Mode
            </label>
            <select
              id="new-slot-mode"
              value={mode}
              onChange={(event) => {
                setMode(event.target.value as ConsultationMode)
                setFormError(null)
              }}
              className={cn(inputClass, "cursor-pointer pr-8")}
            >
              <option value="Online">Online Video</option>
              <option value="In-Person">In-Person</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={publishing}
            className={buttonClass("primary", "md", "h-9 w-full")}
          >
            {publishing ? (
              <LoaderCircle
                className="size-[18px] animate-spin"
                aria-hidden="true"
              />
            ) : (
              <CalendarPlus className="size-[18px]" aria-hidden="true" />
            )}
            {publishing ? "Publishing..." : "Publish Slot"}
          </button>
        </form>

        {formError ? (
          <FieldError className="mt-2">{formError}</FieldError>
        ) : null}
      </section>

      {slots.length > 0 ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Filter slots by date"
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              aria-pressed={effectiveFilter === "all"}
              onClick={() => setDateFilter("all")}
              className={cn(
                "inline-flex h-[26px] cursor-pointer items-center justify-center rounded-full px-3 text-[11px] leading-4 font-semibold tracking-[0.2px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                effectiveFilter === "all"
                  ? "bg-brand text-white dark:text-[#04201f]"
                  : "border border-line bg-card text-ink-muted hover:bg-surface hover:text-ink"
              )}
            >
              All dates ({slots.length})
            </button>
            {dates.map((item) => {
              const active = effectiveFilter === item
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDateFilter(item)}
                  className={cn(
                    "inline-flex h-[26px] cursor-pointer items-center justify-center rounded-full px-3 text-[11px] leading-4 font-semibold tracking-[0.2px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                    active
                      ? "bg-brand text-white dark:text-[#04201f]"
                      : "border border-line bg-card text-ink-muted hover:bg-surface hover:text-ink"
                  )}
                >
                  {formatLongDate(item)}
                </button>
              )
            })}
          </div>
          <span className="shrink-0 text-xs leading-[18px] text-ink-muted">
            {openCount} open · {bookedCount} booked
          </span>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-lg border border-line bg-card">
        {slotsLoading && slots.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <LoaderCircle
              className="size-6 animate-spin text-brand"
              aria-hidden="true"
            />
            <p className="text-sm text-ink-muted">
              Loading your consultation slots...
            </p>
          </div>
        ) : slots.length === 0 ? (
          <EmptyState
            icon={CalendarPlus}
            title="No consultation slots yet"
            description={
              slotsError ??
              "Publish your first window so patients can book an in-person or online visit with you."
            }
            action={
              slotsError?.toLowerCase().includes("clinic") ? (
                <Link
                  href="/dashboard/operator/clinic-profile"
                  className={buttonClass("primary", "sm")}
                >
                  Complete Clinic Profile
                </Link>
              ) : undefined
            }
            className="py-12"
          />
        ) : visibleSlots.length === 0 ? (
          <EmptyState
            icon={CalendarPlus}
            title="No slots on this date"
            description="Pick another date or publish a new window above."
            className="py-10"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="h-[41px] border-b border-line bg-surface">
                  <th
                    scope="col"
                    className="w-[175px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Date
                  </th>
                  <th
                    scope="col"
                    className="w-[250px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Time Window
                  </th>
                  <th
                    scope="col"
                    className="w-[172px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Mode
                  </th>
                  <th
                    scope="col"
                    className="w-[114px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Fee
                  </th>
                  <th
                    scope="col"
                    className="w-[126px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-4 text-right text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleSlots.map((slot) => {
                  const isBooked = slot.status === "Full"
                  const slotLabel = `${formatLongDate(slot.date)} · ${formatTime(slot.start)}`
                  const modeLabel =
                    slot.mode === "Online" ? "Online Video" : "In-Person"

                  return (
                    <tr
                      key={slot.id}
                      className="border-b border-line last:border-b-0"
                    >
                      <td className="px-4 py-3 align-middle text-base leading-6 text-ink">
                        {formatLongDate(slot.date)}
                      </td>
                      <td className="px-4 py-3 align-middle font-mono text-[13px] leading-[18px] text-ink">
                        {formatTime(slot.start)} - {formatTime(slot.end)}
                      </td>
                      <td className="px-4 py-3 align-middle text-base leading-6 text-ink">
                        {modeLabel}
                      </td>
                      <td className="px-4 py-3 align-middle text-base leading-6 text-ink">
                        {formatMoney(slot.fee)}
                      </td>
                      <td className="px-4 py-3 align-middle">
                        <StatusBadge
                          status={isBooked ? "Booked" : "Open"}
                          tone={isBooked ? "sky" : "emerald"}
                          className="h-[18px] px-[10px] leading-[14px]"
                        />
                      </td>
                      <td className="px-4 py-3 text-right align-middle">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDialog({ type: "edit", slot })}
                            aria-label={`Edit slot on ${slotLabel}`}
                            title="Edit slot"
                            className={buttonClass(
                              "outline",
                              "smIcon",
                              "size-7"
                            )}
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                          </button>
                          {isBooked ? (
                            <button
                              type="button"
                              disabled
                              className="inline-flex h-[22px] cursor-not-allowed items-center justify-center rounded-md bg-[#e6e9e9] px-3 text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-ink-muted opacity-60 dark:bg-surface"
                            >
                              Locked
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(slot)}
                              aria-label={`Delete slot on ${slotLabel}`}
                              className={buttonClass(
                                "danger",
                                "sm",
                                "h-6 px-3 text-[11px] tracking-[0.3px]"
                              )}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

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
            clinicName={clinicName}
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
            ? `${formatWeekdayLong(deleteTarget.date)}, ${formatLongDate(deleteTarget.date)} · ${formatTimeRange(deleteTarget.start, deleteTarget.end)} (${deleteTarget.mode === "Online" ? "Online Video" : "In-Person"}, ${formatMoney(deleteTarget.fee)}) will be removed from your schedule. Existing bookings are not cancelled automatically.`
            : ""
        }
        confirmLabel="Remove slot"
        cancelLabel="Keep slot"
      />
    </div>
  )
}

function formatDateLabel(iso: string) {
  return `${formatWeekdayLong(iso)}, ${formatLongDate(iso)}`
}
