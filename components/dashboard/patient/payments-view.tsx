"use client"

import * as React from "react"
import { motion } from "motion/react"
import {
  Clock,
  Download,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  Wallet,
} from "lucide-react"
import { toast } from "sonner"

import { useAuth } from "@/components/auth-provider"
import { useDashboardStore } from "@/components/dashboard/dashboard-store"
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
  formatDate,
  formatMoney,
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

function matchesFilter(payment: PatientPayment, filter: FilterId) {
  if (filter === "all") return true
  return payment.status.toLowerCase() === filter
}

export function PatientPaymentsView() {
  const { user } = useAuth()
  const { payments, appointments } = useDashboardStore()
  const [filter, setFilter] = React.useState<FilterId>("all")

  const paid = payments.filter((payment) => payment.status === "Paid")
  const unpaid = payments.filter((payment) => payment.status === "Unpaid")
  const refunded = payments.filter((payment) => payment.status === "Refunded")

  const totalPaid = paid.reduce((sum, payment) => sum + payment.amount, 0)
  const totalUnpaid = unpaid.reduce((sum, payment) => sum + payment.amount, 0)
  const totalRefunded = refunded.reduce((sum, payment) => sum + payment.amount, 0)
  const receiptCount = paid.length + refunded.length

  const filtered = payments
    .filter((payment) => matchesFilter(payment, filter))
    .sort((a, b) => b.date.localeCompare(a.date))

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
      doctorName: doctor.name,
      doctorSpecialty: doctor.specialty,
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

  return (
    <div>
      <PageHeader
        eyebrow="Billing"
        title="Payment History"
        description="Every consultation payment, pending charge and refund in one place. Paid and refunded transactions include a receipt you can download instantly."
      />

      <div className="mt-6 grid grid-cols-2 gap-3.5 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Total paid"
          value={formatMoney(totalPaid)}
          hint={`${paid.length} completed ${paid.length === 1 ? "payment" : "payments"}`}
          icon={Wallet}
          tone="brand"
          delay={0.05}
        />
        <StatCard
          label="Outstanding"
          value={formatMoney(totalUnpaid)}
          hint={
            unpaid.length > 0
              ? `${unpaid.length} unpaid ${unpaid.length === 1 ? "invoice" : "invoices"} to settle`
              : "Nothing pending — you're all settled"
          }
          icon={Clock}
          tone="amber"
          delay={0.1}
        />
        <StatCard
          label="Refunded"
          value={formatMoney(totalRefunded)}
          hint="Returned to your original payment method"
          icon={RotateCcw}
          tone="sky"
          delay={0.15}
        />
        <StatCard
          label="Receipts available"
          value={receiptCount}
          hint="Download any time from the table below"
          icon={ReceiptText}
          tone="terracotta"
          delay={0.2}
        />
      </div>

      <div className="mt-5">
        <Panel
          title="Transactions"
          description="Newest first · all amounts in USD"
          icon={ReceiptText}
          contentClassName="p-0"
          headerClassName="sm:items-center"
          action={
            <div
              role="group"
              aria-label="Filter transactions by status"
              className="flex flex-wrap gap-1 rounded-xl border border-line/70 bg-surface/60 p-1"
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
          }
        >
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line/60 bg-surface/50">
                  {[
                    "Transaction",
                    "Specialist",
                    "Date",
                    "Method",
                    "Amount",
                    "Status",
                    "Receipt",
                  ].map((heading, index) => (
                    <th
                      key={heading}
                      scope="col"
                      className={cn(
                        "px-4 py-3 text-[10.5px] leading-4 font-semibold tracking-[0.12em] text-ink-muted/80 uppercase",
                        index === 0 && "pl-5 sm:pl-6",
                        index === 6 && "pr-5 text-right sm:pr-6"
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
                    <td colSpan={7}>
                      <EmptyState
                        icon={ReceiptText}
                        title="No matching transactions"
                        description="Try a different status filter to see your other payments."
                        className="py-10"
                      />
                    </td>
                  </tr>
                ) : (
                  filtered.map((payment, index) => {
                    const doctor = getDoctor(payment.doctorSlug)
                    const canDownload =
                      payment.status === "Paid" ||
                      payment.status === "Refunded"

                    return (
                      <motion.tr
                        key={payment.id}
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
                            {payment.txId}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-4 text-ink-muted">
                            {payment.invoiceNo} · {payment.appointmentId}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <p className="text-[13px] leading-4 font-semibold text-ink">
                            {doctor.name}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-4 text-ink-muted">
                            {doctor.department}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 align-middle text-xs whitespace-nowrap text-ink-muted">
                          {formatDate(payment.date)}
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <p className="text-xs leading-4 font-semibold text-ink">
                            {payment.method}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-4 text-ink-muted">
                            {payment.gateway}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 align-middle font-display text-sm leading-5 font-semibold whitespace-nowrap text-ink">
                          {formatMoney(payment.amount)}
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <StatusBadge status={payment.status} />
                        </td>
                        <td className="px-4 py-3.5 pr-5 text-right align-middle sm:pr-6">
                          {canDownload ? (
                            <button
                              type="button"
                              onClick={() => handleDownload(payment)}
                              aria-label={`Download ${payment.status === "Refunded" ? "refund receipt" : "receipt"} for ${payment.txId}`}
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
            <p className="flex items-center gap-1.5">
              <ShieldCheck
                className="size-3.5 shrink-0 text-success"
                aria-hidden="true"
              />
              Payments are processed by SSLCommerz and Stripe. HealLink never
              stores your card details.
            </p>
            <p className="text-[11px] text-ink-muted/80">
              Receipts download as a text invoice (.txt).
            </p>
          </div>
        </Panel>
      </div>
    </div>
  )
}
