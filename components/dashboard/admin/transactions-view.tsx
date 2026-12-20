"use client"

import * as React from "react"
import { motion } from "motion/react"
import {
  AlertCircle,
  Download,
  Percent,
  ReceiptText,
  Search,
  ShieldCheck,
  Stethoscope,
  Wallet,
} from "lucide-react"
import { toast } from "sonner"

import {
  DASH_EASE,
  EmptyState,
  PageHeader,
  Panel,
  StatCard,
  StatusBadge,
  buttonClass,
} from "@/components/dashboard/ui"
import {
  ADMIN_TRANSACTIONS,
  formatDate,
  formatMoney,
  getDoctor,
  type AdminTransaction,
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

function matchesFilter(transaction: AdminTransaction, filter: FilterId) {
  if (filter === "all") return true
  return transaction.status.toLowerCase() === filter
}

function sumAmount(transactions: AdminTransaction[]) {
  return transactions.reduce((sum, transaction) => sum + transaction.amount, 0)
}

export function AdminTransactionsView() {
  const [filter, setFilter] = React.useState<FilterId>("all")
  const [query, setQuery] = React.useState("")

  const paid = ADMIN_TRANSACTIONS.filter(
    (transaction) => transaction.status === "Paid"
  )
  const unpaid = ADMIN_TRANSACTIONS.filter(
    (transaction) => transaction.status === "Unpaid"
  )
  const failed = ADMIN_TRANSACTIONS.filter(
    (transaction) => transaction.status === "Failed"
  )

  const grossPaid = sumAmount(paid)
  const platformFees = paid.reduce(
    (sum, transaction) => sum + transaction.platformFee,
    0
  )
  const specialistPayouts = paid.reduce(
    (sum, transaction) => sum + transaction.doctorPayout,
    0
  )
  const attentionCount = unpaid.length + failed.length
  const attentionAmount = sumAmount(unpaid) + sumAmount(failed)

  const normalizedQuery = query.trim().toLowerCase()
  const filtered = ADMIN_TRANSACTIONS.filter((transaction) => {
    if (!matchesFilter(transaction, filter)) return false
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

  return (
    <div>
      <PageHeader
        eyebrow="Finance"
        title="Transactions"
        description="Audit every consultation payment that moves through HealLink — gateway, method, platform fee, specialist payout, refunds and failed attempts — and download a receipt for any settled transaction."
      />

      <div className="mt-6 grid grid-cols-2 gap-3.5 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Gross paid volume"
          value={formatMoney(grossPaid)}
          hint={`${paid.length} settled ${paid.length === 1 ? "payment" : "payments"} · all time`}
          icon={Wallet}
          tone="brand"
          delay={0.05}
        />
        <StatCard
          label="Platform fees earned"
          value={formatMoney(platformFees)}
          hint="10% share of each settled consultation"
          icon={Percent}
          tone="emerald"
          delay={0.1}
        />
        <StatCard
          label="Specialist payouts"
          value={formatMoney(specialistPayouts)}
          hint="Net amount released to doctors after fees"
          icon={Stethoscope}
          tone="sky"
          delay={0.15}
        />
        <StatCard
          label="Needs attention"
          value={attentionCount}
          hint={
            attentionCount > 0
              ? `${formatMoney(attentionAmount)} across ${unpaid.length} unpaid · ${failed.length} failed`
              : "Every transaction is settled"
          }
          icon={AlertCircle}
          tone="amber"
          delay={0.2}
        />
      </div>

      <div className="mt-5">
        <Panel
          title="Transaction ledger"
          description="Newest first · all amounts in USD · platform fee 10%"
          icon={ReceiptText}
          contentClassName="p-0"
        >
          <div className="flex flex-col gap-3 border-b border-line/60 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="group"
              aria-label="Filter transactions by status"
              className="inline-flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-line/70 bg-surface/60 p-1"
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
                      "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs leading-4 font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                      active
                        ? "bg-white text-brand shadow-[0_1px_2px_rgba(24,28,29,0.08)] ring-1 ring-line/60"
                        : "text-ink-muted hover:text-ink"
                    )}
                  >
                    {item.label}
                    <span
                      className={cn(
                        "inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[10.5px] leading-none font-semibold",
                        active
                          ? "bg-brand-soft/70 text-brand"
                          : "bg-white/70 text-ink-muted"
                      )}
                    >
                      {count}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="relative w-full lg:max-w-xs">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted/70"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search tx ID, patient, doctor…"
                aria-label="Search transactions"
                className="h-10 w-full rounded-xl border border-line/70 bg-white pr-3.5 pl-10 text-sm text-ink transition-[border-color,box-shadow] outline-none placeholder:text-ink-muted/55 hover:border-ink-muted/40 focus:border-brand focus:ring-2 focus:ring-brand/15"
              />
            </div>
          </div>

          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[1080px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line/60 bg-surface/50">
                  {[
                    "Transaction",
                    "Patient",
                    "Specialist",
                    "Date",
                    "Gateway",
                    "Amount",
                    "Fee / payout",
                    "Status",
                    "Receipt",
                  ].map((heading, index) => (
                    <th
                      key={heading}
                      scope="col"
                      className={cn(
                        "px-4 py-3 text-[10.5px] leading-4 font-semibold tracking-[0.12em] text-ink-muted/80 uppercase",
                        index === 0 && "pl-5 sm:pl-6",
                        index === 8 && "pr-5 text-right sm:pr-6"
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
                    <td colSpan={9}>
                      <EmptyState
                        icon={ReceiptText}
                        title="No matching transactions"
                        description="Try another status or clear the search to see the rest of the ledger."
                        action={
                          filter !== "all" || query ? (
                            <button
                              type="button"
                              onClick={() => {
                                setFilter("all")
                                setQuery("")
                              }}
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
                    const doctor = getDoctor(transaction.doctorSlug)
                    const canDownload =
                      transaction.status === "Paid" ||
                      transaction.status === "Refunded"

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
                        className="border-b border-line/50 transition-colors last:border-b-0 hover:bg-surface/40"
                      >
                        <td className="px-4 py-3.5 pl-5 align-middle sm:pl-6">
                          <p className="font-mono text-xs leading-4 font-semibold text-ink">
                            {transaction.txId}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-4 text-ink-muted">
                            {transaction.id} · {transaction.appointmentId}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 align-middle text-[13px] leading-4 font-semibold whitespace-nowrap text-ink">
                          {transaction.patientName}
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <p className="text-[13px] leading-4 font-semibold whitespace-nowrap text-ink">
                            {doctor.name}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-4 text-ink-muted">
                            {doctor.department}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 align-middle text-xs leading-4 whitespace-nowrap text-ink-muted">
                          {formatDate(transaction.date)}
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <p className="text-xs leading-4 font-semibold text-ink">
                            {transaction.method}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-4 text-ink-muted">
                            {transaction.gateway}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 align-middle font-display text-sm leading-5 font-semibold whitespace-nowrap text-ink">
                          {formatMoney(transaction.amount)}
                        </td>
                        <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                          <p className="text-xs leading-4 text-ink-muted">
                            Fee{" "}
                            <span className="font-semibold text-ink">
                              {formatMoney(transaction.platformFee)}
                            </span>
                          </p>
                          <p className="mt-0.5 text-[11px] leading-4 text-ink-muted">
                            Payout{" "}
                            <span className="font-medium text-ink-muted">
                              {formatMoney(transaction.doctorPayout)}
                            </span>
                          </p>
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <StatusBadge status={transaction.status} />
                        </td>
                        <td className="px-4 py-3.5 pr-5 text-right align-middle sm:pr-6">
                          {canDownload ? (
                            <button
                              type="button"
                              onClick={() => handleDownload(transaction)}
                              aria-label={`Download ${transaction.status === "Refunded" ? "refund receipt" : "receipt"} for ${transaction.txId}`}
                              title="Download receipt"
                              className={buttonClass("outline", "smIcon")}
                            >
                              <Download
                                className="size-4"
                                aria-hidden="true"
                              />
                            </button>
                          ) : (
                            <span
                              className="text-xs text-ink-muted/50"
                              title="No receipt is issued for this transaction status"
                            >
                              —
                              <span className="sr-only">
                                No receipt available
                              </span>
                            </span>
                          )}
                        </td>
                      </motion.tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-1.5 border-t border-line/60 bg-surface/40 px-5 py-3.5 text-xs leading-4 text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="flex items-start gap-1.5">
              <ShieldCheck
                className="mt-px size-3.5 shrink-0 text-success"
                aria-hidden="true"
              />
              Every settled consultation splits into a 10% platform fee and a
              90% specialist payout. Refunds reverse both legs in full.
            </p>
            <p className="text-[11px] text-ink-muted/80">
              Showing {filtered.length} of {ADMIN_TRANSACTIONS.length}{" "}
              transactions
            </p>
          </div>
        </Panel>
      </div>
    </div>
  )
}
