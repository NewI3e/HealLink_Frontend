"use client"

import * as React from "react"
import Link from "next/link"
import { motion } from "motion/react"
import {
  Activity,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  MapPin,
  Pill,
  Play,
  Plus,
  ShieldCheck,
  Trash2,
  Video,
} from "lucide-react"
import { toast } from "sonner"

import { TextField } from "@/components/auth/text-field"
import { useDashboardStore } from "@/components/dashboard/dashboard-store"
import {
  DASH_EASE,
  DetailTile,
  EmptyState,
  FieldError,
  InitialsAvatar,
  PageHeader,
  Panel,
  StatusBadge,
  buttonClass,
  inputClass,
  textareaClass,
} from "@/components/dashboard/ui"
import {
  formatDate,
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
    match: (patient) => patient.status !== "Completed",
  },
  {
    id: "completed",
    label: "Completed",
    match: (patient) => patient.status === "Completed",
  },
  { id: "all", label: "All", match: () => true },
]

const VISIT_STEPS: QueueStatus[] = ["Pending", "In-Progress", "Completed"]

function queueSortKey(patient: QueuePatient) {
  return `${patient.date} ${String(timeLabelToMinutes(patient.time)).padStart(4, "0")}`
}

function sortQueue(patients: QueuePatient[], tab: QueueTab) {
  const direction = tab === "active" ? 1 : -1

  return [...patients].sort(
    (a, b) =>
      queueSortKey(a).localeCompare(queueSortKey(b)) * direction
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
                    ? "bg-white text-brand ring-2 ring-brand"
                    : "bg-white text-ink-muted ring-1 ring-line/80"
              )}
            >
              {done ? (
                <Check className="size-3.5" aria-hidden="true" />
              ) : (
                index + 1
              )}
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
                  done ? "bg-brand/50" : "bg-line/70"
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
  const medicineCounter = React.useRef(1)

  function clearError(field: keyof typeof errors) {
    setErrors((prev) => {
      if (!prev[field]) return prev
      return { ...prev, [field]: undefined }
    })
  }

  function updateMedicine(id: string, field: keyof Omit<MedicineRow, "id">, value: string) {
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

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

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
      .filter((medicine) => medicine.name || medicine.dose || medicine.duration !== "As advised")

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

    completeConsult(patient.id, {
      notes: notes.trim() || undefined,
      prescription: {
        diagnosis: trimmedDiagnosis,
        medicines: cleanedMedicines,
        advice: advice.trim(),
        followUp: followUp.trim(),
      },
    })

    toast.success("Consultation completed", {
      description: `Prescription issued for ${patient.name} and saved to their visit record.`,
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label={`Consultation notes and prescription for ${patient.name}`}
      className="mt-5 flex flex-col gap-4 border-t border-line/60 pt-5"
    >
      <div className="flex items-start gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
          <ClipboardList className="size-4" aria-hidden="true" />
        </span>
        <div>
          <h3 className="font-display text-sm leading-5 font-semibold text-ink">
            Consultation notes & prescription
          </h3>
          <p className="mt-0.5 text-xs leading-4 text-ink-muted">
            Completing the visit locks this record and shares it with{" "}
            {patient.name.split(" ")[0]}.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="consult-notes"
          className="text-[13px] leading-4 font-semibold tracking-[0.1px] text-ink"
        >
          Consultation notes{" "}
          <span className="font-normal text-ink-muted">
            (optional, shared with the patient)
          </span>
        </label>
        <textarea
          id="consult-notes"
          rows={3}
          maxLength={600}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Key findings, observations and what you discussed…"
          className={textareaClass}
        />
      </div>

      <TextField
        id="rx-diagnosis"
        label="Working diagnosis"
        value={diagnosis}
        onChange={(event) => {
          setDiagnosis(event.target.value)
          clearError("diagnosis")
        }}
        placeholder="e.g. Benign premature atrial complexes"
        error={errors.diagnosis}
      />

      <fieldset className="min-w-0">
        <legend className="text-[13px] leading-4 font-semibold tracking-[0.1px] text-ink">
          Medicines
        </legend>
        {errors.medicines ? (
          <FieldError id="rx-medicines-error" className="mt-1.5">
            {errors.medicines}
          </FieldError>
        ) : null}
        <div className="mt-2 flex flex-col gap-2.5">
          {medicines.map((medicine, index) => (
            <div
              key={medicine.id}
              className="rounded-xl border border-line/70 bg-surface/50 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10.5px] leading-4 font-semibold tracking-[0.1em] text-ink-muted/80 uppercase">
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
                    "hover:bg-red-50 hover:text-red-600"
                  )}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                <input
                  aria-label={`Medicine ${index + 1} name and strength`}
                  aria-invalid={errors.medicines ? true : undefined}
                  placeholder="Name & strength"
                  value={medicine.name}
                  onChange={(event) =>
                    updateMedicine(medicine.id, "name", event.target.value)
                  }
                  className={cn(inputClass, "h-10 bg-white text-[13px]")}
                />
                <input
                  aria-label={`Medicine ${index + 1} dose`}
                  aria-invalid={errors.medicines ? true : undefined}
                  placeholder="Dose, e.g. 1 tablet twice daily"
                  value={medicine.dose}
                  onChange={(event) =>
                    updateMedicine(medicine.id, "dose", event.target.value)
                  }
                  className={cn(inputClass, "h-10 bg-white text-[13px]")}
                />
                <input
                  aria-label={`Medicine ${index + 1} duration`}
                  placeholder="Duration, e.g. 7 days"
                  value={medicine.duration}
                  onChange={(event) =>
                    updateMedicine(medicine.id, "duration", event.target.value)
                  }
                  className={cn(inputClass, "h-10 bg-white text-[13px]")}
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="rx-advice"
            className="text-[13px] leading-4 font-semibold tracking-[0.1px] text-ink"
          >
            Advice & lifestyle guidance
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
        />
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-line/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-1.5 text-[11px] leading-4 text-ink-muted">
          <ShieldCheck
            className="size-3.5 shrink-0 text-success"
            aria-hidden="true"
          />
          Prescriptions are stored on the patient&apos;s visit record.
        </p>
        <button type="submit" className={buttonClass("primary", "md")}>
          <CheckCircle2 className="size-4" aria-hidden="true" />
          Complete visit & issue prescription
        </button>
      </div>
    </form>
  )
}

/* -------------------------------------------------------------------------- */
/*  Patient detail                                                             */
/* -------------------------------------------------------------------------- */

function PatientDetail({ patient }: { patient: QueuePatient }) {
  const { startConsult } = useDashboardStore()
  const ModeIcon = patient.mode === "Online" ? Video : MapPin

  function handleStart() {
    startConsult(patient.id)
    toast.success("Consultation started", {
      description: `${patient.name} is now in progress.`,
    })
  }

  return (
    <Panel>
      <div className="flex flex-wrap items-start gap-4">
        <InitialsAvatar
          name={patient.name}
          image={patient.avatar}
          className="size-14 text-base"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg leading-6 font-semibold tracking-[-0.3px] text-ink">
              {patient.name}
            </h2>
            <StatusBadge status={patient.status} />
          </div>
          <p className="mt-0.5 text-xs leading-4 text-ink-muted">
            {patient.age} yrs · {patient.gender} · {patient.phone}
          </p>
        </div>
        <div className="rounded-xl bg-surface/70 px-3 py-2">
          <p className="text-[10.5px] leading-3.5 font-semibold tracking-[0.08em] text-ink-muted/80 uppercase">
            Booking
          </p>
          <p className="mt-0.5 text-xs leading-4 font-semibold text-ink">
            {patient.appointmentId}
          </p>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-line/70 bg-surface/50 px-4 py-3.5">
        <VisitStepper status={patient.status} />
      </div>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
        <DetailTile
          icon={CalendarDays}
          label="Date"
          value={formatDate(patient.date, { weekday: true })}
        />
        <DetailTile icon={Clock} label="Time" value={patient.time} />
        <DetailTile
          icon={ModeIcon}
          label="Mode"
          value={
            patient.mode === "Online" ? "Online video" : "In-person visit"
          }
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-line/70 bg-white p-4">
          <h3 className="flex items-center gap-2 font-display text-sm leading-5 font-semibold text-ink">
            <Activity
              className="size-4 shrink-0 text-terracotta"
              aria-hidden="true"
            />
            Symptom log
          </h3>
          <p className="mt-2 text-[13px] leading-6 text-ink-muted">
            {patient.symptoms}
          </p>
          <p className="mt-3 border-t border-line/60 pt-3 text-xs leading-5 text-ink-muted">
            <span className="font-semibold text-ink">Reason for visit:</span>{" "}
            {patient.reason}
          </p>
        </section>

        <section className="rounded-2xl border border-line/70 bg-white p-4">
          <h3 className="flex items-center gap-2 font-display text-sm leading-5 font-semibold text-ink">
            <ClipboardList
              className="size-4 shrink-0 text-brand"
              aria-hidden="true"
            />
            Medical history
          </h3>
          <ul className="mt-2.5 flex flex-col gap-2">
            {patient.history.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-[13px] leading-5 text-ink-muted"
              >
                <span
                  aria-hidden="true"
                  className="mt-2 size-1.5 shrink-0 rounded-full bg-brand"
                />
                {item}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {patient.status === "Pending" ? (
        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-line/70 bg-surface/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[13px] leading-5 font-semibold text-ink">
              Ready to see {patient.name.split(" ")[0]}?
            </p>
            <p className="mt-0.5 text-xs leading-4 text-ink-muted">
              Starting the consultation moves this visit to In-Progress and
              unlocks the prescription pad.
            </p>
          </div>
          <button
            type="button"
            onClick={handleStart}
            className={buttonClass("primary", "md", "shrink-0")}
          >
            <Play className="size-4" aria-hidden="true" />
            Start consultation
          </button>
        </div>
      ) : null}

      {patient.status === "In-Progress" ? (
        <PrescriptionForm key={patient.id} patient={patient} />
      ) : null}

      {patient.status === "Completed" ? (
        patient.prescription ? (
          <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-display text-sm leading-5 font-semibold text-ink">
                <ClipboardCheck
                  className="size-4 shrink-0 text-emerald-700"
                  aria-hidden="true"
                />
                Issued prescription & notes
              </h3>
              <StatusBadge status="Completed" />
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-white/85 px-3.5 py-3 ring-1 ring-emerald-200/70">
                <p className="text-[10.5px] leading-3.5 font-semibold tracking-[0.1em] text-ink-muted/80 uppercase">
                  Diagnosis
                </p>
                <p className="mt-1 text-[13px] leading-5 font-semibold text-ink">
                  {patient.prescription.diagnosis}
                </p>
              </div>
              <div className="rounded-xl bg-white/85 px-3.5 py-3 ring-1 ring-emerald-200/70">
                <p className="text-[10.5px] leading-3.5 font-semibold tracking-[0.1em] text-ink-muted/80 uppercase">
                  Follow-up
                </p>
                <p className="mt-1 text-[13px] leading-5 font-medium text-ink">
                  {patient.prescription.followUp || "As advised"}
                </p>
              </div>
            </div>

            <div className="mt-3 rounded-xl bg-white/85 px-3.5 py-3 ring-1 ring-emerald-200/70">
              <p className="text-[10.5px] leading-3.5 font-semibold tracking-[0.1em] text-ink-muted/80 uppercase">
                Medicines
              </p>
              <ul className="mt-2 flex flex-col gap-2">
                {patient.prescription.medicines.map((medicine, index) => (
                  <li
                    key={`${medicine.name}-${index}`}
                    className="flex items-start gap-2 text-[13px] leading-5"
                  >
                    <Pill
                      className="mt-0.5 size-3.5 shrink-0 text-emerald-700"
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
              <p className="mt-3 text-xs leading-5 text-ink-muted">
                <span className="font-semibold text-ink">Advice:</span>{" "}
                {patient.prescription.advice}
              </p>
            ) : null}
            {patient.notes ? (
              <p className="mt-2 text-xs leading-5 text-ink-muted">
                <span className="font-semibold text-ink">
                  Consultation notes:
                </span>{" "}
                {patient.notes}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-line/70 bg-surface/60 p-4 text-[13px] leading-5 text-ink-muted">
            This visit is marked completed. No digital prescription was recorded
            for it.
          </div>
        )
      ) : null}
    </Panel>
  )
}

/* -------------------------------------------------------------------------- */
/*  Queue page                                                                 */
/* -------------------------------------------------------------------------- */

export function OperatorPatientsView() {
  const { queue } = useDashboardStore()
  const [tab, setTab] = React.useState<QueueTab>("active")
  const [selectedId, setSelectedId] = React.useState<string | null>(null)

  const currentTab = QUEUE_TABS.find((item) => item.id === tab) ?? QUEUE_TABS[0]
  const filtered = sortQueue(queue.filter(currentTab.match), tab)
  const selected =
    filtered.find((patient) => patient.id === selectedId) ?? filtered[0] ?? null

  const activeCount = queue.filter(
    (patient) => patient.status !== "Completed"
  ).length
  const completedCount = queue.length - activeCount

  return (
    <div>
      <PageHeader
        eyebrow="Care delivery"
        title="Patient Queue"
        description="Review symptoms and medical history, move each visit from pending to in-progress, and issue a digital prescription when the consultation is done."
        actions={
          <Link
            href="/dashboard/operator/schedule"
            className={buttonClass("outline")}
          >
            <CalendarClock className="size-4" aria-hidden="true" />
            Manage schedule
          </Link>
        }
      />

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Filter patient queue"
          className="inline-flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-line/70 bg-white p-1"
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
                  "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 text-[13px] leading-5 font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                  active
                    ? "bg-brand text-white shadow-[0_10px_24px_-14px_rgba(0,89,92,0.95)]"
                    : "text-ink-muted hover:bg-surface hover:text-ink"
                )}
              >
                {item.label}
                <span
                  className={cn(
                    "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] leading-none font-semibold",
                    active
                      ? "bg-white/20 text-white"
                      : "bg-surface text-ink-muted"
                  )}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        <p className="text-xs leading-4 text-ink-muted" role="status">
          {activeCount} active · {completedCount} completed
        </p>
      </div>

      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <Panel
          title="Queue"
          description={`${filtered.length} ${filtered.length === 1 ? "patient" : "patients"} in this view`}
          icon={ClipboardList}
          contentClassName="p-2.5"
          headerClassName="px-4 py-3.5 sm:px-5"
        >
          {filtered.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="Nobody here"
              description="Try another queue filter to see your other patients."
              className="py-8"
            />
          ) : (
            <ul className="flex flex-col gap-1">
              {filtered.map((patient) => {
                const isSelected = selected?.id === patient.id

                return (
                  <li key={patient.id}>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedId(patient.id)}
                      className={cn(
                        "flex w-full cursor-pointer items-start gap-3 rounded-xl border px-3 py-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                        isSelected
                          ? "border-brand/25 bg-brand-soft/25 ring-1 ring-brand/15"
                          : "border-transparent hover:bg-surface"
                      )}
                    >
                      <InitialsAvatar
                        name={patient.name}
                        image={patient.avatar}
                        className="size-10 text-[11px]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-[13px] leading-5 font-semibold text-ink">
                            {patient.name}
                          </span>
                          <StatusBadge
                            status={patient.status}
                            className="px-2 text-[10.5px]"
                          />
                        </span>
                        <span className="mt-0.5 block truncate text-xs leading-4 text-ink-muted">
                          {formatDate(patient.date, {
                            weekday: true,
                            year: false,
                          })}{" "}
                          · {patient.time} · {patient.mode}
                        </span>
                        <span className="mt-1 block truncate text-[11.5px] leading-4 text-ink-muted/85">
                          {patient.reason}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        {selected ? (
          <motion.div
            key={selected.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: DASH_EASE }}
            className="min-w-0"
          >
            <PatientDetail patient={selected} />
          </motion.div>
        ) : (
          <Panel>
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
          </Panel>
        )}
      </div>
    </div>
  )
}
