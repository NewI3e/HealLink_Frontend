"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  LoaderCircle,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Video,
  XCircle,
} from "lucide-react"

import {
  ApiError,
  appointmentApi,
  paymentApi,
  readStoredAuthToken,
  type BackendAppointment,
  type BackendPayment,
} from "@/lib/api"
import {
  formatDate,
  formatMoneyExact,
  formatTimeRange,
} from "@/lib/dashboard-data"
import { cn } from "@/lib/utils"

export type PaymentResultKind = "success" | "fail" | "cancel"

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback
}

function formatDateTime(value?: string | null): string {
  if (!value) return "—"
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return "—"

  return parsed.toLocaleString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

function StatusPill({ status }: { status: string }) {
  const positive = status === "PAID" || status === "CONFIRMED" || status === "COMPLETED"
  const negative = status === "FAILED" || status === "CANCELLED"

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold",
        positive
          ? "bg-[#dcfce7] text-[#14532d] dark:bg-emerald-950/70 dark:text-emerald-300"
          : negative
            ? "bg-[#fee2e2] text-[#991b1b] dark:bg-red-950/70 dark:text-red-300"
            : "bg-[#fef3c7] text-[#78350f] dark:bg-amber-950/70 dark:text-amber-300"
      )}
    >
      {positive ? (
        <CheckCircle2 className="size-3.5" aria-hidden="true" />
      ) : negative ? (
        <XCircle className="size-3.5" aria-hidden="true" />
      ) : (
        <Clock className="size-3.5" aria-hidden="true" />
      )}
      {status}
    </span>
  )
}

function AppointmentSummary({ appointment }: { appointment: BackendAppointment }) {
  const online = appointment.mode === "ONLINE"
  const ModeIcon = online ? Video : MapPin

  return (
    <div className="rounded-xl border border-line bg-page p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-[0.4px] text-ink-muted uppercase">
          Appointment
        </span>
        <span className="font-mono text-xs font-semibold text-brand">
          {appointment.appointmentCode}
        </span>
      </div>

      <div className="mt-3 flex flex-col gap-2 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="font-semibold text-ink">{appointment.doctorName}</span>
          <StatusPill status={appointment.status} />
        </div>
        <p className="text-xs text-ink-muted">{appointment.departmentName}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            {formatDate(appointment.date, { weekday: true })}
          </span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Clock className="size-3.5" aria-hidden="true" />
            {formatTimeRange(appointment.startTime, appointment.endTime)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ModeIcon className="size-3.5" aria-hidden="true" />
            {online ? "Online consultation" : "In-person visit"}
          </span>
        </div>
      </div>

      <dl className="mt-4 flex flex-col gap-1.5 border-t border-line pt-3 text-xs">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-ink-muted">Consultation fee</dt>
          <dd className="font-medium text-ink tabular-nums">
            {formatMoneyExact(appointment.consultationFee)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-ink-muted">Platform fee</dt>
          <dd className="font-medium text-ink tabular-nums">
            {formatMoneyExact(appointment.platformFee)}
          </dd>
        </div>
        <div className="mt-1 flex items-center justify-between gap-3 border-t border-line pt-2">
          <dt className="font-semibold text-ink">Total payable</dt>
          <dd className="font-display text-base font-bold text-ink tabular-nums">
            {formatMoneyExact(appointment.totalPayable)}
          </dd>
        </div>
      </dl>
    </div>
  )
}

function PaymentDetails({ payment }: { payment: BackendPayment }) {
  return (
    <dl className="grid gap-x-6 gap-y-2 rounded-xl border border-line bg-page p-4 text-xs sm:grid-cols-2">
      <div className="flex flex-col gap-0.5">
        <dt className="text-ink-muted">Transaction ID</dt>
        <dd className="font-mono text-[11px] font-semibold break-all text-ink">
          {payment.transactionId}
        </dd>
      </div>
      <div className="flex flex-col gap-0.5">
        <dt className="text-ink-muted">Payment status</dt>
        <dd>
          <StatusPill status={payment.status} />
        </dd>
      </div>
      <div className="flex flex-col gap-0.5">
        <dt className="text-ink-muted">Gateway / method</dt>
        <dd className="font-medium text-ink">
          {payment.gateway === "STRIPE" ? "Stripe" : "SSLCommerz"} ·{" "}
          {payment.paymentMethod}
        </dd>
      </div>
      <div className="flex flex-col gap-0.5">
        <dt className="text-ink-muted">Amount</dt>
        <dd className="font-medium text-ink tabular-nums">
          {formatMoneyExact(payment.amount)}
          {payment.currency ? ` (${payment.currency})` : ""}
        </dd>
      </div>
      {payment.paidAt ? (
        <div className="flex flex-col gap-0.5">
          <dt className="text-ink-muted">Paid on</dt>
          <dd className="font-medium text-ink">{formatDateTime(payment.paidAt)}</dd>
        </div>
      ) : null}
    </dl>
  )
}

export function PaymentResult({ kind }: { kind: PaymentResultKind }) {
  const searchParams = useSearchParams()
  const transactionId = searchParams.get("transactionId") ?? ""
  const queryAppointmentId = searchParams.get("appointmentId") ?? ""
  const queryStatus = (searchParams.get("status") ?? "").toUpperCase()
  const queryMessage = searchParams.get("message") ?? ""

  const [result, setResult] = React.useState<{
    key: string
    payment: BackendPayment | null
    appointment: BackendAppointment | null
    error: string | null
  } | null>(null)
  const [reloadKey, setReloadKey] = React.useState(0)
  const loadKey = `${transactionId}|${queryAppointmentId}|${reloadKey}`

  React.useEffect(() => {
    if (!transactionId) return

    let active = true

    paymentApi
      .getByTransactionId(transactionId)
      .then(async (record) => {
        let details: BackendAppointment | null = null
        const appointmentId =
          queryAppointmentId || String(record.appointmentId || "")

        if (appointmentId && readStoredAuthToken()) {
          try {
            details = await appointmentApi.getById(appointmentId)
          } catch {
            // The appointment lookup needs the patient session; the payment
            // record above is enough to confirm the transaction.
          }
        }

        if (!active) return
        setResult({
          key: loadKey,
          payment: record,
          appointment: details,
          error: null,
        })
      })
      .catch((cause) => {
        if (!active) return
        setResult({
          key: loadKey,
          payment: null,
          appointment: null,
          error: getErrorMessage(
            cause,
            "We couldn't load this payment record. If you were charged, please contact support with your transaction ID."
          ),
        })
      })

    return () => {
      active = false
    }
  }, [loadKey, queryAppointmentId, transactionId])

  const resultReady = result?.key === loadKey
  const loading = Boolean(transactionId) && !resultReady
  const payment = resultReady ? result.payment : null
  const appointment = resultReady ? result.appointment : null
  const error = resultReady ? result.error : null

  const verifying = Boolean(transactionId) && loading
  // A payment is only marked confirmed when the backend record says PAID.
  const confirmedStatus =
    payment?.status ?? (transactionId ? "" : queryStatus)
  const paid = kind === "success" && confirmedStatus === "PAID"
  const successButPending = kind === "success" && !paid

  const tone = paid
    ? "success"
    : successButPending
      ? "pending"
      : kind === "cancel"
        ? "pending"
        : "error"

  const title = paid
    ? "Payment successful"
    : kind === "success"
      ? verifying
        ? "Verifying your payment…"
        : error
          ? "Couldn't verify this payment"
          : "Payment confirmation pending"
      : kind === "cancel"
        ? "Payment cancelled"
        : "Payment failed"

  const description = paid
    ? "Your consultation is confirmed. Keep your appointment code handy and arrive a few minutes early for your visit."
    : kind === "success"
      ? verifying
        ? "Please wait while we confirm your transaction with the payment gateway."
        : error
          ? "We couldn't retrieve this transaction from the server. If money left your account, please refresh this page or contact support with your transaction ID."
          : `We haven't received a confirmed payment for this appointment yet${
              confirmedStatus ? ` (current status: ${confirmedStatus})` : ""
            }. If money left your account, refresh this page in a moment or contact support with your transaction ID.`
      : kind === "cancel"
        ? queryMessage ||
          "The payment was cancelled before it completed. Your slot is still held until the payment window expires, so you can try again."
        : queryMessage ||
          "The payment didn't go through. No money was deducted for this attempt — your slot is held until the payment window expires, so you can try again."

  const Icon = paid
    ? CheckCircle2
    : successButPending
      ? AlertCircle
      : kind === "cancel"
        ? Clock
        : XCircle

  const retryHref = appointment
    ? `/specialists/${appointment.doctorId}`
    : "/specialists"

  return (
    <main className="min-h-[calc(100svh-64px)] bg-page py-8 sm:py-10">
      <div className="mx-auto max-w-[720px] px-4 sm:px-6">
        <Link
          href={retryHref}
          className="inline-flex items-center gap-1.5 rounded text-sm font-semibold text-ink-muted transition-colors hover:text-brand focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Specialist
        </Link>

        <section className="mt-5 rounded-xl border border-line bg-card p-6 sm:p-7">
          <div className="flex items-start gap-4">
            <span
              className={cn(
                "flex size-12 shrink-0 items-center justify-center rounded-full",
                tone === "success"
                  ? "bg-[#dcfce7] text-[#15803d] dark:bg-emerald-950/70 dark:text-emerald-300"
                  : tone === "pending"
                    ? "bg-[#fef3c7] text-[#b45309] dark:bg-amber-950/70 dark:text-amber-300"
                    : "bg-[#fee2e2] text-[#b91c1c] dark:bg-red-950/70 dark:text-red-300"
              )}
            >
              {loading ? (
                <LoaderCircle className="size-6 animate-spin" aria-hidden="true" />
              ) : (
                <Icon className="size-6" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-xl font-bold tracking-[-0.2px] text-ink sm:text-2xl">
                {title}
              </h1>
              <p className="mt-1.5 text-sm leading-6 text-ink-muted">
                {description}
              </p>
              {transactionId ? (
                <p className="mt-2 text-[11px] text-ink-muted">
                  Transaction ID:{" "}
                  <span className="font-mono font-semibold break-all text-ink">
                    {transactionId}
                  </span>
                </p>
              ) : null}
            </div>
          </div>

          {error ? (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2 rounded-lg border border-[#fecaca] bg-[#fef2f2] p-3 text-xs leading-5 text-[#991b1b] dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-200"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          {!transactionId && !error ? (
            <p className="mt-5 rounded-lg border border-dashed border-line bg-page p-3 text-xs text-ink-muted">
              No payment reference was provided in this link. Open your patient
              dashboard to review your appointments and payments.
            </p>
          ) : null}

          {loading && !payment ? (
            <div className="mt-5 flex flex-col gap-2">
              <div className="h-24 animate-pulse rounded-xl bg-surface" />
              <div className="h-20 animate-pulse rounded-xl bg-surface" />
            </div>
          ) : null}

          <div className="mt-5 flex flex-col gap-4">
            {payment && !loading ? <PaymentDetails payment={payment} /> : null}
            {appointment && !loading ? (
              <AppointmentSummary appointment={appointment} />
            ) : null}
          </div>

          {error && transactionId ? (
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="mt-4 inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-line bg-card px-3.5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Refresh status
            </button>
          ) : null}

          {successButPending && !loading && !error ? (
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="mt-4 inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-line bg-card px-3.5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Refresh payment status
            </button>
          ) : null}

          <div className="mt-6 flex flex-col gap-2 border-t border-line pt-5 sm:flex-row">
            {paid ? (
              <>
                <Link
                  href="/specialists"
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-strong dark:text-[#04201f]"
                >
                  <CalendarDays className="size-4" aria-hidden="true" />
                  Browse Specialists
                </Link>
                <Link
                  href="/"
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-line bg-card px-4 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
                >
                  <ShieldCheck className="size-4" aria-hidden="true" />
                  Back to Home
                </Link>
              </>
            ) : (
              <>
                <Link
                  href={retryHref}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-strong dark:text-[#04201f]"
                >
                  <CreditCard className="size-4" aria-hidden="true" />
                  {kind === "success"
                    ? "Browse Specialists"
                    : "Try Again on Specialist Page"}
                </Link>
                <Link
                  href="/"
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-line bg-card px-4 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
                >
                  <ShieldCheck className="size-4" aria-hidden="true" />
                  Back to Home
                </Link>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}
