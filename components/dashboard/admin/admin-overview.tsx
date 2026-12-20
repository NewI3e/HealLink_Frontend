"use client"

import * as React from "react"
import Link from "next/link"
import { motion } from "motion/react"
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  CreditCard,
  ShieldCheck,
  Stethoscope,
  TrendingUp,
  UsersRound,
  Wallet,
} from "lucide-react"
import { toast } from "sonner"

import { useDashboardStore } from "@/components/dashboard/dashboard-store"
import {
  DASH_EASE,
  Panel,
  ProgressBar,
  Reveal,
  SectionTitle,
  StatCard,
  StatusBadge,
  buttonClass,
} from "@/components/dashboard/ui"
import {
  ADMIN_ACTIVITY,
  ADMIN_TRANSACTIONS,
  DEPARTMENT_STATS,
  formatMoney,
  formatMoneyExact,
  PLATFORM_METRICS,
  REVENUE_SERIES,
  type ActivityItem,
  type VerificationRequest,
  type VerificationStatus,
} from "@/lib/dashboard-data"
import { cn } from "@/lib/utils"

const CHART_W = 600
const CHART_H = 200
const Y_MIN = 20000
const Y_MAX = 50000

const CHART_POINTS = REVENUE_SERIES.map((entry, index) => ({
  ...entry,
  x: (index / (REVENUE_SERIES.length - 1)) * CHART_W,
  y:
    12 +
    (1 - (entry.revenue - Y_MIN) / (Y_MAX - Y_MIN)) * (CHART_H - 24),
}))

const LINE_PATH = CHART_POINTS.map(
  (point, index) =>
    `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`
).join(" ")
const AREA_PATH = `${LINE_PATH} L${CHART_W},${CHART_H} L0,${CHART_H} Z`

const YEAR_TOTAL = REVENUE_SERIES.reduce(
  (sum, entry) => sum + entry.revenue,
  0
)
const MONTHLY_AVERAGE = Math.round(YEAR_TOTAL / REVENUE_SERIES.length)
const LATEST = REVENUE_SERIES[REVENUE_SERIES.length - 1]
const QUARTER_BASE = REVENUE_SERIES[REVENUE_SERIES.length - 4]
const QUARTER_DELTA = (
  ((LATEST.revenue - QUARTER_BASE.revenue) / QUARTER_BASE.revenue) *
  100
).toFixed(1)

const DEPARTMENT_TOTAL = DEPARTMENT_STATS.reduce(
  (sum, item) => sum + item.appointments,
  0
)
const TOP_DEPARTMENT_SHARE = Math.max(
  ...DEPARTMENT_STATS.map((item) => item.share)
)
const TOP_DEPARTMENT = [...DEPARTMENT_STATS].sort(
  (a, b) => b.share - a.share
)[0]

const ACTIVITY_TONE: Record<
  ActivityItem["tone"],
  { icon: typeof ShieldCheck; className: string }
> = {
  brand: { icon: BadgeCheck, className: "bg-brand-soft text-brand" },
  emerald: {
    icon: CreditCard,
    className: "bg-[#dcfce7] text-[#14532d] dark:bg-emerald-950/60 dark:text-emerald-200",
  },
  amber: {
    icon: ShieldCheck,
    className: "bg-[#fef3c7] text-[#78350f] dark:bg-amber-950/60 dark:text-amber-200",
  },
  terracotta: { icon: TrendingUp, className: "bg-[#f6e7dd] text-terracotta" },
}

const VERIFICATION_LABEL: Record<VerificationStatus, string> = {
  Pending: "Pending Review",
  Approved: "Approved",
  Rejected: "Rejected",
  Suspended: "Suspended",
}

const RECENT_TRANSACTIONS = [...ADMIN_TRANSACTIONS]
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, 5)

export function AdminOverview() {
  const { verifications, setVerificationStatus } = useDashboardStore()
  const pendingVerifications = verifications.filter(
    (request) => request.status === "Pending"
  ).length

  const orderedVerifications = [...verifications]
    .sort((a, b) => {
      const aPending = a.status === "Pending" ? 0 : 1
      const bPending = b.status === "Pending" ? 0 : 1
      if (aPending !== bPending) return aPending - bPending
      return b.submittedOn.localeCompare(a.submittedOn)
    })
    .slice(0, 4)

  function updateVerification(
    request: VerificationRequest,
    status: VerificationStatus
  ) {
    setVerificationStatus(request.id, status)

    const messages: Record<VerificationStatus, string> = {
      Pending: "Application reopened",
      Approved: "License approved",
      Rejected: "Application rejected",
      Suspended: "Specialist suspended",
    }

    toast.success(messages[status], {
      description: `${request.name} is now marked ${VERIFICATION_LABEL[status]}.`,
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          label="Platform Revenue"
          value={formatMoney(LATEST.revenue)}
          hint={`+${QUARTER_DELTA}% vs last quarter`}
          hintClassName="font-medium text-[#15803d] dark:text-emerald-400"
          icon={Wallet}
          tone="brand"
          delay={0.05}
        />
        <StatCard
          label="Total Users"
          value={PLATFORM_METRICS.totalUsers.toLocaleString("en-US")}
          hint={`${PLATFORM_METRICS.activePatients.toLocaleString("en-US")} Patients · ${(
            PLATFORM_METRICS.totalUsers - PLATFORM_METRICS.activePatients
          ).toLocaleString("en-US")} Doctors`}
          icon={UsersRound}
          tone="brand"
          delay={0.1}
        />
        <StatCard
          label="Active Appointments"
          value={PLATFORM_METRICS.activeAppointments}
          hint={`Top: ${TOP_DEPARTMENT.name} (${TOP_DEPARTMENT.share}%)`}
          icon={Activity}
          tone="brand"
          delay={0.15}
        />
        <StatCard
          label="Pending Licenses"
          value={pendingVerifications}
          hint="Requires credential audit"
          icon={ShieldCheck}
          tone="rating"
          delay={0.2}
        />
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <h2 className="font-display text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink">
            Doctor Verification &amp; Credential Queue
          </h2>
          <p className="text-xs leading-[18px] tracking-[0.1px] text-ink-muted sm:text-right">
            Inspect medical license documents before granting verified
            specialist status.
          </p>
        </div>

        <div className="overflow-hidden rounded-lg border border-line bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="h-[41px] border-b border-line bg-surface">
                  <th
                    scope="col"
                    className="w-[201px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Applicant
                  </th>
                  <th
                    scope="col"
                    className="w-[239px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Department &amp; Clinic
                  </th>
                  <th
                    scope="col"
                    className="w-[141px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    License ID
                  </th>
                  <th
                    scope="col"
                    className="w-[152px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-4 text-right text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Decision
                  </th>
                </tr>
              </thead>
              <tbody>
                {orderedVerifications.map((request) => (
                  <tr
                    key={request.id}
                    className="border-b border-line last:border-b-0"
                  >
                    <td className="px-4 py-3.5 align-middle">
                      <p className="text-sm leading-[21px] font-medium text-ink">
                        {request.name}
                      </p>
                      <p className="truncate text-xs leading-[18px] tracking-[0.1px] text-ink-muted">
                        {request.email}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-middle text-sm leading-[21px] text-ink-muted">
                      {request.department} · {request.hospital}
                    </td>
                    <td className="px-4 py-3.5 align-middle font-mono text-[13px] leading-[18px] text-ink">
                      {request.licenseNo}
                    </td>
                    <td className="px-4 py-3.5 align-middle">
                      <StatusBadge
                        status={VERIFICATION_LABEL[request.status]}
                        className="max-w-full"
                      />
                    </td>
                    <td className="px-4 py-3.5 align-middle">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {request.status === "Pending" ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                updateVerification(request, "Approved")
                              }
                              className={buttonClass(
                                "primary",
                                "sm",
                                "h-[26px] px-3 text-[11px] tracking-[0.3px]"
                              )}
                            >
                              Approve License
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateVerification(request, "Rejected")
                              }
                              className={buttonClass(
                                "danger",
                                "sm",
                                "h-7 px-3 text-[11px] tracking-[0.3px]"
                              )}
                            >
                              Reject
                            </button>
                          </>
                        ) : request.status === "Approved" ? (
                          <button
                            type="button"
                            onClick={() =>
                              updateVerification(request, "Suspended")
                            }
                            className={buttonClass(
                              "outline",
                              "sm",
                              "h-7 px-3 text-[11px] tracking-[0.3px]"
                            )}
                          >
                            Suspend
                          </button>
                        ) : request.status === "Suspended" ? (
                          <button
                            type="button"
                            onClick={() =>
                              updateVerification(request, "Approved")
                            }
                            className={buttonClass(
                              "primary",
                              "sm",
                              "h-[26px] px-3 text-[11px] tracking-[0.3px]"
                            )}
                          >
                            Reactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              updateVerification(request, "Approved")
                            }
                            className={buttonClass(
                              "outline",
                              "sm",
                              "h-7 px-3 text-[11px] tracking-[0.3px]"
                            )}
                          >
                            Approve License
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle title="Transaction Audit (SSLCommerz & Stripe)" />

        <div className="overflow-hidden rounded-lg border border-line bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="h-[41px] border-b border-line bg-surface">
                  <th
                    scope="col"
                    className="w-[229px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Transaction ID
                  </th>
                  <th
                    scope="col"
                    className="w-[202px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Booking Ref
                  </th>
                  <th
                    scope="col"
                    className="w-[202px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Gateway
                  </th>
                  <th
                    scope="col"
                    className="w-[208px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Payment Status
                  </th>
                  <th
                    scope="col"
                    className="px-4 text-right text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {RECENT_TRANSACTIONS.map((transaction) => (
                  <tr
                    key={transaction.id}
                    className="border-b border-line last:border-b-0"
                  >
                    <td className="px-4 py-4 align-middle font-mono text-[13px] leading-[18px] text-ink">
                      {transaction.id}
                    </td>
                    <td className="px-4 py-4 align-middle font-mono text-[13px] leading-[18px] text-ink-muted">
                      {transaction.appointmentId}
                    </td>
                    <td className="px-4 py-4 align-middle text-sm leading-[21px] text-ink">
                      {transaction.gateway}
                    </td>
                    <td className="px-4 py-4 align-middle">
                      <StatusBadge
                        status={transaction.status}
                        className="h-[18px] px-[10px] leading-[14px]"
                      />
                    </td>
                    <td className="px-4 py-4 text-right align-middle text-xs leading-4 font-semibold tracking-[0.2px] text-ink">
                      {formatMoneyExact(transaction.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <Reveal delay={0.18}>
            <Panel
              title="Revenue overview"
              description="Booked consultation value across 2026 · Jan – Dec"
              icon={TrendingUp}
              action={
                <div className="text-right">
                  <p className="font-display text-base leading-5 font-semibold tracking-[-0.2px] text-ink">
                    {formatMoney(LATEST.revenue)}
                  </p>
                  <p className="text-[11px] leading-4 text-ink-muted">
                    December revenue
                  </p>
                </div>
              }
            >
              <div
                role="img"
                aria-label={`Monthly booking revenue for 2026: ${REVENUE_SERIES.map(
                  (entry) => `${entry.month} ${formatMoney(entry.revenue)}`
                ).join(", ")}`}
                className="relative h-[220px] w-full"
              >
                <svg
                  viewBox={`0 0 ${CHART_W} ${CHART_H}`}
                  preserveAspectRatio="none"
                  className="absolute inset-0 size-full"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient
                      id="dash-revenue-area"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#00595c" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#00595c" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  {[0.25, 0.5, 0.75].map((ratio) => (
                    <line
                      key={ratio}
                      x1="0"
                      x2={CHART_W}
                      y1={CHART_H * ratio}
                      y2={CHART_H * ratio}
                      stroke="#bec9c9"
                      strokeOpacity="0.55"
                      strokeDasharray="4 6"
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                  <line
                    x1="0"
                    x2={CHART_W}
                    y1={CHART_H - 0.5}
                    y2={CHART_H - 0.5}
                    stroke="#bec9c9"
                    vectorEffect="non-scaling-stroke"
                  />

                  <motion.path
                    d={AREA_PATH}
                    fill="url(#dash-revenue-area)"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.8, delay: 0.25, ease: "easeOut" }}
                  />
                  <motion.path
                    d={LINE_PATH}
                    fill="none"
                    stroke="#00595c"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{
                      duration: 1.15,
                      ease: DASH_EASE,
                      delay: 0.15,
                    }}
                  />
                </svg>

                {CHART_POINTS.map((point, index) => (
                  <motion.span
                    key={point.month}
                    aria-hidden="true"
                    title={`${point.month}: ${formatMoney(point.revenue)}`}
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{
                      duration: 0.3,
                      delay: 0.35 + index * 0.055,
                    }}
                    style={{
                      left: `${(point.x / CHART_W) * 100}%`,
                      top: `${(point.y / CHART_H) * 100}%`,
                    }}
                    className={cn(
                      "absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand shadow-sm",
                      index === CHART_POINTS.length - 1
                        ? "size-3.5 ring-4 ring-brand/15"
                        : "size-2.5"
                    )}
                  />
                ))}
              </div>

              <div
                aria-hidden="true"
                className="relative mt-2 h-4 w-full"
              >
                {CHART_POINTS.map((point, index) => {
                  const isLast = index === CHART_POINTS.length - 1
                  const isFirst = index === 0
                  const hiddenOnMobile = !isLast && index % 2 === 1

                  return (
                    <span
                      key={point.month}
                      style={{
                        left: `${(point.x / CHART_W) * 100}%`,
                      }}
                      className={cn(
                        "absolute top-0 text-[10.5px] leading-4 font-medium text-ink-muted/80",
                        isFirst && "translate-x-0",
                        isLast
                          ? "-translate-x-full font-semibold text-brand"
                          : "-translate-x-1/2",
                        hiddenOnMobile && "hidden sm:block"
                      )}
                    >
                      {point.month}
                    </span>
                  )
                })}
              </div>

              <dl className="mt-5 grid gap-2.5 border-t border-line pt-5 sm:grid-cols-3">
                <div className="rounded-md bg-surface px-3.5 py-3">
                  <dt className="text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink-muted">
                    2026 total
                  </dt>
                  <dd className="mt-1 font-display text-lg leading-6 font-semibold text-ink">
                    {formatMoney(YEAR_TOTAL)}
                  </dd>
                </div>
                <div className="rounded-md bg-surface px-3.5 py-3">
                  <dt className="text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink-muted">
                    Monthly average
                  </dt>
                  <dd className="mt-1 font-display text-lg leading-6 font-semibold text-ink">
                    {formatMoney(MONTHLY_AVERAGE)}
                  </dd>
                </div>
                <div className="rounded-md bg-surface px-3.5 py-3">
                  <dt className="text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink-muted">
                    Growth since Jan
                  </dt>
                  <dd className="mt-1 font-display text-lg leading-6 font-semibold text-ink">
                    +
                    {(
                      ((LATEST.revenue - REVENUE_SERIES[0].revenue) /
                        REVENUE_SERIES[0].revenue) *
                      100
                    ).toFixed(1)}
                    %
                  </dd>
                </div>
              </dl>
            </Panel>
          </Reveal>

          <Reveal delay={0.24}>
            <Panel
              title="Latest platform activity"
              description="Verification, payment and booking events across HealLink"
              icon={Activity}
              action={
                <Link
                  href="/dashboard/admin/transactions"
                  className="inline-flex items-center gap-1 rounded text-xs font-semibold text-brand underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
                >
                  View transactions
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            >
              <ol className="flex flex-col gap-4">
                {ADMIN_ACTIVITY.map((item, index) => {
                  const tone = ACTIVITY_TONE[item.tone]
                  const ToneIcon = tone.icon

                  return (
                    <motion.li
                      key={item.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.35,
                        ease: DASH_EASE,
                        delay: 0.1 + index * 0.05,
                      }}
                      className="flex items-start gap-3"
                    >
                      <span
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-md",
                          tone.className
                        )}
                      >
                        <ToneIcon className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                          <p className="text-[13px] leading-5 font-semibold text-ink">
                            {item.title}
                          </p>
                          <p className="text-[11px] leading-4 whitespace-nowrap text-ink-muted/75">
                            {item.time}
                          </p>
                        </div>
                        <p className="mt-0.5 text-xs leading-5 text-ink-muted">
                          {item.detail}
                        </p>
                      </div>
                    </motion.li>
                  )
                })}
              </ol>
            </Panel>
          </Reveal>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <Reveal delay={0.22}>
            <Panel
              title="Appointments by department"
              description={`${DEPARTMENT_TOTAL.toLocaleString("en-US")} visits booked in 2026`}
              icon={Stethoscope}
            >
              <ul className="flex flex-col gap-4">
                {DEPARTMENT_STATS.map((department, index) => (
                  <li key={department.name}>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-[13px] leading-5 font-semibold text-ink">
                        {department.name}
                      </p>
                      <p className="shrink-0 text-xs leading-4 text-ink-muted">
                        <span className="font-semibold text-ink">
                          {department.appointments}
                        </span>{" "}
                        · {department.share}%
                      </p>
                    </div>
                    <ProgressBar
                      value={(department.share / TOP_DEPARTMENT_SHARE) * 100}
                      label={`${department.name}: ${department.share}% of appointments`}
                      delay={0.2 + index * 0.07}
                      className="mt-2 h-1.5"
                      barClassName={
                        index === 0
                          ? "bg-brand"
                          : index === 1
                            ? "bg-terracotta/80"
                            : "bg-brand/45"
                      }
                    />
                  </li>
                ))}
              </ul>

              <div className="mt-5 flex items-center justify-between gap-3 rounded-md bg-surface px-3.5 py-3">
                <div>
                  <p className="text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink-muted">
                    Verified specialists
                  </p>
                  <p className="mt-0.5 font-display text-lg leading-6 font-semibold text-ink">
                    {PLATFORM_METRICS.verifiedSpecialists}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink-muted">
                    Platform fee
                  </p>
                  <p className="mt-0.5 font-display text-lg leading-6 font-semibold text-ink">
                    {PLATFORM_METRICS.platformFeePercent}%
                  </p>
                </div>
              </div>
            </Panel>
          </Reveal>

          <Reveal delay={0.28}>
            <section className="relative overflow-hidden rounded-lg bg-brand p-5 text-white">
              <p className="relative flex items-center gap-2 text-[11px] leading-4 font-semibold tracking-[0.14em] text-white/75 uppercase">
                <ShieldCheck className="size-4" aria-hidden="true" />
                Trust &amp; safety
              </p>
              <p className="relative mt-2.5 font-display text-xl leading-6 font-semibold tracking-[-0.4px]">
                {pendingVerifications > 0
                  ? `${pendingVerifications} doctor ${pendingVerifications === 1 ? "application is" : "applications are"} waiting for review`
                  : "All doctor applications are reviewed"}
              </p>
              <p className="relative mt-2 text-xs leading-5 text-white/75">
                Inspect BMDC registrations, board certificates and identity
                documents before a specialist can accept patients.
              </p>
              <Link
                href="/dashboard/admin/verification"
                className="relative mt-4 inline-flex h-9 items-center justify-center gap-2 rounded-md bg-white px-3.5 text-xs leading-4 font-semibold text-brand transition-colors outline-none hover:bg-brand-soft focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-brand"
              >
                Open verification queue
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </section>
          </Reveal>
        </div>
      </div>
    </div>
  )
}
