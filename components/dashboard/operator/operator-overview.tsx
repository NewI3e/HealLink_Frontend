"use client"

import * as React from "react"
import Link from "next/link"
import { motion } from "motion/react"
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck2,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Clock,
  LoaderCircle,
  MapPin,
  Play,
  RefreshCw,
  Star,
  TrendingUp,
  UsersRound,
  Video,
  Wallet,
} from "lucide-react"
import { toast } from "sonner"

import { useAuth } from "@/components/auth-provider"
import {
  getTodayIso,
  useDashboardStore,
  type SlotActionResult,
} from "@/components/dashboard/dashboard-store"
import {
  DASH_EASE,
  EmptyState,
  FieldError,
  InitialsAvatar,
  Panel,
  Reveal,
  SectionTitle,
  StatCard,
  StatusBadge,
  buttonClass,
  inputClass,
} from "@/components/dashboard/ui"
import {
  formatDate,
  formatLongDate,
  formatMoney,
  formatTime,
  formatTimeRange,
  OPERATOR_PRACTICE,
  sortScheduleSlots,
  timeLabelToMinutes,
  type ConsultationMode,
  type QueuePatient,
} from "@/lib/dashboard-data"
import { cn } from "@/lib/utils"

const FIELD_LABEL =
  "text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-ink"

const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const

function addMinutes(value: string, minutes: number) {
  const [hours, mins] = value.split(":").map(Number)
  if (Number.isNaN(hours) || Number.isNaN(mins)) return value
  const total = Math.min(23 * 60 + 59, Math.max(0, hours * 60 + mins + minutes))
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(
    total % 60
  ).padStart(2, "0")}`
}

function addDaysIso(iso: string, days: number) {
  const [year, month, day] = iso.split("-").map(Number)
  if (!year || !month || !day) return iso
  const date = new Date(Date.UTC(year, month - 1, day))
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function getWeekStartIso(iso: string) {
  const [year, month, day] = iso.split("-").map(Number)
  if (!year || !month || !day) return iso
  const date = new Date(Date.UTC(year, month - 1, day))
  const weekday = date.getUTCDay()
  const offset = weekday === 0 ? -6 : 1 - weekday
  date.setUTCDate(date.getUTCDate() + offset)
  return date.toISOString().slice(0, 10)
}

function sortQueueByTime(patients: QueuePatient[]) {
  return [...patients].sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date)
    if (dateCompare !== 0) return dateCompare
    return timeLabelToMinutes(a.time) - timeLabelToMinutes(b.time)
  })
}

export function OperatorOverview() {
  const { user } = useAuth()
  const {
    queue,
    slots,
    operatorPayments,
    operatorDoctor,
    operatorLoading,
    operatorError,
    refreshOperatorData,
    createSlot,
  } = useDashboardStore()

  const todayIso = getTodayIso()
  const [date, setDate] = React.useState(todayIso)
  const [start, setStart] = React.useState("16:00")
  const [fee, setFee] = React.useState(String(OPERATOR_PRACTICE.baseFee))
  const [feeTouched, setFeeTouched] = React.useState(false)
  const [mode, setMode] = React.useState<ConsultationMode>("Online")
  const [formError, setFormError] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)

  const effectiveFee =
    feeTouched
      ? fee
      : operatorDoctor?.baseFee && operatorDoctor.baseFee > 0
        ? String(operatorDoctor.baseFee)
        : fee

  // "Dr. Nadia Rahman" -> "Nadia"; skip honorifics so the greeting never
  // reads "Welcome back, Dr."
  const nameParts = (user?.name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  const firstName =
    /^(dr|prof|mr|mrs|ms|md)\.?$/i.test(nameParts[0] ?? "")
      ? nameParts[1] ?? "Doctor"
      : nameParts[0] ?? "Doctor"

  const activeQueue = queue.filter((patient) => patient.status !== "Cancelled")
  const sortedQueue = sortQueueByTime(activeQueue)
  const todayQueue = sortedQueue.filter(
    (patient) => patient.date === todayIso
  )
  const queueView = todayQueue.length > 0 ? todayQueue : sortedQueue
  const inProgress = todayQueue.filter(
    (patient) => patient.status === "In-Progress"
  )
  const pending = todayQueue.filter(
    (patient) =>
      patient.status === "Pending" || patient.status === "Confirmed"
  )
  const completedToday = todayQueue.filter(
    (patient) => patient.status === "Completed"
  )
  const nextPatient = inProgress[0] ?? pending[0] ?? null
  const NextModeIcon = nextPatient?.mode === "Online" ? Video : MapPin

  const sortedSlots = sortScheduleSlots(slots)
  const activeDate =
    sortedSlots.find((slot) => slot.date >= todayIso)?.date ??
    sortedSlots[0]?.date ??
    todayIso
  const activeSlots = sortedSlots
    .filter((slot) => slot.date === activeDate)
    .slice(0, 4)
  const activeDateLabel = formatLongDate(activeDate).replace(/, \d{4}$/, "")
  const upcomingSlots = sortedSlots.filter((slot) => slot.date >= todayIso).slice(0, 3)

  // Real earnings/analytics derived from the specialist's paid payments and
  // appointments returned by the backend.
  const paidPayments = operatorPayments.filter(
    (payment) => payment.status === "Paid"
  )
  const totalEarnings = paidPayments.reduce(
    (sum, payment) => sum + payment.doctorEarning,
    0
  )
  const currentMonth = todayIso.slice(0, 7)
  const monthlyPaidPayments = paidPayments.filter((payment) =>
    payment.date.startsWith(currentMonth)
  )
  const monthlyEarnings = monthlyPaidPayments.reduce(
    (sum, payment) => sum + payment.doctorEarning,
    0
  )

  const monthlyCompleted = activeQueue.filter(
    (patient) =>
      patient.status === "Completed" &&
      patient.date.startsWith(currentMonth)
  )
  const videoCount = monthlyCompleted.filter(
    (patient) => patient.mode === "Online"
  ).length
  const inPersonCount = monthlyCompleted.length - videoCount

  const completedVisits = queue.filter(
    (patient) => patient.status === "Completed"
  )
  const noShowRate =
    completedVisits.length > 0
      ? Math.round(
          (completedVisits.filter((patient) => !patient.attended).length /
            completedVisits.length) *
            100
        )
      : 0

  const reviewRatings = queue
    .map((patient) => patient.review?.rating)
    .filter((rating): rating is number => typeof rating === "number" && rating > 0)
  const profileRating =
    operatorDoctor?.ratingAvg && operatorDoctor.ratingAvg > 0
      ? operatorDoctor.ratingAvg
      : null
  const profileRatingCount = operatorDoctor?.ratingCount ?? 0
  const ratingValue =
    reviewRatings.length > 0
      ? reviewRatings.reduce((sum, rating) => sum + rating, 0) /
        reviewRatings.length
      : profileRating
  const ratingCount =
    reviewRatings.length > 0 ? reviewRatings.length : profileRatingCount

  const weekStart = getWeekStartIso(todayIso)
  const weeklyEarnings = WEEK_DAYS.map((day, index) => {
    const dayIso = addDaysIso(weekStart, index)
    const amount = paidPayments
      .filter((payment) => payment.date === dayIso)
      .reduce((sum, payment) => sum + payment.doctorEarning, 0)
    return { day, date: dayIso, amount }
  })
  const weekTotal = weeklyEarnings.reduce((sum, entry) => sum + entry.amount, 0)
  const weekPeak = Math.max(
    1,
    ...weeklyEarnings.map((entry) => entry.amount)
  )
  const goalProgress = Math.min(
    100,
    Math.round((weekTotal / OPERATOR_PRACTICE.weeklyGoal) * 100)
  )

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const parsedFee =
      effectiveFee.trim() === "" ? Number.NaN : Number(effectiveFee)
    const roundedFee =
      Number.isFinite(parsedFee) && parsedFee > 0
        ? Math.round(parsedFee * 100) / 100
        : Number.NaN
    const end = addMinutes(start, 30)

    setSubmitting(true)
    const result: SlotActionResult = await createSlot({
      date,
      start,
      end,
      mode,
      fee: roundedFee,
    })
    setSubmitting(false)

    if (!result.ok) {
      setFormError(result.error)
      toast.error("Slot not created", { description: result.error })
      return
    }

    setFormError(null)
    toast.success("Slot published", {
      description: `Patients can now book ${formatDate(date, {
        weekday: true,
        year: false,
      })} · ${formatTimeRange(start, end)}.`,
    })
  }

  const showQueueLoading = operatorLoading && queue.length === 0

  return (
    <div className="flex flex-col gap-6">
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

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          label="Total Revenue"
          value={formatMoney(totalEarnings)}
          hint={`${formatMoney(monthlyEarnings)} this month`}
          hintClassName="font-medium text-[#15803d] dark:text-emerald-400"
          icon={Wallet}
          tone="brand"
          delay={0.05}
        />
        <StatCard
          label="Monthly Volume"
          value={monthlyCompleted.length}
          hint={`${videoCount} Video · ${inPersonCount} In-Person`}
          icon={TrendingUp}
          tone="brand"
          delay={0.1}
        />
        <StatCard
          label="Patient Rating"
          value={ratingValue !== null ? ratingValue.toFixed(2) : "—"}
          hint={
            ratingCount > 0
              ? `Across ${ratingCount} verified reviews`
              : "No verified reviews yet"
          }
          icon={Star}
          tone="rating"
          delay={0.15}
        />
        <StatCard
          label="Today's Queue"
          value={todayQueue.length}
          hint={
            nextPatient
              ? `Next patient at ${nextPatient.time}`
              : todayQueue.length === 0
                ? "No visits scheduled today"
                : "All consultations wrapped up"
          }
          icon={UsersRound}
          tone="terracotta"
          delay={0.2}
        />
      </div>

      <Reveal delay={0.12}>
        <section className="rounded-lg border border-line bg-card p-5">
          <SectionTitle
            title="Manage Schedule & Consultation Slots"
            description="Doctor ID & Clinic Affiliation are automatically injected from your active session token. Overlapping slots are blocked."
          />

          <form
            onSubmit={handleCreate}
            noValidate
            className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
          >
            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="overview-slot-date" className={FIELD_LABEL}>
                Date
              </label>
              <input
                id="overview-slot-date"
                type="date"
                value={date}
                min={todayIso}
                onChange={(event) => {
                  setDate(event.target.value)
                  setFormError(null)
                }}
                className={inputClass}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="overview-slot-start" className={FIELD_LABEL}>
                Start Time
              </label>
              <input
                id="overview-slot-start"
                type="time"
                value={start}
                onChange={(event) => {
                  setStart(event.target.value)
                  setFormError(null)
                }}
                className={inputClass}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="overview-slot-fee" className={FIELD_LABEL}>
                Fee (USD)
              </label>
              <input
                id="overview-slot-fee"
                type="number"
                inputMode="decimal"
                min={1}
                max={2000}
                step={1}
                value={effectiveFee}
                placeholder={String(
                  operatorDoctor?.baseFee ?? OPERATOR_PRACTICE.baseFee
                )}
                onChange={(event) => {
                  setFee(event.target.value)
                  setFeeTouched(true)
                  setFormError(null)
                }}
                className={inputClass}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="overview-slot-mode" className={FIELD_LABEL}>
                Mode
              </label>
              <select
                id="overview-slot-mode"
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
              disabled={submitting}
              className={buttonClass("primary", "md", "h-[38px] w-full")}
            >
              {submitting ? (
                <LoaderCircle
                  className="size-[18px] animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <CalendarPlus className="size-[18px]" aria-hidden="true" />
              )}
              Publish Slot
            </button>
          </form>

          {formError ? (
            <FieldError className="mt-2">{formError}</FieldError>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-[9px]">
            <span className="mr-1 text-xs leading-[18px] tracking-[0.1px] text-ink-muted">
              Active Slots ({activeDateLabel}):
            </span>
            {activeSlots.length === 0 ? (
              <span className="text-xs leading-[18px] text-ink-muted">
                No slots published for this day yet.
              </span>
            ) : (
              activeSlots.map((slot) => (
                <span
                  key={slot.id}
                  className="inline-flex h-[26px] items-center rounded-full border border-line bg-surface px-[13px] font-mono text-[11px] leading-4 text-ink"
                >
                  {formatTime(slot.start)} ·{" "}
                  {slot.mode === "Online" ? "Video" : "In-Person"} ·{" "}
                  {slot.status === "Full" ? "Booked" : slot.status}
                </span>
              ))
            )}
          </div>
        </section>
      </Reveal>

      <section className="flex flex-col gap-3">
        <SectionTitle
          title="My Patients Queue"
          action={
            <Link
              href="/dashboard/operator/patients"
              className="inline-flex items-center gap-1 rounded text-xs leading-4 font-semibold text-brand underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
            >
              Open queue
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          }
        />

        <div className="overflow-hidden rounded-lg border border-line bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="h-[41px] border-b border-line bg-surface">
                  <th
                    scope="col"
                    className="w-[142px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Patient
                  </th>
                  <th
                    scope="col"
                    className="w-[195px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Slot &amp; Mode
                  </th>
                  <th
                    scope="col"
                    className="px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Reported Symptoms
                  </th>
                  <th
                    scope="col"
                    className="w-[145px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Progress
                  </th>
                  <th
                    scope="col"
                    className="w-[192px] px-4 text-right text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Clinical Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {showQueueLoading ? (
                  <tr>
                    <td colSpan={5}>
                      <div
                        role="status"
                        className="flex flex-col items-center justify-center gap-2 py-10 text-xs text-ink-muted"
                      >
                        <LoaderCircle
                          className="size-5 animate-spin text-brand"
                          aria-hidden="true"
                        />
                        Loading your patient queue…
                      </div>
                    </td>
                  </tr>
                ) : queueView.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <EmptyState
                        icon={CalendarCheck2}
                        title="No consultations scheduled today"
                        description="Open a new slot so patients can book your next available window."
                        action={
                          <Link
                            href="/dashboard/operator/schedule"
                            className={buttonClass("primary", "sm")}
                          >
                            <CalendarPlus
                              className="size-3.5"
                              aria-hidden="true"
                            />
                            Add a slot
                          </Link>
                        }
                        className="py-10"
                      />
                    </td>
                  </tr>
                ) : (
                  queueView.map((patient) => (
                    <tr
                      key={patient.id}
                      className="border-b border-line last:border-b-0"
                    >
                      <td className="px-4 py-3 align-middle">
                        <p className="text-sm leading-[21px] font-medium text-ink">
                          {patient.name}
                        </p>
                        <p className="font-mono text-[11px] leading-4 text-ink-muted">
                          {patient.appointmentCode}
                        </p>
                      </td>
                      <td className="px-4 py-3 align-middle text-sm leading-[21px] text-ink-muted">
                        {formatLongDate(patient.date)} · {patient.time} ·{" "}
                        {patient.mode === "Online" ? "Video" : "In-Person"}
                      </td>
                      <td className="px-4 py-3 align-middle">
                        <p
                          title={patient.symptoms}
                          className="line-clamp-2 max-w-[300px] text-xs leading-[18px] tracking-[0.1px] text-ink-muted"
                        >
                          {patient.symptoms}
                        </p>
                      </td>
                      <td className="px-4 py-3 align-middle">
                        <StatusBadge status={patient.status} />
                      </td>
                      <td className="px-4 py-3 text-right align-middle">
                        {patient.status === "In-Progress" ? (
                          <Link
                            href="/dashboard/operator/patients"
                            className={buttonClass(
                              "primary",
                              "sm",
                              "h-[26px] px-3"
                            )}
                          >
                            Issue Prescription
                          </Link>
                        ) : patient.status === "Pending" ||
                          patient.status === "Confirmed" ? (
                          <Link
                            href="/dashboard/operator/patients"
                            className={buttonClass("outline", "sm", "h-7 px-3")}
                          >
                            Start Visit
                          </Link>
                        ) : (
                          <Link
                            href="/dashboard/operator/patients"
                            className={buttonClass("outline", "sm", "h-7 px-3")}
                          >
                            View Notes
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <Reveal delay={0.18}>
            <Panel
              title="Weekly earnings"
              description="Consultation revenue after the platform fee · Mon – Sun"
              icon={TrendingUp}
              action={
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dcfce7] px-2.5 py-1 text-[11px] leading-4 font-semibold text-[#14532d] dark:bg-emerald-950/60 dark:text-emerald-200">
                  {paidPayments.length} paid
                </span>
              }
            >
              {operatorLoading && operatorPayments.length === 0 ? (
                <div
                  role="status"
                  className="flex h-[200px] items-center justify-center gap-2 text-xs text-ink-muted"
                >
                  <LoaderCircle
                    className="size-4 animate-spin text-brand"
                    aria-hidden="true"
                  />
                  Loading earnings…
                </div>
              ) : (
                <div
                  role="img"
                  aria-label={`Daily earnings this week: ${weeklyEarnings
                    .map(
                      (entry) => `${entry.day} ${formatMoney(entry.amount)}`
                    )
                    .join(", ")}`}
                  className="flex h-[200px] items-stretch gap-2 sm:gap-3"
                >
                  {weeklyEarnings.map((entry, index) => {
                    const isToday = entry.date === todayIso
                    const height = Math.max(
                      4,
                      Math.round((entry.amount / weekPeak) * 100)
                    )

                    return (
                      <div
                        key={entry.day}
                        aria-hidden="true"
                        className="flex min-w-0 flex-1 flex-col items-center gap-2"
                      >
                        <span
                          className={cn(
                            "text-[10.5px] leading-3.5 font-semibold tabular-nums",
                            isToday ? "text-brand" : "text-ink-muted"
                          )}
                        >
                          {formatMoney(entry.amount)}
                        </span>
                        <div className="flex min-h-0 w-full flex-1 items-end justify-center">
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${height}%` }}
                            transition={{
                              duration: 0.7,
                              ease: DASH_EASE,
                              delay: 0.2 + index * 0.05,
                            }}
                            className={cn(
                              "relative w-full max-w-[40px] overflow-hidden rounded-t-lg",
                              isToday ? "bg-brand" : "bg-brand-soft/80"
                            )}
                          >
                            {isToday ? (
                              <span className="absolute inset-x-0 top-0 h-1 bg-white/25" />
                            ) : null}
                          </motion.div>
                        </div>
                        <span
                          className={cn(
                            "text-[11px] leading-4 font-semibold",
                            isToday ? "text-brand" : "text-ink-muted/80"
                          )}
                        >
                          {entry.day}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}

              <dl className="mt-5 grid gap-2.5 border-t border-line pt-5 sm:grid-cols-3">
                <div className="rounded-md bg-surface px-3.5 py-3">
                  <dt className="text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink-muted">
                    This month
                  </dt>
                  <dd className="mt-1 font-display text-lg leading-6 font-semibold text-ink">
                    {formatMoney(monthlyEarnings)}
                  </dd>
                </div>
                <div className="rounded-md bg-surface px-3.5 py-3">
                  <dt className="text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink-muted">
                    Completed visits
                  </dt>
                  <dd className="mt-1 font-display text-lg leading-6 font-semibold text-ink">
                    {monthlyCompleted.length}
                  </dd>
                </div>
                <div className="rounded-md bg-surface px-3.5 py-3">
                  <dt className="text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink-muted">
                    No-show rate
                  </dt>
                  <dd className="mt-1 font-display text-lg leading-6 font-semibold text-ink">
                    {noShowRate}%
                  </dd>
                </div>
              </dl>
            </Panel>
          </Reveal>

          <Reveal delay={0.26}>
            <Panel
              title="Upcoming slots"
              description="Your next bookable windows"
              icon={CalendarClock}
              action={
                <Link
                  href="/dashboard/operator/schedule"
                  className="inline-flex items-center gap-1 rounded text-xs font-semibold text-brand underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
                >
                  Manage
                </Link>
              }
            >
              {upcomingSlots.length === 0 ? (
                <p className="text-[13px] leading-5 text-ink-muted">
                  No open slots yet. Add a consultation window so patients can
                  book you.
                </p>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {upcomingSlots.map((slot) => (
                    <li
                      key={slot.id}
                      className="flex items-center gap-3 rounded-md bg-surface px-3 py-2.5"
                    >
                      <div className="flex size-10 shrink-0 flex-col items-center justify-center rounded-md border border-line bg-card">
                        <span className="text-[9px] leading-3 font-semibold tracking-[0.08em] text-brand uppercase">
                          {formatDate(slot.date, { year: false }).split(" ")[1]}
                        </span>
                        <span className="font-display text-sm leading-4 font-semibold text-ink">
                          {formatDate(slot.date, { year: false }).split(" ")[0]}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-mono text-[12px] leading-[18px] text-ink">
                          {formatTimeRange(slot.start, slot.end)}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-[11px] leading-4 text-ink-muted">
                          {slot.mode === "Online" ? "Online Video" : "In-Person"}{" "}
                          · {formatMoney(slot.fee)}
                        </p>
                      </div>
                      <StatusBadge
                        status={slot.status === "Full" ? "Booked" : "Open"}
                        tone={slot.status === "Full" ? "sky" : "emerald"}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </Reveal>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <Reveal delay={0.22}>
            <Panel
              title="Up next"
              description={
                nextPatient
                  ? `Welcome back, ${firstName} · ${completedToday.length} of ${todayQueue.length} visits completed today`
                  : todayQueue.length === 0
                    ? "No visits are scheduled for today"
                    : "All of today's visits are wrapped up"
              }
              icon={Clock}
            >
              {nextPatient ? (
                <>
                  <div className="flex items-start gap-3.5">
                    <InitialsAvatar
                      name={nextPatient.name}
                      image={nextPatient.avatar}
                      className="size-12 text-sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-[15px] leading-5 font-semibold tracking-[-0.2px] text-ink">
                          {nextPatient.name}
                        </h3>
                        <StatusBadge status={nextPatient.status} />
                      </div>
                      <p className="mt-0.5 text-xs leading-4 text-ink-muted">
                        {nextPatient.age !== null
                          ? `${nextPatient.age} yrs · `
                          : ""}
                        {nextPatient.gender} · Booking{" "}
                        <span className="font-mono">
                          {nextPatient.appointmentCode}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <div className="flex items-center gap-2.5 rounded-md bg-surface px-3 py-2.5">
                      <Clock
                        className="size-4 shrink-0 text-brand"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-[10.5px] leading-3.5 font-semibold tracking-[0.08em] text-ink-muted uppercase">
                          Time
                        </p>
                        <p className="truncate text-[13px] leading-5 font-semibold text-ink">
                          {formatLongDate(nextPatient.date).replace(
                            /, \d{4}$/,
                            ""
                          )}{" "}
                          · {nextPatient.time}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 rounded-md bg-surface px-3 py-2.5">
                      <NextModeIcon
                        className="size-4 shrink-0 text-brand"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-[10.5px] leading-3.5 font-semibold tracking-[0.08em] text-ink-muted uppercase">
                          Mode
                        </p>
                        <p className="truncate text-[13px] leading-5 font-semibold text-ink">
                          {nextPatient.mode === "Online"
                            ? "Online video"
                            : "In-person"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 rounded-md bg-surface px-3.5 py-3">
                    <p className="text-[10.5px] leading-3.5 font-semibold tracking-[0.08em] text-ink-muted uppercase">
                      Symptom snapshot
                    </p>
                    <p className="mt-1 line-clamp-3 text-xs leading-5 text-ink-muted">
                      {nextPatient.symptoms}
                    </p>
                  </div>

                  <Link
                    href="/dashboard/operator/patients"
                    className={buttonClass("primary", "md", "mt-4 w-full")}
                  >
                    <Play className="size-4" aria-hidden="true" />
                    {nextPatient.status === "In-Progress"
                      ? "Continue consultation"
                      : "Open consultation"}
                  </Link>
                </>
              ) : (
                <EmptyState
                  icon={CheckCircle2}
                  title={
                    todayQueue.length === 0
                      ? "Nothing scheduled today"
                      : "Queue cleared"
                  }
                  description={
                    todayQueue.length === 0
                      ? "New bookings for today will show up here automatically once patients pay."
                      : "Every patient scheduled for today has been seen. New bookings will show up here automatically."
                  }
                  className="py-6"
                />
              )}
            </Panel>
          </Reveal>

          <Reveal delay={0.32}>
            <section className="relative overflow-hidden rounded-lg bg-brand p-5 text-white">
              <p className="relative flex items-center gap-2 text-[11px] leading-4 font-semibold tracking-[0.14em] text-white/75 uppercase">
                <Wallet className="size-4" aria-hidden="true" />
                Payout summary
              </p>
              <p className="relative mt-2.5 font-display text-[28px] leading-none font-semibold tracking-[-0.8px]">
                {formatMoney(totalEarnings)}
              </p>
              <p className="relative mt-2 text-xs leading-5 text-white/75">
                {formatMoney(monthlyEarnings)} earned this month ·{" "}
                {paidPayments.length} paid consultation
                {paidPayments.length === 1 ? "" : "s"} via SSLCommerz / Stripe
              </p>

              <div className="relative mt-4">
                <div className="flex items-center justify-between text-[11px] leading-4 font-semibold text-white/85">
                  <span>Weekly goal</span>
                  <span>
                    {formatMoney(weekTotal)} /{" "}
                    {formatMoney(OPERATOR_PRACTICE.weeklyGoal)}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Weekly earnings goal"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={goalProgress}
                  className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15"
                >
                  <motion.span
                    initial={{ width: 0 }}
                    animate={{ width: `${goalProgress}%` }}
                    transition={{
                      duration: 0.8,
                      ease: DASH_EASE,
                      delay: 0.35,
                    }}
                    className="block h-full rounded-full bg-white"
                  />
                </div>
                <p className="mt-1.5 text-[11px] leading-4 text-white/70">
                  {goalProgress}% of this week&apos;s target reached.
                </p>
              </div>
            </section>
          </Reveal>
        </div>
      </div>
    </div>
  )
}
