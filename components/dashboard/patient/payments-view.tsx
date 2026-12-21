"use client"

import * as React from "react"
import { ReceiptText, Search } from "lucide-react"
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
  getDoctor,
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

const REGISTRATION_BY_SLUG: Record<string, string> = {
  "dr-nadia-rahman": "BMDC-A-34102",
  "dr-marcus-chen": "BMDC-A-31984",
  "dr-elena-rostova": "BMDC-A-40217",
  "dr-tariq-mahmud": "BMDC-A-52860",
}

function matchesFilter(payment: PatientPayment, filter: FilterId) {
  if (filter === "all") return true
  return payment.status.toLowerCase() === filter
}

export function PatientPaymentsView() {
  const { user } = useAuth()
  const { payments, appointments } = useDashboardStore()
  const [filter, setFilter] = React.useState<FilterId>("all")
  const [query, setQuery] = React.useState("")
  const [selectedId, setSelectedId] = React.useState<string | null>(null)

  const normalizedQuery = query.trim().toLowerCase()
  const filtered = payments
    .filter((payment) => matchesFilter(payment, filter))
    .filter((payment) => {
      if (!normalizedQuery) return true
      const doctor = getDoctor(payment.doctorSlug)
      const doctorName = payment.doctorName ?? doctor.name
      return [
        payment.txId,
        payment.invoiceNo,
        payment.appointmentId,
        doctorName,
        payment.gateway,
        payment.method,
      ].some((value) => value.toLowerCase().includes(normalizedQuery))
    })
    .sort((a, b) => b.date.localeCompare(a.date))

  const selected =
    filtered.find((payment) => payment.id === selectedId) ??
    filtered[0] ??
    null

  function handleDownload(payment: PatientPayment) {
    const doctor = getDoctor(payment.doctorSlug)
    const appointment = appointments.find(
      (item) => item.id === payment.appointmentId
    )
    const isRefund = payment.status === "Refunded"

    const filename = downloadReceipt({
      kind: isRefund ? "refund" : "payment",
      invoiceNo: payment.invoiceNo,
      txId: payment.txId,
      issuedTo: user?.name ?? "HealLink patient",
      issuedToEmail: user?.email,
      doctorName: payment.doctorName ?? doctor.name,
      doctorSpecialty: payment.doctorSpecialty ?? doctor.specialty,
      appointmentId: payment.appointmentId,
      appointmentDate: appointment?.date ?? payment.date,
      paymentDate: payment.date,
      amount: payment.amount,
      method: payment.method,
      gateway: payment.gateway,
      status: payment.status,
      visitMode: appointment?.mode,
    })

    toast.success(
      isRefund ? "Refund receipt downloaded" : "Receipt downloaded",
      { description: `${filename} was saved to your device.` }
    )
  }

  const selectedDoctor = selected ? getDoctor(selected.doctorSlug) : null
  const selectedAppointment = selected
    ? appointments.find((item) => item.id === selected.appointmentId)
    : null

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

        <div className="relative w-full lg:max-w-[260px]">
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
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_309px]">
        <div className="min-w-0 overflow-hidden rounded-lg border border-line bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead>
                <tr className="h-[41px] border-b border-line bg-surface">
                  {[
                    "Transaction ID",
                    "Specialist",
                    "Gateway",
                    "Amount",
                    "Invoice",
                  ].map((heading, index) => (
                    <th
                      key={heading}
                      scope="col"
                      className={cn(
                        "px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted",
                        index === 4 && "text-right"
                      )}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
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
                    const doctor = getDoctor(payment.doctorSlug)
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
                        <td className="px-4 align-middle text-sm leading-[21px] text-ink">
                          {payment.doctorName ?? doctor.name}
                        </td>
                        <td className="px-4 align-middle text-xs leading-4 text-ink-muted">
                          {payment.gateway}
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
                                ? `Download ${payment.status === "Refunded" ? "refund receipt" : "receipt"} for ${payment.txId}`
                                : `No receipt available for ${payment.txId}`
                            }
                            className={buttonClass(
                              "outline",
                              "sm",
                              "h-6 px-2.5 text-[11px]"
                            )}
                          >
                            Download PDF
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
          {selected && selectedDoctor ? (
            <>
              <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
                <div className="min-w-0">
                  <p className="text-[11px] leading-4 font-semibold tracking-[0.2px] text-brand">
                    Consultation Receipt
                  </p>
                  <h2 className="mt-1 truncate font-display text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink">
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
                    {selected.appointmentId}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs leading-4 text-ink-muted">Doctor</dt>
                  <dd className="truncate text-xs leading-4 font-medium text-ink">
                    {selectedDoctor.name}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs leading-4 text-ink-muted">
                    Reg. Number
                  </dt>
                  <dd className="font-mono text-xs leading-[18px] tracking-[0.1px] text-ink">
                    {REGISTRATION_BY_SLUG[selected.doctorSlug] ??
                      "BMDC-A-00000"}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-xs leading-4 text-ink-muted">Date</dt>
                  <dd className="text-xs leading-4 text-ink">
                    {formatLongDate(selected.date)}
                  </dd>
                </div>
              </dl>

              <div className="flex items-baseline justify-between gap-3 border-t border-line pt-3">
                <span className="text-xs leading-4 font-semibold text-ink">
                  Total Paid
                </span>
                <span className="text-xs leading-4 font-semibold text-brand">
                  {formatMoneyExact(selected.amount)}
                </span>
              </div>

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
                Download PDF Receipt
              </button>
              {selectedAppointment ? (
                <p className="mt-2 text-center text-[11px] leading-4 text-ink-muted">
                  {selectedAppointment.mode} consultation · {selected.gateway}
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
