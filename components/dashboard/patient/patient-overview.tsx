"use client"

import * as React from "react"
import Link from "next/link"
import {
  CalendarDays,
  CheckCircle2,
  Heart,
  Video,
  Wallet,
} from "lucide-react"
import { toast } from "sonner"

import { useAuth } from "@/components/auth-provider"
import {
  DEMO_TODAY_ISO,
  useDashboardStore,
} from "@/components/dashboard/dashboard-store"
import {
  ConfirmDialog,
  EmptyState,
  SectionTitle,
  StatCard,
  StatusBadge,
  buttonClass,
} from "@/components/dashboard/ui"
import {
  formatDate,
  formatLongDate,
  formatMoneyExact,
  getDayHint,
  getDoctor,
  type PatientAppointment,
  type PatientPayment,
} from "@/lib/dashboard-data"
import { downloadReceipt } from "@/lib/receipt"
import { cn } from "@/lib/utils"

type FilterId = "all" | "confirmed" | "pending"

const FILTERS: Array<{ id: FilterId; label: string }> = [
  { id: "all", label: "All" },
  { id: "confirmed", label: "Confirmed" },
  { id: "pending", label: "Pending" },
]

function sortByDateTime(a: PatientAppointment, b: PatientAppointment) {
  return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
}

function matchesFilter(appointment: PatientAppointment, filter: FilterId) {
  if (filter === "all") return true
  if (filter === "confirmed") return appointment.status === "Confirmed"
  return appointment.status === "Pending"
}

export function PatientOverview() {
  const { user } = useAuth()
  const {
    appointments,
    payments,
    savedDoctors,
    cancelAppointment: cancelBooking,
  } = useDashboardStore()
  const [filter, setFilter] = React.useState<FilterId>("all")
  const [cancelId, setCancelId] = React.useState<string | null>(null)

  const upcoming = appointments
    .filter(
      (appointment) =>
        appointment.status === "Pending" || appointment.status === "Confirmed"
    )
    .sort(sortByDateTime)
  const next = upcoming[0] ?? null

  const completedCount = appointments.filter(
    (appointment) => appointment.status === "Completed"
  ).length
  const paidPayments = payments.filter((payment) => payment.status === "Paid")
  const totalPaid = paidPayments.reduce(
    (sum, payment) => sum + payment.amount,
    0
  )

  const filtered = appointments
    .filter((appointment) => matchesFilter(appointment, filter))
    .sort((a, b) => {
      const aUpcoming =
        a.status === "Pending" || a.status === "Confirmed"
      const bUpcoming =
        b.status === "Pending" || b.status === "Confirmed"
      if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1
      const left = `${a.date} ${a.time}`
      const right = `${b.date} ${b.time}`
      return aUpcoming ? left.localeCompare(right) : right.localeCompare(left)
    })

  const recentPayments = payments
    .filter(
      (payment) => payment.status === "Paid" || payment.status === "Refunded"
    )
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3)

  const cancelTarget = cancelId
    ? (appointments.find((appointment) => appointment.id === cancelId) ?? null)
    : null
  const cancelDoctor = cancelTarget
    ? getDoctor(cancelTarget.doctorSlug)
    : null

  function handleConfirmCancel() {
    if (!cancelTarget || !cancelDoctor) return

    cancelBooking(cancelTarget.id)
    setCancelId(null)
    toast.success("Appointment cancelled", {
      description: `${cancelTarget.id} with ${cancelDoctor.name} was cancelled. No fee was charged.`,
    })
  }

  function handleDownloadReceipt(
    appointment: PatientAppointment,
    payment: PatientPayment
  ) {
    const doctor = getDoctor(appointment.doctorSlug)
    const isRefund = payment.status === "Refunded"
    const filename = downloadReceipt({
      kind: isRefund ? "refund" : "payment",
      invoiceNo: payment.invoiceNo,
      txId: payment.txId,
      issuedTo: user?.name ?? "HealLink patient",
      issuedToEmail: user?.email,
      doctorName: doctor.name,
      doctorSpecialty: doctor.specialty,
      appointmentId: appointment.id,
      appointmentDate: appointment.date,
      paymentDate: payment.date,
      amount: payment.amount,
      method: payment.method,
      gateway: payment.gateway,
      status: payment.status,
      visitMode: appointment.mode,
    })

    toast.success(
      isRefund ? "Refund receipt downloaded" : "Receipt downloaded",
      { description: `${filename} was saved to your device.` }
    )
  }

  function handleDownloadPayment(payment: PatientPayment) {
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

  const nextHint = next
    ? `Next: ${getDayHint(next.date, DEMO_TODAY_ISO)}, ${next.time}`
    : "Nothing booked yet"

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          label="Upcoming Visits"
          value={upcoming.length}
          hint={nextHint}
          icon={CalendarDays}
          tone="brand"
          delay={0.05}
        />
        <StatCard
          label="Completed Visits"
          value={completedCount}
          hint={`${completedCount} digital prescriptions`}
          icon={CheckCircle2}
          tone="emerald"
          delay={0.1}
        />
        <StatCard
          label="Saved Specialists"
          value={savedDoctors.length}
          hint="Quick rebook ready"
          icon={Heart}
          tone="terracotta"
          delay={0.15}
        />
        <StatCard
          label="Total Paid"
          value={formatMoneyExact(totalPaid)}
          hint="SSLCommerz & Stripe"
          icon={Wallet}
          tone="brand"
          delay={0.2}
        />
      </div>

      <section className="flex flex-col gap-4">
        <SectionTitle
          title="My Appointments"
          action={
            <div
              role="group"
              aria-label="Filter appointments by status"
              className="flex flex-wrap items-center gap-2"
            >
              {FILTERS.map((item) => {
                const active = filter === item.id
                const count = appointments.filter((appointment) =>
                  matchesFilter(appointment, item.id)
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
                    {item.id === "all" ? (
                      <span>({count})</span>
                    ) : (
                      <span className="sr-only"> ({count})</span>
                    )}
                  </button>
                )
              })}
            </div>
          }
        />

        <div className="overflow-hidden rounded-lg border border-line bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left">
              <thead>
                <tr className="h-[41px] border-b border-line bg-surface">
                  <th
                    scope="col"
                    className="px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Booking ID
                  </th>
                  <th
                    scope="col"
                    className="px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Specialist
                  </th>
                  <th
                    scope="col"
                    className="px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Schedule &amp; Mode
                  </th>
                  <th
                    scope="col"
                    className="px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-4 text-right text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                  >
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <EmptyState
                        icon={CalendarDays}
                        title={
                          filter === "all"
                            ? "No appointments yet"
                            : `No ${filter} appointments`
                        }
                        description="When you book a specialist, every visit will be listed here."
                        action={
                          <Link href="/" className={buttonClass("primary", "sm")}>
                            Book a consultation
                          </Link>
                        }
                        className="py-10"
                      />
                    </td>
                  </tr>
                ) : (
                  filtered.map((appointment) => {
                    const doctor = getDoctor(appointment.doctorSlug)
                    const receiptPayment = payments.find(
                      (payment) =>
                        payment.appointmentId === appointment.id &&
                        (payment.status === "Paid" ||
                          payment.status === "Refunded")
                    )

                    return (
                      <tr
                        key={appointment.id}
                        className="border-b border-line last:border-b-0"
                      >
                        <td className="px-4 py-4 align-middle font-mono text-[13px] leading-[18px] text-ink">
                          {appointment.id}
                        </td>
                        <td className="px-4 py-4 align-middle">
                          <p className="text-sm leading-[21px] font-medium text-ink">
                            {doctor.name}
                          </p>
                          <p className="text-xs leading-[18px] text-ink-muted">
                            {doctor.department}
                          </p>
                        </td>
                        <td className="px-4 py-4 align-middle text-sm leading-[21px] text-ink-muted">
                          {formatLongDate(appointment.date)} · {appointment.time}{" "}
                          ({appointment.mode === "Online" ? "Video" : "In-Person"})
                        </td>
                        <td className="px-4 py-4 align-middle">
                          <StatusBadge status={appointment.status} />
                        </td>
                        <td className="px-4 py-4 align-middle">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {appointment.status === "Confirmed" &&
                            appointment.mode === "Online" ? (
                              <Link
                                href="/dashboard/patient/appointments"
                                className={buttonClass(
                                  "primary",
                                  "sm",
                                  "h-[26px] px-3"
                                )}
                              >
                                <Video className="size-3.5" aria-hidden="true" />
                                Join Video Call
                              </Link>
                            ) : null}

                            {appointment.status === "Pending" ? (
                              <button
                                type="button"
                                onClick={() => setCancelId(appointment.id)}
                                className={buttonClass(
                                  "danger",
                                  "sm",
                                  "h-7 px-3"
                                )}
                              >
                                Cancel Appointment
                              </button>
                            ) : null}

                            {receiptPayment ? (
                              <button
                                type="button"
                                onClick={() =>
                                  handleDownloadReceipt(
                                    appointment,
                                    receiptPayment
                                  )
                                }
                                className={buttonClass(
                                  "outline",
                                  "sm",
                                  "h-7 px-3"
                                )}
                              >
                                Download Receipt
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-line bg-card p-5">
          <h2 className="font-display text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink">
            Recent Payment History
          </h2>
          {recentPayments.length === 0 ? (
            <p className="mt-4 text-xs leading-[18px] text-ink-muted">
              No payments recorded yet.
            </p>
          ) : (
            <ul className="mt-2 flex flex-col">
              {recentPayments.map((payment) => {
                const fallbackDoctor = getDoctor(payment.doctorSlug)
                const doctorName = payment.doctorName ?? fallbackDoctor.name
                return (
                  <li
                    key={payment.id}
                    className="flex items-center justify-between gap-3 border-b border-line py-3 last:border-b-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono text-[13px] leading-[18px] text-ink">
                        {payment.txId}
                      </p>
                      <p className="mt-0.5 truncate text-xs leading-[18px] text-ink-muted">
                        {doctorName} · {payment.gateway}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="text-xs leading-4 font-semibold text-ink">
                        {formatMoneyExact(payment.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDownloadPayment(payment)}
                        aria-label={`Download receipt for ${payment.txId}`}
                        className="cursor-pointer rounded text-[11px] leading-4 font-semibold tracking-[0.2px] text-brand outline-none hover:underline focus-visible:ring-2 focus-visible:ring-brand/40"
                      >
                        PDF
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="rounded-lg border border-line bg-card p-5">
          <h2 className="font-display text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink">
            Saved Specialists
          </h2>
          {savedDoctors.length === 0 ? (
            <p className="mt-4 text-xs leading-[18px] text-ink-muted">
              Bookmark specialists you trust and they&apos;ll appear here.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-3">
              {savedDoctors.slice(0, 2).map((doctor) => {
                const docName =
                  typeof doctor.userId === "object" && doctor.userId?.name
                    ? doctor.userId.name
                    : doctor.clinic?.name || "Medical Specialist"
                const docImage =
                  typeof doctor.userId === "object" && doctor.userId?.image
                    ? doctor.userId.image
                    : null
                const docDept = doctor.departmentName || doctor.specialty
                return (
                  <li
                    key={doctor._id}
                    className="flex h-16 items-center gap-3 rounded-md bg-surface px-3"
                  >
                    <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-line bg-brand-soft text-xs font-semibold text-brand">
                      {docImage ? (
                        // eslint-disable-next-line @next/next/no-img-element -- doctor avatars may come from ImgBB or external OAuth URLs
                        <img
                          src={docImage}
                          alt=""
                          className="size-full object-cover"
                        />
                      ) : (
                        <span aria-hidden="true">
                          {docName.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs leading-4 font-semibold text-ink">
                        {docName}
                      </p>
                      <p className="mt-0.5 truncate text-xs leading-4 text-ink-muted">
                        {docDept} · {formatMoneyExact(doctor.baseFee).replace(".00", "")}
                      </p>
                    </div>
                    <Link
                      href={`/specialists/${doctor._id}`}
                      aria-label={`Rebook ${docName}`}
                      className="inline-flex h-[26px] shrink-0 items-center justify-center rounded-md px-3 text-[11px] leading-4 font-semibold tracking-[0.2px] text-brand transition-colors outline-none hover:bg-card focus-visible:ring-2 focus-visible:ring-brand/40"
                    >
                      Rebook
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={!!cancelTarget}
        onClose={() => setCancelId(null)}
        onConfirm={handleConfirmCancel}
        title="Cancel this appointment?"
        description={
          cancelTarget && cancelDoctor
            ? `Your pending visit with ${cancelDoctor.name} on ${formatDate(
                cancelTarget.date,
                { weekday: true }
              )} at ${cancelTarget.time} will be released. Any authorised payment is refunded within 3–5 business days.`
            : "This will release your pending booking."
        }
        confirmLabel="Yes, cancel booking"
        cancelLabel="Keep appointment"
      />
    </div>
  )
}
