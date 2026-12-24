"use client"

import * as React from "react"
import { motion } from "motion/react"
import {
  AlertCircle,
  Download,
  LoaderCircle,
  ReceiptText,
  RefreshCw,
  Search,
} from "lucide-react"
import { toast } from "sonner"

import {
  DASH_EASE,
  EmptyState,
  StatusBadge,
  buttonClass,
  inputClass,
} from "@/components/dashboard/ui"
import {
  adminApi,
  ApiError,
  type AdminTransactionRecord,
  type AdminTransactionsSummary,
} from "@/lib/api"
import { formatLongDate, formatMoneyExact } from "@/lib/dashboard-data"
import { downloadReceipt } from "@/lib/receipt"
import { cn } from "@/lib/utils"

type FilterId = "all" | "PAID" | "UNPAID" | "FAILED" | "CANCELLED"
type GatewayFilter = "all" | "SSLCOMMERZ"

const FILTERS: Array<{ id: FilterId; label: string }> = [
  { id: "all", label: "All" },
  { id: "PAID", label: "Paid" },
  { id: "UNPAID", label: "Unpaid" },
  { id: "FAILED", label: "Failed" },
  { id: "CANCELLED", label: "Cancelled" },
]

const GATEWAYS: Array<{ id: GatewayFilter; label: string }> = [
  { id: "all", label: "All Gateways" },
  { id: "SSLCOMMERZ", label: "SSLCommerz" },
]

function formatStatusLabel(status: AdminTransactionRecord["status"]) {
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

function csvCell(value: string | number) {
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function AdminTransactionsView() {
  const [transactions, setTransactions] = React.useState<
    AdminTransactionRecord[]
  >([])
  const [summary, setSummary] = React.useState<AdminTransactionsSummary>({
    totalAmount: 0,
    totalPlatformFee: 0,
    totalDoctorEarning: 0,
  })
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = React.useState(0)

  const [filter, setFilter] = React.useState<FilterId>("all")
  const [gateway, setGateway] = React.useState<GatewayFilter>("all")
  const [query, setQuery] = React.useState("")

  React.useEffect(() => {
    let active = true

    adminApi
      .transactions({ limit: 100 })
      .then((res) => {
        if (!active) return
        setTransactions(res.transactions)
        setSummary(res.summary)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load transactions from the server."
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadNonce])

  const normalizedQuery = query.trim().toLowerCase()
  const filtered = transactions.filter((tx) => {
    if (filter !== "all" && tx.status !== filter) return false
    if (gateway !== "all" && tx.gateway !== gateway) return false
    if (!normalizedQuery) return true

    return [
      tx._id,
      tx.transactionId,
      tx.appointmentId,
      tx.patient?.name ?? "",
      tx.patient?.email ?? "",
      tx.doctor?.name ?? "",
      tx.doctor?.specialty ?? "",
      tx.paymentMethod,
      tx.gateway,
      tx.status,
    ].some((value) => value.toLowerCase().includes(normalizedQuery))
  })

  const hasFilters =
    filter !== "all" || gateway !== "all" || normalizedQuery.length > 0

  function clearFilters() {
    setFilter("all")
    setGateway("all")
    setQuery("")
  }

  async function handleDownload(tx: AdminTransactionRecord) {
    const dateStr = (tx.paidAt || tx.createdAt || "").slice(0, 10)
    const statusLabel =
      tx.status === "PAID"
        ? "Paid"
        : tx.status === "FAILED"
          ? "Failed"
          : "Unpaid"

    try {
      const filename = await downloadReceipt({
        kind: "payment",
        invoiceNo: tx._id.slice(-8).toUpperCase(),
        txId: tx.transactionId,
        issuedTo: tx.patient?.name ?? "HealLink Patient",
        issuedToEmail: tx.patient?.email,
        doctorName: tx.doctor?.name ?? "Medical Specialist",
        doctorSpecialty: tx.doctor?.specialty ?? "Consultation",
        doctorRegistrationNo: tx.doctor?.registrationNo || undefined,
        doctorClinicName: tx.doctor?.clinicName || undefined,
        appointmentId: tx.appointmentId,
        appointmentDate: dateStr,
        paymentDate: dateStr,
        amount: tx.amount,
        method: tx.paymentMethod,
        gateway: "SSLCommerz",
        status: statusLabel,
        platformFee: tx.platformFee,
        doctorPayout: tx.doctorEarning,
      })

      toast.success("Receipt PDF downloaded", {
        description: `${filename} was saved to your device.`,
      })
    } catch {
      toast.error("Could not generate receipt PDF", {
        description: "Please try again in a moment.",
      })
    }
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
      "Appointment Ref",
      "Gateway",
      "Date",
      "Status",
      "Amount",
      "Patient",
      "Specialist",
      "Method",
      "Platform Fee",
      "Doctor Earning",
    ]
    const rows = filtered.map((tx) => [
      tx.transactionId,
      tx.appointmentId,
      tx.gateway,
      (tx.paidAt || tx.createdAt || "").slice(0, 10),
      tx.status,
      tx.amount.toFixed(2),
      tx.patient?.name ?? "",
      tx.doctor?.name ?? tx.doctor?.specialty ?? "",
      tx.paymentMethod,
      tx.platformFee.toFixed(2),
      tx.doctorEarning.toFixed(2),
    ])

    const csv = [header, ...rows]
      .map((row) => row.map(csvCell).join(","))
      .join("\n")

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `heallink-transactions-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-line bg-card py-20">
        <LoaderCircle
          className="size-6 animate-spin text-brand"
          aria-hidden="true"
        />
        <p className="text-sm text-ink-muted">
          Loading transaction audit records...
        </p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-line bg-card px-6 py-16 text-center">
        <AlertCircle className="size-7 text-danger" aria-hidden="true" />
        <p className="font-display text-base font-semibold text-ink">
          Unable to load transactions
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
    <div className="flex flex-col gap-5">
      {/* Summary strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-line bg-card p-4">
          <p className="text-xs font-medium text-ink-muted">Total Volume</p>
          <p className="mt-1 font-display text-xl font-bold text-ink tabular-nums">
            {formatMoneyExact(summary.totalAmount)}
          </p>
        </div>
        <div className="rounded-lg border border-line bg-card p-4">
          <p className="text-xs font-medium text-ink-muted">Platform Fees</p>
          <p className="mt-1 font-display text-xl font-bold text-brand tabular-nums">
            {formatMoneyExact(summary.totalPlatformFee)}
          </p>
        </div>
        <div className="rounded-lg border border-line bg-card p-4">
          <p className="text-xs font-medium text-ink-muted">Doctor Earnings</p>
          <p className="mt-1 font-display text-xl font-bold text-ink tabular-nums">
            {formatMoneyExact(summary.totalDoctorEarning)}
          </p>
        </div>
      </div>

      {/* Filters + Search + CSV */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((item) => {
            const active = filter === item.id
            const count = transactions.filter((tx) =>
              item.id === "all" ? true : tx.status === item.id
            ).length
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(item.id)}
                className={cn(
                  "inline-flex h-[28px] cursor-pointer items-center gap-1 rounded-full px-3 text-[11px] font-semibold transition-colors",
                  active
                    ? "bg-brand text-white dark:text-[#04201f]"
                    : "border border-line bg-card text-ink-muted hover:bg-surface hover:text-ink"
                )}
              >
                {item.label} ({count})
              </button>
            )
          })}

          <select
            aria-label="Filter by payment gateway"
            value={gateway}
            onChange={(event) =>
              setGateway(event.target.value as GatewayFilter)
            }
            className="h-[28px] cursor-pointer rounded-full border border-line bg-card px-3 text-[11px] font-semibold text-ink outline-none"
          >
            {GATEWAYS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-[240px]">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search tx ID, patient, doctor..."
              aria-label="Search transactions"
              className={cn(inputClass, "pl-9")}
            />
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className={buttonClass("outline", "sm", "h-9")}
          >
            <Download className="size-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Table */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: DASH_EASE }}
        className="overflow-hidden rounded-lg border border-line bg-card"
      >
        {filtered.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No transactions found"
            description={
              transactions.length === 0
                ? "No payment records exist in the database yet."
                : "No transactions match your current filters."
            }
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
            className="py-12"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left">
              <thead>
                <tr className="h-[41px] border-b border-line bg-surface">
                  <th className="px-4 text-xs font-semibold text-ink-muted">
                    Transaction ID
                  </th>
                  <th className="px-4 text-xs font-semibold text-ink-muted">
                    Patient
                  </th>
                  <th className="px-4 text-xs font-semibold text-ink-muted">
                    Specialist
                  </th>
                  <th className="px-4 text-xs font-semibold text-ink-muted">
                    Gateway
                  </th>
                  <th className="px-4 text-xs font-semibold text-ink-muted">
                    Date
                  </th>
                  <th className="px-4 text-xs font-semibold text-ink-muted">
                    Amount
                  </th>
                  <th className="px-4 text-xs font-semibold text-ink-muted">
                    Status
                  </th>
                  <th className="px-4 text-right text-xs font-semibold text-ink-muted">
                    Receipt
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((tx) => {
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
                        <p className="font-medium">
                          {tx.patient?.name ?? "Patient"}
                        </p>
                        {tx.patient?.email ? (
                          <p className="text-xs text-ink-muted">
                            {tx.patient.email}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-sm text-ink-muted">
                        {tx.doctor?.name ?? tx.doctor?.specialty ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-ink">
                        SSLCommerz ·{" "}
                        {tx.paymentMethod}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-muted">
                        {dateStr ? formatLongDate(dateStr) : "—"}
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-ink tabular-nums">
                        {formatMoneyExact(tx.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={formatStatusLabel(tx.status)} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={tx.status !== "PAID"}
                          onClick={() => handleDownload(tx)}
                          className={buttonClass(
                            "outline",
                            "sm",
                            "h-7 px-2.5 text-[11px]"
                          )}
                        >
                          PDF
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </div>
  )
}
