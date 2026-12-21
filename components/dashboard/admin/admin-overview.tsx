"use client"

import * as React from "react"
import Link from "next/link"
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CreditCard,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  UsersRound,
  Wallet,
} from "lucide-react"
import { toast } from "sonner"

import {
  EmptyState,
  Panel,
  ProgressBar,
  Reveal,
  SectionTitle,
  StatCard,
  StatusBadge,
  buttonClass,
} from "@/components/dashboard/ui"
import {
  adminApi,
  ApiError,
  type AdminOverviewData,
  type AdminTransactionRecord,
  type BackendDoctor,
  type DoctorVerificationPayload,
} from "@/lib/api"
import { formatLongDate, formatMoney, formatMoneyExact } from "@/lib/dashboard-data"

function getDoctorName(doctor: BackendDoctor): string {
  if (typeof doctor.userId === "object" && doctor.userId?.name) {
    return doctor.userId.name
  }
  return doctor.clinic?.name || "Medical Specialist"
}

function getDoctorEmail(doctor: BackendDoctor): string {
  if (typeof doctor.userId === "object" && doctor.userId?.email) {
    return doctor.userId.email
  }
  return ""
}

function getDoctorStatusLabel(doctor: BackendDoctor): string {
  if (doctor.isSuspended) return "Suspended"
  if (doctor.verificationStatus === "APPROVED") return "Approved"
  if (doctor.verificationStatus === "REJECTED") return "Rejected"
  return "Pending Review"
}

function formatPaymentStatus(status: AdminTransactionRecord["status"]): string {
  switch (status) {
    case "PAID":
      return "Paid"
    case "FAILED":
      return "Failed"
    case "CANCELLED":
      return "Cancelled"
    default:
      return "Unpaid"
  }
}

export function AdminOverview() {
  const [overview, setOverview] = React.useState<AdminOverviewData | null>(null)
  const [doctors, setDoctors] = React.useState<BackendDoctor[]>([])
  const [transactions, setTransactions] = React.useState<
    AdminTransactionRecord[]
  >([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [busyDoctorId, setBusyDoctorId] = React.useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = React.useState(0)

  React.useEffect(() => {
    let active = true

    Promise.all([
      adminApi.overview(),
      adminApi.doctors({ limit: 20 }),
      adminApi.transactions({ limit: 5 }),
    ])
      .then(([overviewData, doctorsRes, txRes]) => {
        if (!active) return
        setOverview(overviewData)
        setDoctors(doctorsRes.doctors)
        setTransactions(txRes.transactions)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load admin overview from the server."
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadNonce])

  async function handleDoctorDecision(
    doctor: BackendDoctor,
    payload: DoctorVerificationPayload,
    successTitle: string
  ) {
    setBusyDoctorId(doctor._id)
    try {
      const updated = await adminApi.updateDoctorVerification(
        doctor._id,
        payload
      )
      setDoctors((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      )
      const freshOverview = await adminApi.overview().catch(() => null)
      if (freshOverview) setOverview(freshOverview)
      toast.success(successTitle, {
        description: `${getDoctorName(updated)} is now ${getDoctorStatusLabel(updated)}.`,
      })
    } catch (err) {
      toast.error("Could not update specialist", {
        description:
          err instanceof ApiError ? err.message : "Please try again.",
      })
    } finally {
      setBusyDoctorId(null)
    }
  }

  const orderedDoctors = [...doctors]
    .sort((a, b) => {
      const aPending =
        !a.isSuspended && a.verificationStatus === "PENDING" ? 0 : 1
      const bPending =
        !b.isSuspended && b.verificationStatus === "PENDING" ? 0 : 1
      if (aPending !== bPending) return aPending - bPending
      return (b.createdAt ?? "").localeCompare(a.createdAt ?? "")
    })
    .slice(0, 4)

  const pendingVerifications = overview?.doctors.pendingVerifications ?? 0
  const topSpecialties = overview?.topSpecialties ?? []
  const maxSpecialtyCount = Math.max(
    1,
    ...topSpecialties.map((item) => item.doctorCount)
  )
  const totalDoctorsInTop = topSpecialties.reduce(
    (sum, item) => sum + item.doctorCount,
    0
  )

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-line bg-card py-20">
        <LoaderCircle
          className="size-6 animate-spin text-brand"
          aria-hidden="true"
        />
        <p className="text-sm text-ink-muted">
          Loading platform analytics from database...
        </p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-line bg-card px-6 py-16 text-center">
        <AlertCircle className="size-7 text-danger" aria-hidden="true" />
        <p className="font-display text-base font-semibold text-ink">
          Unable to load admin overview
        </p>
        <p className="max-w-md text-xs text-ink-muted">{error}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true)
            setError(null)
            setReloadNonce((n) => n + 1)
          }}
          className={buttonClass("primary", "sm")}
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Retry
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          label="Platform Revenue"
          value={formatMoney(overview?.revenue.totalRevenue ?? 0)}
          hint={`${overview?.revenue.paidCount ?? 0} paid · Fee ${formatMoney(overview?.revenue.totalPlatformFee ?? 0)}`}
          icon={Wallet}
          tone="brand"
          delay={0.05}
        />
        <StatCard
          label="Total Users"
          value={(overview?.users.totalUsers ?? 0).toLocaleString("en-US")}
          hint={`${overview?.users.byRole.USER ?? 0} Patients · ${overview?.users.byRole.OPERATOR ?? 0} Doctors`}
          icon={UsersRound}
          tone="brand"
          delay={0.1}
        />
        <StatCard
          label="Active Appointments"
          value={(overview?.appointments.activeAppointments ?? 0).toLocaleString(
            "en-US"
          )}
          hint={`${overview?.appointments.openSlots ?? 0} open slots available`}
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

      {/* Doctor Verification Queue */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <h2 className="font-display text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink">
            Doctor Verification &amp; Credential Queue
          </h2>
          <Link
            href="/dashboard/admin/verification"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
          >
            Open full queue
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="overflow-hidden rounded-lg border border-line bg-card">
          {orderedDoctors.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No doctor applications yet"
              description="Specialist applications will appear here as soon as doctors submit their Clinic & Specialty Profile."
              className="py-12"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-left">
                <thead>
                  <tr className="h-[41px] border-b border-line bg-surface">
                    <th
                      scope="col"
                      className="w-[220px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                    >
                      Applicant
                    </th>
                    <th
                      scope="col"
                      className="w-[240px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                    >
                      Department &amp; Clinic
                    </th>
                    <th
                      scope="col"
                      className="w-[150px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                    >
                      License ID
                    </th>
                    <th
                      scope="col"
                      className="w-[150px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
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
                  {orderedDoctors.map((doctor) => {
                    const name = getDoctorName(doctor)
                    const email = getDoctorEmail(doctor)
                    const statusLabel = getDoctorStatusLabel(doctor)
                    const isBusy = busyDoctorId === doctor._id

                    return (
                      <tr
                        key={doctor._id}
                        className="border-b border-line last:border-b-0"
                      >
                        <td className="px-4 py-3.5 align-middle">
                          <p className="text-sm leading-[21px] font-medium text-ink">
                            {name}
                          </p>
                          {email ? (
                            <p className="truncate text-xs leading-[18px] tracking-[0.1px] text-ink-muted">
                              {email}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3.5 align-middle text-sm leading-[21px] text-ink-muted">
                          {[
                            doctor.departmentName || doctor.specialty,
                            doctor.clinic?.name,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </td>
                        <td className="px-4 py-3.5 align-middle font-mono text-[13px] leading-[18px] text-ink">
                          {doctor.registrationNo || "—"}
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <StatusBadge
                            status={statusLabel}
                            className="max-w-full"
                          />
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {!doctor.isSuspended &&
                            doctor.verificationStatus === "PENDING" ? (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleDoctorDecision(
                                      doctor,
                                      {
                                        verificationStatus: "APPROVED",
                                        isVerified: true,
                                      },
                                      "License approved"
                                    )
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
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleDoctorDecision(
                                      doctor,
                                      {
                                        verificationStatus: "REJECTED",
                                        isVerified: false,
                                      },
                                      "Application rejected"
                                    )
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
                            ) : doctor.isSuspended ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleDoctorDecision(
                                    doctor,
                                    { isSuspended: false },
                                    "Specialist reactivated"
                                  )
                                }
                                className={buttonClass(
                                  "primary",
                                  "sm",
                                  "h-[26px] px-3 text-[11px] tracking-[0.3px]"
                                )}
                              >
                                Reactivate
                              </button>
                            ) : doctor.verificationStatus === "APPROVED" ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleDoctorDecision(
                                    doctor,
                                    { isSuspended: true },
                                    "Specialist suspended"
                                  )
                                }
                                className={buttonClass(
                                  "outline",
                                  "sm",
                                  "h-7 px-3 text-[11px] tracking-[0.3px]"
                                )}
                              >
                                Suspend
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleDoctorDecision(
                                    doctor,
                                    {
                                      verificationStatus: "APPROVED",
                                      isVerified: true,
                                    },
                                    "License approved"
                                  )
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
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Recent Transactions */}
      <section className="flex flex-col gap-3">
        <SectionTitle
          title="Transaction Audit (SSLCommerz & Stripe)"
          action={
            <Link
              href="/dashboard/admin/transactions"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
            >
              All transactions
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          }
        />

        <div className="overflow-hidden rounded-lg border border-line bg-card">
          {transactions.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title="No transactions recorded yet"
              description="Payments processed through SSLCommerz or Stripe will appear here."
              className="py-10"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left">
                <thead>
                  <tr className="h-[41px] border-b border-line bg-surface">
                    <th className="px-4 text-xs font-semibold tracking-[0.2px] text-ink-muted">
                      Transaction ID
                    </th>
                    <th className="px-4 text-xs font-semibold tracking-[0.2px] text-ink-muted">
                      Patient
                    </th>
                    <th className="px-4 text-xs font-semibold tracking-[0.2px] text-ink-muted">
                      Specialist
                    </th>
                    <th className="px-4 text-xs font-semibold tracking-[0.2px] text-ink-muted">
                      Gateway
                    </th>
                    <th className="px-4 text-xs font-semibold tracking-[0.2px] text-ink-muted">
                      Date
                    </th>
                    <th className="px-4 text-xs font-semibold tracking-[0.2px] text-ink-muted">
                      Amount
                    </th>
                    <th className="px-4 text-right text-xs font-semibold tracking-[0.2px] text-ink-muted">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => {
                    const dateStr = (tx.paidAt || tx.createdAt || "").slice(
                      0,
                      10
                    )
                    return (
                      <tr
                        key={tx._id}
                        className="border-b border-line last:border-b-0"
                      >
                        <td className="px-4 py-3 font-mono text-[13px] text-ink">
                          {tx.transactionId}
                        </td>
                        <td className="px-4 py-3 text-sm text-ink">
                          {tx.patient?.name ?? "Patient"}
                        </td>
                        <td className="px-4 py-3 text-sm text-ink-muted">
                          {tx.doctor?.name ?? tx.doctor?.specialty ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-ink">
                          {tx.gateway === "STRIPE" ? "Stripe" : "SSLCommerz"}
                        </td>
                        <td className="px-4 py-3 text-xs text-ink-muted">
                          {dateStr ? formatLongDate(dateStr) : "—"}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-ink tabular-nums">
                          {formatMoneyExact(tx.amount)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <StatusBadge status={formatPaymentStatus(tx.status)} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Bottom analytics: Gateway Breakdown + Top Specialties */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Reveal delay={0.18}>
          <Panel
            title="Revenue breakdown"
            description="Paid transactions across SSLCommerz and Stripe"
            icon={Wallet}
          >
            <dl className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-md bg-surface px-3.5 py-3">
                <dt className="text-[11px] font-semibold text-ink-muted">
                  Gross Revenue
                </dt>
                <dd className="mt-1 font-display text-lg font-semibold text-ink">
                  {formatMoney(overview?.revenue.totalRevenue ?? 0)}
                </dd>
              </div>
              <div className="rounded-md bg-surface px-3.5 py-3">
                <dt className="text-[11px] font-semibold text-ink-muted">
                  Platform Fee
                </dt>
                <dd className="mt-1 font-display text-lg font-semibold text-ink">
                  {formatMoney(overview?.revenue.totalPlatformFee ?? 0)}
                </dd>
              </div>
              <div className="rounded-md bg-surface px-3.5 py-3">
                <dt className="text-[11px] font-semibold text-ink-muted">
                  Doctor Payouts
                </dt>
                <dd className="mt-1 font-display text-lg font-semibold text-ink">
                  {formatMoney(overview?.revenue.totalDoctorEarning ?? 0)}
                </dd>
              </div>
            </dl>

            {(overview?.revenue.byGateway.length ?? 0) === 0 ? (
              <p className="mt-4 text-xs text-ink-muted">
                No paid gateway settlements yet.
              </p>
            ) : (
              <ul className="mt-4 flex flex-col gap-2.5">
                {overview?.revenue.byGateway.map((gw) => (
                  <li
                    key={gw.gateway}
                    className="flex items-center justify-between rounded-md border border-line px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-semibold text-ink">
                      {gw.gateway === "STRIPE" ? "Stripe" : "SSLCommerz"} (
                      {gw.count} {gw.count === 1 ? "payment" : "payments"})
                    </span>
                    <span className="font-semibold text-brand tabular-nums">
                      {formatMoneyExact(gw.totalAmount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </Reveal>

        <Reveal delay={0.22}>
          <Panel
            title="Top specialties"
            description={`${totalDoctorsInTop} specialists across top departments`}
            icon={Stethoscope}
          >
            {topSpecialties.length === 0 ? (
              <p className="text-xs text-ink-muted">
                No specialist profiles registered yet.
              </p>
            ) : (
              <ul className="flex flex-col gap-4">
                {topSpecialties.map((item, index) => (
                  <li key={item.name}>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-[13px] leading-5 font-semibold text-ink">
                        {item.name}
                      </p>
                      <p className="shrink-0 text-xs leading-4 text-ink-muted">
                        <span className="font-semibold text-ink">
                          {item.doctorCount}
                        </span>{" "}
                        {item.doctorCount === 1 ? "doctor" : "doctors"} · avg{" "}
                        {formatMoney(item.avgFee)}
                      </p>
                    </div>
                    <ProgressBar
                      value={(item.doctorCount / maxSpecialtyCount) * 100}
                      label={`${item.name}: ${item.doctorCount} doctors`}
                      delay={0.15 + index * 0.05}
                      className="mt-2 h-1.5"
                      barClassName={
                        index === 0 ? "bg-brand" : "bg-brand/50"
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </Reveal>
      </div>
    </div>
  )
}
