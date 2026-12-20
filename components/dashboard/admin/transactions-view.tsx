"use client"

import * as React from "react"
import { motion } from "motion/react"
import { Download, ReceiptText, Search } from "lucide-react"
import { toast } from "sonner"

import {
  DASH_EASE,
  EmptyState,
  StatusBadge,
  buttonClass,
  inputClass,
} from "@/components/dashboard/ui"
import {
  ADMIN_TRANSACTIONS,
  formatLongDate,
  formatMoneyExact,
  getDoctor,
  type AdminTransaction,
  type PaymentGateway,
} from "@/lib/dashboard-data"
import { downloadReceipt } from "@/lib/receipt"
import { cn } from "@/lib/utils"

type FilterId = "all" | "paid" | "unpaid" | "refunded" | "failed"
type GatewayFilter = "all" | PaymentGateway

const FILTERS: Array<{ id: FilterId; label: string }> = [
  { id: "all", label: "All" },
  { id: "paid", label: "Paid" },
  { id: "unpaid", label: "Unpaid" },
  { id: "refunded", label: "Refunded" },
  { id: "failed", label: "Failed" },
]

const GATEWAYS: Array<{ id: GatewayFilter; label: string }> = [
  { id: "all", label: "All Gateways" },
  { id: "SSLCommerz", label: "SSLCommerz" },
  { id: "Stripe", label: "Stripe" },
]

const TIME_SLOTS = [
  "09:15 AM",
  "10:12 AM",
  "11:04 AM",
  "01:30 PM",
  "02:45 PM",
  "03:45 PM",
  "04:20 PM",
  "05:08 PM",
]

function matchesFilter(transaction: AdminTransaction, filter: FilterId) {
  if (filter === "all") return true
  return transaction.status.toLowerCase() === filter
}

/** Demo data stores only the booking date; derive a stable clock time. */
function transactionTime(transaction: AdminTransaction) {
  let hash = 0
  for (const char of `${transaction.id}${transaction.txId}`) {
    hash = (hash * 31 + char.charCodeAt(0)) % 9973
  }
  return TIME_SLOTS[hash % TIME_SLOTS.length]
}

function formatTimestamp(transaction: AdminTransaction) {
  return `${formatLongDate(transaction.date)} · ${transactionTime(transaction)}`
}

function csvCell(value: string | number) {
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function AdminTransactionsView() {
  const [filter, setFilter] = React.useState<FilterId>("all")
  const [gateway, setGateway] = React.useState<GatewayFilter>("all")
  const [query, setQuery] = React.useState("")

  const normalizedQuery = query.trim().toLowerCase()
  const filtered = ADMIN_TRANSACTIONS.filter((transaction) => {
    if (!matchesFilter(transaction, filter)) return false
    if (gateway !== "all" && transaction.gateway !== gateway) return false
    if (!normalizedQuery) return true

    const doctor = getDoctor(transaction.doctorSlug)

    return [
      transaction.id,
      transaction.txId,
      transaction.appointmentId,
      transaction.patientName,
      doctor.name,
      doctor.department,
      transaction.method,
      transaction.gateway,
      transaction.status,
    ].some((value) => value.toLowerCase().includes(normalizedQuery))
  }).sort((a, b) => b.date.localeCompare(a.date))

  const hasFilters =
    filter !== "all" || gateway !== "all" || normalizedQuery.length > 0

  function clearFilters() {
    setFilter("all")
    setGateway("all")
    setQuery("")
  }

  function handleDownload(transaction: AdminTransaction) {
    const doctor = getDoctor(transaction.doctorSlug)
    const isRefund = transaction.status === "Refunded"

    const filename = downloadReceipt({
      kind: isRefund ? "refund" : "payment",
      invoiceNo: transaction.id,
      txId: transaction.txId,
      issuedTo: transaction.patientName,
      doctorName: doctor.name,
      doctorSpecialty: doctor.specialty,
      appointmentId: transaction.appointmentId,
      appointmentDate: transaction.date,
      paymentDate: transaction.date,
      amount: transaction.amount,
      method: transaction.method,
      gateway: transaction.gateway,
      status: transaction.status,
      visitMode: undefined,
      platformFee: transaction.platformFee,
      doctorPayout: transaction.doctorPayout,
    })

    toast.success(
      isRefund ? "Refund receipt downloaded" : "Receipt downloaded",
      { description: `${filename} was saved to your device.` }
    )
  }

  function handleExportCsv() {
    if (filtered.length === 0) {
      toast.info("Nothing to export", {
        description: "No transactions match the current filters.",
      })
      return
    }

    const header = [
      "Transaction ID",
      "Booking Ref",
      "Gateway",
      "Timestamp",
      "Status",
      "Amount (USD)",
      "Patient",
      "Specialist",
      "Method",
      "Platform Fee (USD)",
      "Specialist Payout (USD)",
    ]

    const rows = filtered.map((transaction) => {
      const doctor = getDoctor(transaction.doctorSlug)
      return [
        transaction.txId,
        transaction.appointmentId,
        transaction.gateway,
        formatTimestamp(transaction),
        transaction.status,
        transaction.amount.toFixed(2),
        transaction.patientName,
        doctor.name,
        transaction.method,
        transaction.platformFee.toFixed(2),
        transaction.doctorPayout.toFixed(2),
      ]
    })

    const csv = [header, ...rows]
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n")

    const blob = new Blob([`\uFEFF${csv}\r\n`], {
      type: "text/csv;charset=utf-8",
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = `HealLink-Transaction-Audit-${filtered.length}-rows.csv`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)

    toast.success("Audit CSV exported", {
      description: `${filtered.length} ${filtered.length === 1 ? "transaction" : "transactions"} exported to ${anchor.download}.`,
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter transactions by gateway"
          className="flex w-fit max-w-full flex-wrap items-center gap-2"
        >
          {GATEWAYS.map((item) => {
            const active = gateway === item.id

            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setGateway(item.id)}
                className={cn(
                  "inline-flex h-7 cursor-pointer items-center justify-center rounded-full px-[13px] text-[11px] leading-4 font-semibold tracking-[0.3px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                  active
                    ? "border border-brand bg-brand text-white dark:text-[#04201f]"
                    : "border border-line bg-card text-ink hover:bg-surface"
                )}
              >
                {item.label}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className={buttonClass(
            "outline",
            "sm",
            "h-8 gap-1.5 px-4 text-[11px] tracking-[0.3px]"
          )}
        >
          <Download className="size-3.5" aria-hidden="true" />
          Export Audit CSV
        </button>
      </div>

      <section className="overflow-hidden rounded-lg border border-line bg-card">
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter transactions by status"
            className="flex w-fit max-w-full flex-wrap items-center gap-2"
          >
            {FILTERS.map((item) => {
              const active = filter === item.id
              const count = ADMIN_TRANSACTIONS.filter((transaction) =>
                matchesFilter(transaction, item.id)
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
                  {item.label} ({count})
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted/70"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search tx ID, patient, doctor…"
                aria-label="Search transactions"
                className={cn(inputClass, "h-9 pl-9")}
              />
            </div>
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className={buttonClass("ghost", "sm", "h-9 px-2.5")}
              >
                Clear filters
              </button>
            ) : null}
          </div>
        </div>

        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr className="h-[41px] border-b border-line bg-surface">
                <th
                  scope="col"
                  className="w-[181px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                >
                  Transaction ID
                </th>
                <th
                  scope="col"
                  className="w-[160px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                >
                  Booking Ref
                </th>
                <th
                  scope="col"
                  className="w-[177px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                >
                  Gateway
                </th>
                <th
                  scope="col"
                  className="w-[223px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                >
                  Timestamp
                </th>
                <th
                  scope="col"
                  className="w-[121px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                >
                  Status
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
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      icon={ReceiptText}
                      title="No matching transactions"
                      description="Try another status or gateway, or clear the search to see the rest of the ledger."
                      action={
                        hasFilters ? (
                          <button
                            type="button"
                            onClick={clearFilters}
                            className={buttonClass("outline", "sm")}
                          >
                            Clear filters
                          </button>
                        ) : undefined
                      }
                      className="py-10"
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((transaction, index) => {
                  const canDownload =
                    transaction.status === "Paid" ||
                    transaction.status === "Refunded"
                  const isRefund = transaction.status === "Refunded"

                  return (
                    <motion.tr
                      key={transaction.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.32,
                        ease: DASH_EASE,
                        delay: Math.min(index * 0.04, 0.2),
                      }}
                      className="h-[53px] border-b border-line transition-colors last:border-b-0 hover:bg-surface/40"
                    >
                      <td className="px-4 py-3 align-middle font-mono text-[13px] leading-[18px] text-ink">
                        {transaction.txId}
                      </td>
                      <td className="px-4 py-3 align-middle font-mono text-[13px] leading-[18px] text-ink-muted">
                        {transaction.appointmentId}
                      </td>
                      <td className="px-4 py-3 align-middle text-base leading-6 text-ink">
                        {transaction.gateway}
                      </td>
                      <td className="px-4 py-3 align-middle text-xs leading-[18px] tracking-[0.1px] whitespace-nowrap text-ink-muted">
                        {formatTimestamp(transaction)}
                      </td>
                      <td className="px-4 py-3 align-middle">
                        <StatusBadge
                          status={transaction.status}
                          className="h-[18px] px-[10px]"
                        />
                      </td>
                      <td className="px-4 py-3 text-right align-middle">
                        <div className="inline-flex items-center justify-end gap-2">
                          <span className="text-base leading-6 whitespace-nowrap text-ink">
                            {formatMoneyExact(transaction.amount)}
                          </span>
                          {canDownload ? (
                            <button
                              type="button"
                              onClick={() => handleDownload(transaction)}
                              aria-label={`Download ${isRefund ? "refund receipt" : "receipt"} for ${transaction.txId}`}
                              title="Download receipt"
                              className={buttonClass(
                                "ghost",
                                "smIcon",
                                "size-6 text-ink-muted hover:bg-card hover:text-brand"
                              )}
                            >
                              <Download
                                className="size-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </motion.tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-1.5 border-t border-line px-4 py-3 text-xs leading-[18px] text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            Every settled consultation splits into a 10% platform fee and a 90%
            specialist payout. Refunds reverse both legs in full.
          </p>
          <p className="text-[11px] whitespace-nowrap text-ink-muted" role="status">
            Showing {filtered.length} of {ADMIN_TRANSACTIONS.length} transactions
          </p>
        </div>
      </section>
    </div>
  )
}
