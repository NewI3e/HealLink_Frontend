"use client"

import * as React from "react"
import { AlertCircle, LoaderCircle, ReceiptText, RefreshCw, Search } from "lucide-react"
import { toast } from "sonner"

import { useAuth } from "@/components/auth-provider"
import { useDashboardStore } from "@/components/dashboard/dashboard-store"
import {
  EmptyState,
  StatusBadge,
  buttonClass,
} from "@/components/dashboard/ui"
import {
  formatLongDate,
  formatMoneyExact,
  type PatientPayment,
} from "@/lib/dashboard-data"
import { downloadReceipt } from "@/lib/receipt"
import { cn } from "@/lib/utils"

type FilterId = "all" | "paid" | "unpaid" | "refunded" | "failed"

const FILTERS: Array<{ id: FilterId; label: string }> = [
  { id: "all", label: "All" },
  { id: "paid", label: "Paid" },
  { id: "unpaid", label: "Unpaid" },
  { id: "refunded", label: "Refunded" },
  { id: "failed", label: "Failed" },
]

function matchesFilter(payment: PatientPayment, filter: FilterId) {
  if (filter === "all") return true
  return payment.status.toLowerCase() === filter
}

function getConsultationFee(payment: PatientPayment) {
  return Math.max(0, payment.amount - payment.platformFee)
}

export function PatientPaymentsView() {
  const { user } = useAuth()
  const {
    payments,
    appointments,
    patientLoading,
    patientError,
    refreshPatientData,
  } = useDashboardStore()
  const [filter, setFilter] = React.useState<FilterId>("all")
  const [query, setQuery] = React.useState("")
  const [selectedId, setSelectedId] = React.useState<string | null>(null)

  const normalizedQuery = query.trim().toLowerCase()
  const filtered = payments
    .filter((payment) => matchesFilter(payment, filter))
    .filter((payment) => {
      if (!normalizedQuery) return true
      return [
        payment.txId,
        payment.invoiceNo,
        payment.appointmentCode,
        payment.appointmentId,
        payment.doctorName,
        payment.doctorSpecialty,
        payment.doctorRegistrationNo,
        payment.gateway,
        payment.method,
        payment.status,
      ].some((value) =>
        (value ?? "").toLowerCase().includes(normalizedQuery)
      )
    })
    .sort((a, b) =>
      (b.paidAt || b.date).localeCompare(a.paidAt || a.date)
    )

  const selected =
    filtered.find((payment) => payment.id === selectedId) ??
    filtered[0] ??
    null

  async function handleDownload(payment: PatientPayment) {
    const appointment = appointments.find(
      (item) => item.id === payment.appointmentId
    )
    const isRefund = payment.status === "Refunded"

    try {
      const filename = await downloadReceipt({
        kind: isRefund ? "refund" : "payment",
        invoiceNo: payment.invoiceNo,
        txId: payment.txId,
        issuedTo: user?.name ?? "HealLink patient",
        issuedToEmail: user?.email,
        doctorName: payment.doctorName,
        doctorSpecialty: payment.doctorSpecialty,
        doctorRegistrationNo:
          payment.doctorRegistrationNo ||
          appointment?.doctorRegistrationNo ||
          undefined,
        doctorClinicName:
          payment.doctorClinicName || appointment?.clinicName || undefined,
        appointmentId:
          payment.appointmentCode ||
          appointment?.appointmentCode ||
          payment.appointmentId,
        appointmentDate: appointment?.date ?? payment.date,
        appointmentStartTime: appointment?.startTime,
        appointmentEndTime: appointment?.endTime,
        paymentDate: payment.date,
        amount: payment.amount,
        consultationFee: getConsultationFee(payment),
        platformFee: payment.platformFee,
        doctorPayout: payment.doctorEarning,
        method: payment.method,
        gateway: payment.gateway,
        status: payment.status,
        visitMode: appointment?.mode,
      })

      toast.success(
        isRefund ? "Refund receipt PDF downloaded" : "Receipt PDF downloaded",
        { description: `${filename} was saved to your device.` }
      )
    } catch {
      toast.error("Could not generate receipt PDF", {
        description: "Please try again in a moment.",
      })
    }
  }

  const selectedAppointment = selected
    ? appointments.find((item) => item.id === selected.appointmentId)
    : null
  const selectedRegistration =
    selected?.doctorRegistrationNo ||
    selectedAppointment?.doctorRegistrationNo ||
    ""
  const selectedBookingCode =
    selected?.appointmentCode ||
    selectedAppointment?.appointmentCode ||
    selected?.appointmentId ||
    ""

  const showLoading = patientLoading && payments.length === 0
  const showError = !!patientError && payments.length === 0

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter transactions by status"
          className="flex flex-wrap items-center gap-2"
        >
          {FILTERS.map((item) => {
            const active = filter === item.id
            const count = payments.filter((payment) =>
              matchesFilter(payment, item.id)
            ).length

            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(item.id)}
                className={cn(
                  "inline-flex h-[26px] cursor-pointer items-center justify-center gap-1 rounded-full px-3 text-[11px] leading-4 font-semibold tracking-[0.2px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                  active
                    ? "bg-brand text-white dark:text-[#04201f]"
                    : "border border-line bg-card text-ink-muted hover:bg-surface hover:text-ink"
                )}
              >
                {item.label}
                <span>({count})</span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full lg:w-[260px]">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted/70"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search transactions…"
              aria-label="Search payment history"
              className="h-[34px] w-full rounded-md border border-line bg-page pr-3 pl-9 text-xs text-ink transition-[border-color,box-shadow] outline-none placeholder:text-ink-muted/55 hover:border-ink-muted/40 focus:border-brand focus:ring-2 focus:ring-brand/15"
            />
          </div>
          <button
            type="button"
            onClick={refreshPatientData}
            aria-label="Refresh payments"
            title="Refresh payments"
            className={buttonClass("outline", "smIcon", "size-[34px] shrink-0")}
          >
            <RefreshCw
              className={cn("size-3.5", patientLoading && "animate-spin")}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {patientError && payments.length > 0 ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-xs text-[#991b1b] dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            {patientError}
          </span>
          <button
            type="button"
            onClick={refreshPatientData}
            className="inline-flex cursor-pointer items-center gap-1 font-semibold underline-offset-2 hover:underline"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_309px]">
        <div className="min-w-0 overflow-hidden rounded-lg border border-line bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="h-[41px] border-b border-line bg-surface">
                  {[
                    "Transaction ID",
                    "Specialist",
                    "Date",
                    "Status",
                    "Gateway",
                    "Amount",
                    "Invoice",
                  ].map((heading, index) => (
                    <th
                      key={heading}
                      scope="col"
                      className={cn(
                        "px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted",
                        index === 6 && "text-right"
                      )}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {showLoading ? (
                  <tr>
                    <td colSpan={7}>
                      <div
                        role="status"
                        className="flex flex-col items-center justify-center gap-2 py-10 text-xs text-ink-muted"
                      >
                        <LoaderCircle
                          className="size-5 animate-spin text-brand"
                          aria-hidden="true"
                        />
                        Loading your payment history…
                      </div>
                    </td>
                  </tr>
                ) : showError ? (
                  <tr>
                    <td colSpan={7}>
                      <EmptyState
                        icon={AlertCircle}
                        title="Couldn't load payments"
                        description={
                          patientError ??
                          "Check your connection and try again."
                        }
                        action={
                          <button
                            type="button"
                            onClick={refreshPatientData}
                            className={buttonClass("primary", "sm")}
                          >
                            <RefreshCw
                              className="size-3.5"
                              aria-hidden="true"
                            />
                            Try again
                          </button>
                        }
                        className="py-10"
                      />
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <EmptyState
                        icon={ReceiptText}
                        title="No matching transactions"
                        description="Try a different status filter or clear your search to see other payments."
                        className="py-10"
                      />
                    </td>
                  </tr>
                ) : (
                  filtered.map((payment) => {
                    const isSelected = selected?.id === payment.id
                    const canDownload =
                      payment.status === "Paid" ||
                      payment.status === "Refunded"

                    return (
                      <tr
                        key={payment.id}
                        tabIndex={0}
                        aria-selected={isSelected}
                        onClick={() => setSelectedId(payment.id)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault()
                            setSelectedId(payment.id)
                          }
                        }}
                        className={cn(
                          "h-[55px] cursor-pointer border-b border-line transition-colors outline-none last:border-b-0 focus-visible:bg-surface",
                          isSelected ? "bg-brand-soft/30" : "hover:bg-surface/50"
                        )}
                      >
                        <td className="px-4 align-middle font-mono text-[13px] leading-[18px] text-ink">
                          {payment.txId}
                        </td>
                        <td className="px-4 align-middle">
                          <p className="text-sm leading-[21px] text-ink">
                            {payment.doctorName}
                          </p>
                          <p className="text-xs leading-4 text-ink-muted">
                            {payment.doctorSpecialty}
                          </p>
                        </td>
                        <td className="px-4 align-middle text-xs leading-4 whitespace-nowrap text-ink-muted">
                          {formatLongDate(payment.date)}
                        </td>
                        <td className="px-4 align-middle">
                          <StatusBadge status={payment.status} />
                        </td>
                        <td className="px-4 align-middle text-xs leading-4 text-ink-muted">
                          <p>{payment.gateway}</p>
                          <p className="text-[11px] text-ink-muted/80">
                            {payment.method}
                          </p>
                        </td>
                        <td className="px-4 align-middle text-xs leading-4 font-semibold whitespace-nowrap text-ink">
                          {formatMoneyExact(payment.amount)}
                        </td>
                        <td className="px-4 text-right align-middle">
                          <button
                            type="button"
                            disabled={!canDownload}
                            onClick={(event) => {
                              event.stopPropagation()
                              handleDownload(payment)
                            }}
                            aria-label={
                              canDownload
                                ? `Download ${
                                    payment.status === "Refunded"
                                      ? "refund receipt"
                                      : "receipt"
                                  } for ${payment.txId}`
                                : `No receipt available for ${payment.txId}`
                            }
                            className={buttonClass(
                              "outline",
                              "sm",
                              "h-6 px-2.5 text-[11px]"
                            )}
                          >
                            Download Receipt PDF
                          </button>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="rounded-lg border border-line bg-card p-5">
          {selected ? (
            <>
              <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
                <div className="min-w-0">
                  <p className="text-[11px] leading-4 font-semibold tracking-[0.2px] text-brand">
                    Consultation Receipt
                  </p>
                  <h2 className="mt-1 truncate font-mono text-[15px] leading-6 font-semibold tracking-[-0.1px] text-ink">
                    {selected.txId}
                  </h2>
                </div>
                <StatusBadge status={selected.status} />
              </div>

              <dl className="flex flex-col gap-2.5 py-4">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs leading-4 text-ink-muted">
                    Booking Ref
                  </dt>
                  <dd className="font-mono text-xs leading-[18px] tracking-[0.1px] text-ink">
                    {selectedBookingCode || "—"}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs leading-4 text-ink-muted">Doctor</dt>
                  <dd className="truncate text-xs leading-4 font-medium text-ink">
                    {selected.doctorName}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs leading-4 text-ink-muted">
                    Specialty
                  </dt>
                  <dd className="truncate text-xs leading-4 text-ink">
                    {selected.doctorSpecialty}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs leading-4 text-ink-muted">
                    Reg. Number
                  </dt>
                  <dd className="font-mono text-xs leading-[18px] tracking-[0.1px] text-ink">
                    {selectedRegistration || "—"}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs leading-4 text-ink-muted">Date</dt>
                  <dd className="text-xs leading-4 text-ink">
                    {formatLongDate(selected.date)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs leading-4 text-ink-muted">Method</dt>
                  <dd className="text-xs leading-4 text-ink">
                    {selected.method} · {selected.gateway}
                  </dd>
                </div>
              </dl>

              <dl className="flex flex-col gap-2 border-t border-line pt-3 text-xs leading-4">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-ink-muted">Consultation fee</dt>
                  <dd className="text-ink">
                    {formatMoneyExact(getConsultationFee(selected))}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-ink-muted">Platform fee</dt>
                  <dd className="text-ink">
                    {formatMoneyExact(selected.platformFee)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-t border-line pt-2.5">
                  <dt className="font-semibold text-ink">
                    {selected.status === "Refunded"
                      ? "Total Refunded"
                      : "Total Paid"}
                  </dt>
                  <dd className="font-semibold text-brand">
                    {formatMoneyExact(selected.amount)}
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                disabled={
                  !(
                    selected.status === "Paid" ||
                    selected.status === "Refunded"
                  )
                }
                onClick={() => handleDownload(selected)}
                className={cn(
                  buttonClass("primary", "md", "mt-4 h-9 w-full"),
                  "disabled:cursor-not-allowed disabled:opacity-60"
                )}
              >
                Download Receipt PDF
              </button>
              {selectedAppointment ? (
                <p className="mt-2 text-center text-[11px] leading-4 text-ink-muted">
                  {selectedAppointment.mode} consultation ·{" "}
                  {formatLongDate(selectedAppointment.date)}
                </p>
              ) : null}
            </>
          ) : (
            <EmptyState
              icon={ReceiptText}
              title="No receipt selected"
              description="Choose a transaction to preview its consultation receipt."
              className="py-6"
            />
          )}
        </aside>
      </div>
    </div>
  )
}
