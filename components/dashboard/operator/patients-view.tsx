"use client"

import * as React from "react"
import { motion } from "motion/react"
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  LoaderCircle,
  MapPin,
  Pill,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Video,
} from "lucide-react"
import { toast } from "sonner"

import { TextField } from "@/components/auth/text-field"
import { useDashboardStore } from "@/components/dashboard/dashboard-store"
import { useDashboardHeaderOverride } from "@/components/dashboard/header-context"
import {
  DASH_EASE,
  EmptyState,
  FieldError,
  InitialsAvatar,
  StatusBadge,
  buttonClass,
  inputClass,
  textareaClass,
} from "@/components/dashboard/ui"
import {
  formatLongDate,
  formatMoney,
  timeLabelToMinutes,
  type QueuePatient,
  type QueueStatus,
} from "@/lib/dashboard-data"
import { cn } from "@/lib/utils"

type QueueTab = "active" | "completed" | "all"

const QUEUE_TABS: Array<{
  id: QueueTab
  label: string
  match: (patient: QueuePatient) => boolean
}> = [
  {
    id: "active",
    label: "Active",
    match: (patient) =>
      patient.status !== "Completed" && patient.status !== "Cancelled",
  },
  {
    id: "completed",
    label: "Completed",
    match: (patient) => patient.status === "Completed",
  },
  { id: "all", label: "All", match: () => true },
]

const VISIT_STEPS: QueueStatus[] = [
  "Pending",
  "Confirmed",
  "In-Progress",
  "Completed",
]

const FIELD_LABEL =
  "text-xs leading-4 font-semibold tracking-[0.2px] text-ink"

function queueSortKey(patient: QueuePatient) {
  return `${patient.date} ${String(timeLabelToMinutes(patient.time)).padStart(4, "0")}`
}

function sortQueue(patients: QueuePatient[], tab: QueueTab) {
  const direction = tab === "active" ? 1 : -1

  return [...patients].sort(
    (a, b) => queueSortKey(a).localeCompare(queueSortKey(b)) * direction
  )
}

/* -------------------------------------------------------------------------- */
/*  Visit progress stepper                                                     */
/* -------------------------------------------------------------------------- */

function VisitStepper({ status }: { status: QueueStatus }) {
  const activeIndex = VISIT_STEPS.indexOf(status)

  return (
    <ol aria-label="Visit progress" className="flex items-center gap-2 sm:gap-3">
      {VISIT_STEPS.map((step, index) => {
        const done = index < activeIndex
        const current = index === activeIndex

        return (
          <li
            key={step}
            className={cn(
              "flex min-w-0 items-center gap-2",
              index < VISIT_STEPS.length - 1 && "flex-1"
            )}
          >
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] leading-none font-semibold",
                done
                  ? "bg-brand text-white"
                  : current
                    ? "bg-card text-brand ring-2 ring-brand"
                    : "bg-card text-ink-muted ring-1 ring-line"
              )}
            >
              {index + 1}
            </span>
            <span
              className={cn(
                "truncate text-[11px] leading-4 font-semibold sm:text-xs",
                current
                  ? "text-brand"
                  : done
                    ? "text-ink"
                    : "text-ink-muted/75"
              )}
            >
              {step}
              <span className="sr-only">
                {current ? " (current step)" : done ? " (completed)" : ""}
              </span>
            </span>
            {index < VISIT_STEPS.length - 1 ? (
              <span
                aria-hidden="true"
                className={cn(
                  "hidden h-px min-w-4 flex-1 sm:block",
                  done ? "bg-brand/50" : "bg-line"
                )}
              />
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}

/* -------------------------------------------------------------------------- */
/*  Prescription pad                                                           */
/* -------------------------------------------------------------------------- */

type MedicineRow = {
  id: string
  name: string
  dose: string
  duration: string
}

function PrescriptionForm({ patient }: { patient: QueuePatient }) {
  const { completeConsult } = useDashboardStore()
  const [notes, setNotes] = React.useState(patient.notes ?? "")
  const [diagnosis, setDiagnosis] = React.useState("")
  const [advice, setAdvice] = React.useState("")
  const [followUp, setFollowUp] = React.useState("")
  const [medicines, setMedicines] = React.useState<MedicineRow[]>([
    { id: "med-1", name: "", dose: "", duration: "" },
  ])
  const [errors, setErrors] = React.useState<{
    diagnosis?: string
    medicines?: string
  }>({})
  const [submitting, setSubmitting] = React.useState(false)
  const medicineCounter = React.useRef(1)

  function clearError(field: keyof typeof errors) {
    setErrors((prev) => {
      if (!prev[field]) return prev
      return { ...prev, [field]: undefined }
    })
  }

  function updateMedicine(
    id: string,
    field: keyof Omit<MedicineRow, "id">,
    value: string
  ) {
    setMedicines((prev) =>
      prev.map((medicine) =>
        medicine.id === id ? { ...medicine, [field]: value } : medicine
      )
    )
    clearError("medicines")
  }

  function addMedicine() {
    medicineCounter.current += 1
    setMedicines((prev) => [
      ...prev,
      {
        id: `med-${medicineCounter.current}`,
        name: "",
        dose: "",
        duration: "",
      },
    ])
  }

  function removeMedicine(id: string) {
    setMedicines((prev) => prev.filter((medicine) => medicine.id !== id))
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const nextErrors: typeof errors = {}
    const trimmedDiagnosis = diagnosis.trim()

    if (!trimmedDiagnosis) {
      nextErrors.diagnosis = "Add a working diagnosis before completing the visit."
    }

    const cleanedMedicines = medicines
      .map((medicine) => ({
        name: medicine.name.trim(),
        dose: medicine.dose.trim(),
        duration: medicine.duration.trim() || "As advised",
      }))
      .filter(
        (medicine) =>
          medicine.name || medicine.dose || medicine.duration !== "As advised"
      )

    if (cleanedMedicines.length === 0) {
      nextErrors.medicines = "Add at least one medicine with a name and dose."
    } else if (cleanedMedicines.some((medicine) => !medicine.name)) {
      nextErrors.medicines = "Every medicine needs a name."
    } else if (cleanedMedicines.some((medicine) => !medicine.dose)) {
      nextErrors.medicines =
        "Add dose instructions for each medicine, e.g. 1 tablet twice daily."
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setSubmitting(true)
    const result = await completeConsult(patient.id, {
      notes: notes.trim() || undefined,
      prescription: {
        diagnosis: trimmedDiagnosis,
        medicines: cleanedMedicines,
        advice: advice.trim(),
        followUp: followUp.trim(),
      },
    })
    setSubmitting(false)

    if (!result.ok) {
      setErrors({ medicines: result.error })
      toast.error("Could not complete consultation", {
        description: result.error,
      })
      return
    }

    toast.success("Prescription issued & visit completed", {
      description: `Prescription issued for ${patient.name}. Their consultation slot is now open again.`,
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label={`Consultation notes and prescription for ${patient.name}`}
      className="mt-4 flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="rx-diagnosis" className={FIELD_LABEL}>
          Clinical Assessment / Diagnosis
        </label>
        <input
          id="rx-diagnosis"
          value={diagnosis}
          aria-invalid={errors.diagnosis ? true : undefined}
          onChange={(event) => {
            setDiagnosis(event.target.value)
            clearError("diagnosis")
          }}
          placeholder="e.g. Benign premature atrial complexes"
          className={inputClass}
        />
        {errors.diagnosis ? (
          <FieldError id="rx-diagnosis-error">{errors.diagnosis}</FieldError>
        ) : null}
      </div>

      <fieldset className="min-w-0">
        <legend className={FIELD_LABEL}>Medications &amp; Dosage</legend>
        {errors.medicines ? (
          <FieldError id="rx-medicines-error" className="mt-1.5">
            {errors.medicines}
          </FieldError>
        ) : null}
        <div className="mt-1.5 flex flex-col gap-2.5">
          {medicines.map((medicine, index) => (
            <div
              key={medicine.id}
              className="rounded-md border border-line bg-surface p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink-muted">
                  Medicine {index + 1}
                </p>
                <button
                  type="button"
                  onClick={() => removeMedicine(medicine.id)}
                  disabled={medicines.length === 1}
                  aria-label={`Remove medicine ${index + 1}`}
                  title={
                    medicines.length === 1
                      ? "At least one medicine is required"
                      : "Remove medicine"
                  }
                  className={buttonClass(
                    "ghost",
                    "smIcon",
                    "size-7 hover:bg-card hover:text-[#ba1a1a]"
                  )}
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
                <input
                  aria-label={`Medicine ${index + 1} name and strength`}
                  aria-invalid={errors.medicines ? true : undefined}
                  placeholder="Name & strength"
                  value={medicine.name}
                  onChange={(event) =>
                    updateMedicine(medicine.id, "name", event.target.value)
                  }
                  className={cn(inputClass, "h-9 bg-card text-[13px]")}
                />
                <input
                  aria-label={`Medicine ${index + 1} dose`}
                  aria-invalid={errors.medicines ? true : undefined}
                  placeholder="Dose, e.g. 1 tablet twice daily"
                  value={medicine.dose}
                  onChange={(event) =>
                    updateMedicine(medicine.id, "dose", event.target.value)
                  }
                  className={cn(inputClass, "h-9 bg-card text-[13px]")}
                />
                <input
                  aria-label={`Medicine ${index + 1} duration`}
                  placeholder="Duration, e.g. 7 days"
                  value={medicine.duration}
                  onChange={(event) =>
                    updateMedicine(medicine.id, "duration", event.target.value)
                  }
                  className={cn(inputClass, "h-9 bg-card text-[13px]")}
                />
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={addMedicine}
          className={buttonClass("outline", "sm", "mt-2.5")}
        >
          <Plus className="size-3.5" aria-hidden="true" />
          Add medicine
        </button>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="consult-notes" className={FIELD_LABEL}>
          Consultation Notes (Downloadable)
        </label>
        <textarea
          id="consult-notes"
          rows={2}
          maxLength={600}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Key findings, observations and what you discussed…"
          className={cn(textareaClass, "min-h-[60px]")}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="rx-advice" className={FIELD_LABEL}>
            Advice &amp; lifestyle guidance
          </label>
          <textarea
            id="rx-advice"
            rows={2}
            maxLength={400}
            value={advice}
            onChange={(event) => setAdvice(event.target.value)}
            placeholder="e.g. Limit caffeine and keep a two-week symptom diary…"
            className={textareaClass}
          />
        </div>
        <TextField
          id="rx-followup"
          label="Follow-up"
          value={followUp}
          onChange={(event) => setFollowUp(event.target.value)}
          placeholder="e.g. Review in 3 months"
          icon={CalendarDays}
          className="h-[39px] bg-page"
        />
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="submit"
          disabled={submitting}
          className={buttonClass("outline", "md", "h-[34px] px-4")}
        >
          Mark Completed
        </button>
        <button
          type="submit"
          disabled={submitting}
          className={buttonClass("primary", "md", "h-8 px-4")}
        >
          {submitting ? (
            <LoaderCircle
              className="size-4 animate-spin"
              aria-hidden="true"
            />
          ) : null}
          Issue Prescription
        </button>
      </div>
    </form>
  )
}

/* -------------------------------------------------------------------------- */
/*  Patient detail                                                             */
/* -------------------------------------------------------------------------- */

function PatientDetail({ patient }: { patient: QueuePatient }) {
  const { startConsult, setAttended } = useDashboardStore()
  const [starting, setStarting] = React.useState(false)
  const [attendanceBusy, setAttendanceBusy] = React.useState(false)
  const ModeIcon = patient.mode === "Online" ? Video : MapPin

  async function handleStart() {
    if (starting) return
    setStarting(true)
    const result = await startConsult(patient.id)
    setStarting(false)

    if (!result.ok) {
      toast.error("Could not start consultation", {
        description: result.error,
      })
      return
    }

    toast.success("Consultation started", {
      description: `${patient.name} is now in progress.`,
    })
  }

  async function handleAttendance() {
    if (attendanceBusy) return
    setAttendanceBusy(true)
    const result = await setAttended(patient.id, !patient.attended)
    setAttendanceBusy(false)

    if (!result.ok) {
      toast.error("Could not update attendance", {
        description: result.error,
      })
      return
    }

    toast.success(
      patient.attended ? "Attendance cleared" : "Attendance marked",
      {
        description: patient.attended
          ? `${patient.name} is no longer marked as attended.`
          : `${patient.name} is marked as attended for this visit.`,
      }
    )
  }

  const allergyNote =
    patient.history.find((item) => /allerg/i.test(item)) ??
    "No allergy information provided"

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[393px_minmax(0,1fr)]">
      <section className="rounded-lg border border-line bg-card p-5">
        <div className="flex items-center gap-3 border-b border-line pb-3">
          <InitialsAvatar
            name={patient.name}
            image={patient.avatar}
            className="size-12 text-sm"
          />
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink">
              {patient.name}
            </h2>
            <p className="truncate text-xs leading-[18px] tracking-[0.1px] text-ink-muted">
              {patient.age !== null ? `${patient.age} yrs · ` : ""}
              {allergyNote}
            </p>
          </div>
          <StatusBadge status={patient.status} />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-[18px] text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            {formatLongDate(patient.date)} · {patient.time}
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <ModeIcon className="size-3.5" aria-hidden="true" />
            {patient.mode === "Online" ? "Video" : "In-Person"}
          </span>
        </div>

        <div className="mt-3 rounded-md bg-surface px-3 py-2.5">
          <VisitStepper status={patient.status} />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge
              status={patient.paymentStatus}
              className="h-[20px] px-2 text-[10px]"
            />
            <StatusBadge
              status={patient.attended ? "Attended" : "Not marked"}
              tone={patient.attended ? "emerald" : "slate"}
              className="h-[20px] px-2 text-[10px]"
            />
          </div>
          <button
            type="button"
            onClick={handleAttendance}
            disabled={attendanceBusy}
            className={buttonClass("outline", "sm", "h-7 px-2.5 text-[11px]")}
          >
            {attendanceBusy ? (
              <LoaderCircle
                className="size-3.5 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
            )}
            {patient.attended ? "Clear attendance" : "Mark attended"}
          </button>
        </div>

        <div className="mt-4">
          <h3 className="text-xs leading-4 font-semibold tracking-[0.2px] text-ink">
            Reported Symptoms
          </h3>
          <p className="mt-1 text-sm leading-[21px] tracking-[0.1px] text-ink-muted">
            {patient.symptoms}
          </p>
          <p className="mt-2 text-xs leading-[18px] text-ink-muted">
            <span className="font-semibold text-ink">Reason for visit:</span>{" "}
            {patient.reason}
          </p>
        </div>

        <div className="mt-4 rounded-md bg-surface px-3 py-3">
          <p className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-ink">
            Prior History
          </p>
          <ul className="mt-1 flex flex-col gap-1">
            {patient.history.map((item) => (
              <li
                key={item}
                className="flex items-start gap-1.5 text-xs leading-[18px] tracking-[0.1px] text-ink-muted"
              >
                <span
                  aria-hidden="true"
                  className="mt-[7px] size-1 shrink-0 rounded-full bg-ink-muted"
                />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-3 text-xs leading-[18px] text-ink-muted">
          <span className="font-semibold text-ink">Booking:</span>{" "}
          <span className="font-mono text-[11px]">
            {patient.appointmentCode}
          </span>{" "}
          · {patient.phone} · Fee {formatMoney(patient.totalPayable)}
        </p>
      </section>

      <section className="rounded-lg border border-line bg-card p-5">
        {patient.status === "In-Progress" ? (
          <>
            <h2 className="font-display text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink">
              Issue Digital Prescription
            </h2>
            <PrescriptionForm key={patient.id} patient={patient} />
          </>
        ) : patient.status === "Pending" ||
          patient.status === "Confirmed" ? (
          <div className="flex flex-col items-start gap-3">
            <h2 className="font-display text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink">
              Ready to see {patient.name.split(" ")[0]}?
            </h2>
            <p className="max-w-md text-sm leading-[21px] text-ink-muted">
              Starting the consultation moves this visit to In-Progress and
              unlocks the digital prescription pad for {patient.name}.
            </p>
            {patient.paymentStatus !== "Paid" ? (
              <p className="flex max-w-md items-start gap-2 rounded-md border border-[#fde68a] bg-[#fffbeb] px-3 py-2 text-xs leading-[18px] text-[#92400e] dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertCircle
                  className="mt-0.5 size-3.5 shrink-0"
                  aria-hidden="true"
                />
                This appointment is still awaiting payment confirmation.
                Consultations can begin once payment is marked Paid.
              </p>
            ) : null}
            <button
              type="button"
              onClick={handleStart}
              disabled={starting || patient.paymentStatus !== "Paid"}
              className={buttonClass(
                "primary",
                "md",
                "mt-1 disabled:cursor-not-allowed disabled:opacity-60"
              )}
            >
              {starting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Play className="size-4" aria-hidden="true" />
              )}
              {starting ? "Starting…" : "Start Consultation"}
            </button>
          </div>
        ) : patient.prescription ? (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink">
                Issued prescription &amp; notes
              </h2>
              <StatusBadge status="Completed" />
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-md bg-surface px-3.5 py-3">
                <p className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-ink-muted">
                  Diagnosis
                </p>
                <p className="mt-1 text-sm leading-[21px] font-semibold text-ink">
                  {patient.prescription.diagnosis}
                </p>
              </div>
              <div className="rounded-md bg-surface px-3.5 py-3">
                <p className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-ink-muted">
                  Follow-up
                </p>
                <p className="mt-1 text-sm leading-[21px] font-medium text-ink">
                  {patient.prescription.followUp || "As advised"}
                </p>
              </div>
            </div>

            <div className="mt-3 rounded-md bg-surface px-3.5 py-3">
              <p className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-ink-muted">
                Medicines
              </p>
              <ul className="mt-2 flex flex-col gap-2">
                {patient.prescription.medicines.map((medicine, index) => (
                  <li
                    key={`${medicine.name}-${index}`}
                    className="flex items-start gap-2 text-sm leading-[21px]"
                  >
                    <Pill
                      className="mt-1 size-3.5 shrink-0 text-brand"
                      aria-hidden="true"
                    />
                    <span className="text-ink-muted">
                      <span className="font-semibold text-ink">
                        {medicine.name}
                      </span>{" "}
                      — {medicine.dose} · {medicine.duration}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {patient.prescription.advice ? (
              <p className="mt-3 text-xs leading-[18px] text-ink-muted">
                <span className="font-semibold text-ink">Advice:</span>{" "}
                {patient.prescription.advice}
              </p>
            ) : null}
            {patient.notes ? (
              <p className="mt-2 text-xs leading-[18px] text-ink-muted">
                <span className="font-semibold text-ink">
                  Consultation notes:
                </span>{" "}
                {patient.notes}
              </p>
            ) : null}

            <p className="mt-4 flex items-center gap-1.5 border-t border-line pt-3 text-[11px] leading-4 text-ink-muted">
              <ShieldCheck
                className="size-3.5 shrink-0 text-[#15803d]"
                aria-hidden="true"
              />
              Record shared with {patient.name.split(" ")[0]}. The consultation
              slot is now open and can be rebooked or edited.
            </p>
          </div>
        ) : (
          <div className="rounded-md bg-surface px-3.5 py-3 text-sm leading-[21px] text-ink-muted">
            This visit is marked completed. No digital prescription was recorded
            for it.
          </div>
        )}
      </section>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Queue page                                                                 */
/* -------------------------------------------------------------------------- */

export function OperatorPatientsView() {
  const {
    queue,
    operatorLoading,
    operatorError,
    refreshOperatorData,
  } = useDashboardStore()
  const [tab, setTab] = React.useState<QueueTab>("active")
  const [selectedId, setSelectedId] = React.useState<string | null>(null)

  const currentTab = QUEUE_TABS.find((item) => item.id === tab) ?? QUEUE_TABS[0]
  const filtered = sortQueue(queue.filter(currentTab.match), tab)
  const selected =
    filtered.find((patient) => patient.id === selectedId) ?? filtered[0] ?? null

  useDashboardHeaderOverride(
    selected
      ? {
          title: "Digital Prescription & Notes",
          meta: `Booking ${selected.appointmentCode} · ${selected.name}`,
        }
      : null
  )

  const activeCount = queue.filter(
    (patient) => patient.status !== "Completed" && patient.status !== "Cancelled"
  ).length
  const completedCount = queue.filter(
    (patient) => patient.status === "Completed"
  ).length

  return (
    <div className="flex flex-col gap-5">
      {operatorError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-xs text-[#991b1b] dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            {operatorError}
          </span>
          <button
            type="button"
            onClick={refreshOperatorData}
            className="inline-flex cursor-pointer items-center gap-1 font-semibold underline-offset-2 hover:underline"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Filter patient queue"
          className="flex w-fit max-w-full flex-wrap items-center gap-2"
        >
          {QUEUE_TABS.map((item) => {
            const active = tab === item.id
            const count = queue.filter(item.match).length

            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  "inline-flex h-[26px] cursor-pointer items-center justify-center gap-1 rounded-full px-3 text-[11px] leading-4 font-semibold tracking-[0.2px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                  active
                    ? "bg-brand text-white dark:text-[#04201f]"
                    : "border border-line bg-card text-ink-muted hover:bg-surface hover:text-ink"
                )}
              >
                {item.label} ({count})
              </button>
            )
          })}
        </div>

        <p className="text-xs leading-[18px] text-ink-muted" role="status">
          {activeCount} active · {completedCount} completed
        </p>
      </div>

      {operatorLoading && queue.length === 0 ? (
        <div
          role="status"
          className="flex flex-col items-center justify-center gap-2 rounded-lg border border-line bg-card py-12 text-xs text-ink-muted"
        >
          <LoaderCircle
            className="size-5 animate-spin text-brand"
            aria-hidden="true"
          />
          Loading your patient queue…
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-line bg-card">
          <EmptyState
            icon={CheckCircle2}
            title={
              tab === "active" ? "Queue is clear" : "No patients in this view"
            }
            description={
              tab === "active"
                ? "Every patient has been seen. New bookings will appear in the queue automatically."
                : "Try another filter to see the rest of your patients."
            }
            className="py-12"
          />
        </div>
      ) : (
        <>
          <div
            role="list"
            aria-label="Patient queue"
            className="flex gap-3 overflow-x-auto pb-1"
          >
            {filtered.map((patient) => {
              const isSelected = selected?.id === patient.id

              return (
                <div key={patient.id} role="listitem" className="shrink-0">
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedId(patient.id)}
                    className={cn(
                      "flex w-[240px] cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                      isSelected
                        ? "border-brand bg-brand-soft/35"
                        : "border-line bg-card hover:bg-surface"
                    )}
                  >
                    <InitialsAvatar
                      name={patient.name}
                      image={patient.avatar}
                      className="size-9 text-[11px]"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] leading-[18px] font-semibold text-ink">
                        {patient.name}
                      </span>
                      <span className="mt-0.5 block truncate font-mono text-[11px] leading-4 text-ink-muted">
                        {patient.time} · {patient.appointmentCode}
                      </span>
                    </span>
                    <StatusBadge
                      status={patient.status}
                      className="h-[18px] px-2 text-[10px]"
                    />
                  </button>
                </div>
              )
            })}
          </div>

          {selected ? (
            <motion.div
              key={selected.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, ease: DASH_EASE }}
              className="min-w-0"
            >
              <PatientDetail patient={selected} />
            </motion.div>
          ) : null}
        </>
      )}
    </div>
  )
}
