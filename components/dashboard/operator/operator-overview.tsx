"use client"

import * as React from "react"
import Link from "next/link"
import { motion } from "motion/react"
import {
  ArrowRight,
  CalendarCheck2,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Clock,
  MapPin,
  Play,
  Star,
  TrendingUp,
  UserRound,
  UsersRound,
  Video,
  Wallet,
} from "lucide-react"

import { useAuth } from "@/components/auth-provider"
import {
  DEMO_TODAY_ISO,
  useDashboardStore,
} from "@/components/dashboard/dashboard-store"
import {
  DASH_EASE,
  EmptyState,
  InitialsAvatar,
  Panel,
  PageHeader,
  Reveal,
  StatCard,
  StatusBadge,
  buttonClass,
} from "@/components/dashboard/ui"
import {
  formatDate,
  formatMoney,
  formatTimeRange,
  OPERATOR_MONTHLY_STATS,
  OPERATOR_PRACTICE,
  sortScheduleSlots,
  timeLabelToMinutes,
  WEEKLY_EARNINGS,
} from "@/lib/dashboard-data"
import { cn } from "@/lib/utils"

const WEEK_TOTAL = WEEKLY_EARNINGS.reduce((sum, entry) => sum + entry.amount, 0)
const WEEK_PEAK = Math.max(...WEEKLY_EARNINGS.map((entry) => entry.amount))
const GOAL_PROGRESS = Math.min(
  100,
  Math.round((WEEK_TOTAL / OPERATOR_PRACTICE.weeklyGoal) * 100)
)

export function OperatorOverview() {
  const { user } = useAuth()
  const { queue, slots } = useDashboardStore()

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

  const todayQueue = queue
    .filter((patient) => patient.date === DEMO_TODAY_ISO)
    .sort(
      (a, b) =>
        timeLabelToMinutes(a.time) - timeLabelToMinutes(b.time)
    )
  const inProgress = todayQueue.filter(
    (patient) => patient.status === "In-Progress"
  )
  const pending = todayQueue.filter((patient) => patient.status === "Pending")
  const completedToday = todayQueue.filter(
    (patient) => patient.status === "Completed"
  )
  const nextPatient = inProgress[0] ?? pending[0] ?? null
  const NextModeIcon = nextPatient?.mode === "Online" ? Video : MapPin

  const upcomingSlots = sortScheduleSlots(slots).slice(0, 3)

  return (
    <div>
      <PageHeader
        eyebrow="Specialist dashboard"
        title={`Welcome back, ${firstName}`}
        description="Your practice at a glance — today's patient queue, weekly earnings and the consultation windows patients can book next."
        actions={
          <Link
            href="/dashboard/operator/schedule"
            className={buttonClass("primary")}
          >
            <CalendarPlus className="size-4" aria-hidden="true" />
            Add a slot
          </Link>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-3.5 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Today's queue"
          value={todayQueue.length}
          hint={`${inProgress.length} in progress · ${pending.length} waiting`}
          icon={UsersRound}
          tone="brand"
          delay={0.05}
        />
        <StatCard
          label="This week's earnings"
          value={formatMoney(WEEK_TOTAL)}
          hint="+18.2% compared with last week"
          icon={Wallet}
          tone="emerald"
          delay={0.1}
        />
        <StatCard
          label="Patients this month"
          value={OPERATOR_MONTHLY_STATS.patientsThisMonth}
          hint={`+${OPERATOR_MONTHLY_STATS.newPatients} new patients joined your care`}
          icon={UserRound}
          tone="terracotta"
          delay={0.15}
        />
        <StatCard
          label="Patient rating"
          value={OPERATOR_MONTHLY_STATS.rating.toFixed(2)}
          hint={`From ${OPERATOR_MONTHLY_STATS.reviews} verified reviews`}
          icon={Star}
          tone="amber"
          delay={0.2}
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Reveal delay={0.18}>
            <Panel
              title="Today's patient queue"
              description={`${formatDate(DEMO_TODAY_ISO, { weekday: true })} · ${todayQueue.length} ${todayQueue.length === 1 ? "consultation" : "consultations"}`}
              icon={UsersRound}
              contentClassName="p-2.5 sm:p-3"
              action={
                <Link
                  href="/dashboard/operator/patients"
                  className="inline-flex items-center gap-1 rounded text-xs font-semibold text-brand underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
                >
                  Open queue
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            >
              {todayQueue.length === 0 ? (
                <EmptyState
                  icon={CalendarCheck2}
                  title="No consultations scheduled today"
                  description="Enjoy the breather, or open a new slot so patients can book your next available window."
                  action={
                    <Link
                      href="/dashboard/operator/schedule"
                      className={buttonClass("primary", "sm")}
                    >
                      <CalendarPlus className="size-3.5" aria-hidden="true" />
                      Add a slot
                    </Link>
                  }
                  className="py-8"
                />
              ) : (
                <ul className="flex flex-col">
                  {todayQueue.map((patient) => (
                    <li key={patient.id}>
                      <Link
                        href="/dashboard/operator/patients"
                        className="group flex items-center gap-3 rounded-xl px-2.5 py-3 outline-none transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand/40"
                      >
                        <InitialsAvatar
                          name={patient.name}
                          image={patient.avatar}
                          className="size-11 text-[12px]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] leading-5 font-semibold text-ink transition-colors group-hover:text-brand">
                            {patient.name}
                          </p>
                          <p className="truncate text-xs leading-4 text-ink-muted">
                            {patient.age} yrs · {patient.gender} ·{" "}
                            {patient.reason}
                          </p>
                        </div>
                        <div className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
                          <span className="text-xs leading-4 font-semibold whitespace-nowrap text-ink">
                            {patient.time}
                          </span>
                          <span className="text-[11px] leading-4 text-ink-muted">
                            {patient.mode}
                          </span>
                        </div>
                        <StatusBadge status={patient.status} />
                        <ChevronRight
                          className="size-4 shrink-0 text-ink-muted/45 transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </Reveal>

          <Reveal delay={0.24}>
            <Panel
              title="Weekly earnings"
              description="Consultation revenue after the platform fee · Mon – Sun"
              icon={TrendingUp}
              action={
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] leading-4 font-semibold text-emerald-700">
                  <TrendingUp className="size-3.5" aria-hidden="true" />
                  +18.2%
                </span>
              }
            >
              <div
                role="img"
                aria-label={`Daily earnings this week: ${WEEKLY_EARNINGS.map(
                  (entry) => `${entry.day} ${formatMoney(entry.amount)}`
                ).join(", ")}`}
                className="flex h-[200px] items-stretch gap-2 sm:gap-3"
              >
                {WEEKLY_EARNINGS.map((entry, index) => {
                  const isToday = entry.day === "Sun"
                  const height = Math.max(
                    8,
                    Math.round((entry.amount / WEEK_PEAK) * 100)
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
                            isToday
                              ? "bg-brand"
                              : "bg-brand-soft/80"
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

              <dl className="mt-5 grid gap-2.5 border-t border-line/60 pt-5 sm:grid-cols-3">
                <div className="rounded-xl bg-surface/70 px-3.5 py-3">
                  <dt className="text-[10.5px] leading-3.5 font-semibold tracking-[0.08em] text-ink-muted/80 uppercase">
                    This month
                  </dt>
                  <dd className="mt-1 font-display text-lg leading-6 font-semibold text-ink">
                    {formatMoney(OPERATOR_MONTHLY_STATS.monthlyEarnings)}
                    <span className="ml-1.5 align-middle text-[11px] font-semibold text-emerald-700">
                      +{OPERATOR_MONTHLY_STATS.monthlyEarningsDelta}%
                    </span>
                  </dd>
                </div>
                <div className="rounded-xl bg-surface/70 px-3.5 py-3">
                  <dt className="text-[10.5px] leading-3.5 font-semibold tracking-[0.08em] text-ink-muted/80 uppercase">
                    Completed visits
                  </dt>
                  <dd className="mt-1 font-display text-lg leading-6 font-semibold text-ink">
                    {OPERATOR_MONTHLY_STATS.completedThisMonth}
                  </dd>
                </div>
                <div className="rounded-xl bg-surface/70 px-3.5 py-3">
                  <dt className="text-[10.5px] leading-3.5 font-semibold tracking-[0.08em] text-ink-muted/80 uppercase">
                    No-show rate
                  </dt>
                  <dd className="mt-1 font-display text-lg leading-6 font-semibold text-ink">
                    {OPERATOR_MONTHLY_STATS.noShowRate}%
                  </dd>
                </div>
              </dl>
            </Panel>
          </Reveal>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Reveal delay={0.22}>
            <Panel
              title="Up next"
              description={
                nextPatient
                  ? `${completedToday.length} of ${todayQueue.length} visits completed today`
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
                        {nextPatient.age} yrs · {nextPatient.gender} · Booking{" "}
                        {nextPatient.appointmentId}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <div className="flex items-center gap-2.5 rounded-xl border border-line/70 bg-surface/60 px-3 py-2.5">
                      <Clock
                        className="size-4 shrink-0 text-brand"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-[10.5px] leading-3.5 font-semibold tracking-[0.08em] text-ink-muted/80 uppercase">
                          Time
                        </p>
                        <p className="truncate text-[13px] leading-5 font-semibold text-ink">
                          {nextPatient.time}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 rounded-xl border border-line/70 bg-surface/60 px-3 py-2.5">
                      <NextModeIcon
                        className="size-4 shrink-0 text-brand"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-[10.5px] leading-3.5 font-semibold tracking-[0.08em] text-ink-muted/80 uppercase">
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

                  <div className="mt-3 rounded-xl border border-line/70 bg-surface/60 px-3.5 py-3">
                    <p className="text-[10.5px] leading-3.5 font-semibold tracking-[0.08em] text-ink-muted/80 uppercase">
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
                  title="Queue cleared"
                  description="Every patient scheduled for today has been seen. New bookings will show up here automatically."
                  className="py-6"
                />
              )}
            </Panel>
          </Reveal>

          <Reveal delay={0.28}>
            <Panel
              title="Upcoming slots"
              description="Your next bookable windows"
              icon={CalendarClock}
              contentClassName="p-5 sm:p-5"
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
                <ul className="flex flex-col gap-3">
                  {upcomingSlots.map((slot) => {
                    const SlotModeIcon =
                      slot.mode === "Online" ? Video : MapPin

                    return (
                      <li
                        key={slot.id}
                        className="flex items-center gap-3 rounded-xl border border-line/70 bg-surface/50 px-3 py-2.5"
                      >
                        <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-lg bg-white ring-1 ring-line/60">
                          <span className="text-[10px] leading-3 font-semibold tracking-[0.08em] text-brand uppercase">
                            {formatDate(slot.date, { year: false }).split(" ")[1]}
                          </span>
                          <span className="font-display text-base leading-4 font-semibold text-ink">
                            {formatDate(slot.date, { year: false }).split(" ")[0]}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] leading-4 font-semibold text-ink">
                            {formatTimeRange(slot.start, slot.end)}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] leading-4 text-ink-muted">
                            <SlotModeIcon
                              className="size-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            {slot.mode} · {formatMoney(slot.fee)}
                          </p>
                        </div>
                        <StatusBadge
                          status={slot.status}
                          dot={false}
                          className="px-2"
                        />
                      </li>
                    )
                  })}
                </ul>
              )}
            </Panel>
          </Reveal>

          <Reveal delay={0.34}>
            <section className="relative overflow-hidden rounded-2xl bg-brand p-5 text-white shadow-[0_18px_40px_-24px_rgba(0,89,92,0.9)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-14 -right-10 size-40 rounded-full bg-white/10 blur-2xl"
              />
              <p className="relative flex items-center gap-2 text-[11px] leading-4 font-semibold tracking-[0.14em] text-white/75 uppercase">
                <Wallet className="size-4" aria-hidden="true" />
                Next payout
              </p>
              <p className="relative mt-2.5 font-display text-[28px] leading-none font-semibold tracking-[-0.8px]">
                $1,840.00
              </p>
              <p className="relative mt-2 text-xs leading-5 text-white/75">
                Scheduled for{" "}
                {formatDate(OPERATOR_PRACTICE.nextPayoutDate, {
                  weekday: true,
                })}{" "}
                · SSLCommerz settlement
              </p>

              <div className="relative mt-4">
                <div className="flex items-center justify-between text-[11px] leading-4 font-semibold text-white/85">
                  <span>Weekly goal</span>
                  <span>
                    {formatMoney(WEEK_TOTAL)} /{" "}
                    {formatMoney(OPERATOR_PRACTICE.weeklyGoal)}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Weekly earnings goal"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={GOAL_PROGRESS}
                  className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15"
                >
                  <motion.span
                    initial={{ width: 0 }}
                    animate={{ width: `${GOAL_PROGRESS}%` }}
                    transition={{
                      duration: 0.8,
                      ease: DASH_EASE,
                      delay: 0.35,
                    }}
                    className="block h-full rounded-full bg-white"
                  />
                </div>
                <p className="mt-1.5 text-[11px] leading-4 text-white/70">
                  {GOAL_PROGRESS}% of this week&apos;s target reached.
                </p>
              </div>
            </section>
          </Reveal>
        </div>
      </div>
    </div>
  )
}
