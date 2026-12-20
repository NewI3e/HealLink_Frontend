"use client"

import * as React from "react"
import Link from "next/link"
import {
  CalendarX2,
  Search,
  Video,
} from "lucide-react"
import { toast } from "sonner"

import { useAuth } from "@/components/auth-provider"
import { useDashboardStore } from "@/components/dashboard/dashboard-store"
import {
  ConfirmDialog,
  EmptyState,
  SectionTitle,
  StatusBadge,
  buttonClass,
} from "@/components/dashboard/ui"
import {
  formatDate,
  formatLongDate,
  getDoctor,
  type PatientAppointment,
  type PatientPayment,
} from "@/lib/dashboard-data"
import { downloadReceipt } from "@/lib/receipt"
import { cn } from "@/lib/utils"

type TabId = "all" | "upcoming" | "completed" | "cancelled"

const TABS: Array<{
  id: TabId
  label: string
  match: (appointment: PatientAppointment) => boolean
  emptyTitle: string
  emptyDetail: string
}> = [
  {
    id: "all",
    label: "All",
    match: () => true,
    emptyTitle: "No appointments yet",
    emptyDetail: "When you book a specialist, every visit will be listed here.",
  },
  {
    id: "upcoming",
    label: "Upcoming",
    match: (appointment) =>
      appointment.status === "Pending" || appointment.status === "Confirmed",
    emptyTitle: "No upcoming appointments",
    emptyDetail:
      "You're all caught up. Find a specialist and reserve a slot that suits you.",
  },
  {
    id: "completed",
    label: "Completed",
    match: (appointment) => appointment.status === "Completed",
    emptyTitle: "No completed consultations yet",
    emptyDetail:
      "After a consultation, your visit notes and receipt will be available here.",
  },
  {
    id: "cancelled",
    label: "Cancelled",
    match: (appointment) => appointment.status === "Cancelled",
    emptyTitle: "Nothing cancelled",
    emptyDetail: "Cancelled bookings will appear here with refund details.",
  },
]

function isUpcoming(appointment: PatientAppointment) {
  return (
    appointment.status === "Pending" || appointment.status === "Confirmed"
  )
}

function sortAppointments(a: PatientAppointment, b: PatientAppointment) {
  const aUpcoming = isUpcoming(a)
  const bUpcoming = isUpcoming(b)

  if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1

  const left = `${a.date} ${a.time}`
  const right = `${b.date} ${b.time}`

  return aUpcoming ? left.localeCompare(right) : right.localeCompare(left)
}

export function PatientAppointmentsView() {
  const { user } = useAuth()
  const {
    appointments,
    payments,
    cancelAppointment: cancelBooking,
  } = useDashboardStore()
  const [tab, setTab] = React.useState<TabId>("all")
  const [cancelId, setCancelId] = React.useState<string | null>(null)

  const currentTab = TABS.find((item) => item.id === tab) ?? TABS[0]
  const sorted = [...appointments].sort(sortAppointments)
  const filtered = sorted.filter(currentTab.match)

  const cancelTarget = cancelId
    ? (appointments.find((appointment) => appointment.id === cancelId) ?? null)
    : null
  const cancelDoctor = cancelTarget
    ? getDoctor(cancelTarget.doctorSlug)
    : null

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

  function handleConfirmCancel() {
    if (!cancelTarget || !cancelDoctor) return

    cancelBooking(cancelTarget.id)
    setCancelId(null)
    toast.success("Appointment cancelled", {
      description: `${cancelTarget.id} with ${cancelDoctor.name} was cancelled. No fee was charged.`,
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4">
        <SectionTitle
          title="My Appointments"
          description="Track every visit from pending to completed, revisit consultation notes and cancel pending bookings before they are confirmed."
          action={
            <div
              role="group"
              aria-label="Filter appointments by status"
              className="flex flex-wrap items-center gap-2"
            >
              {TABS.map((item) => {
                const active = tab === item.id
                const count = appointments.filter(item.match).length

                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTab(item.id)}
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
          }
        />

        <p className="text-xs leading-4 text-ink-muted" role="status">
          Showing {filtered.length} of {appointments.length} appointments
        </p>

        <div className="overflow-hidden rounded-lg border border-line bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="h-[41px] border-b border-line bg-surface">
                  {[
                    "Booking ID",
                    "Specialist",
                    "Schedule & Mode",
                    "Status",
                    "Action",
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
                        icon={CalendarX2}
                        title={currentTab.emptyTitle}
                        description={currentTab.emptyDetail}
                        action={
                          tab === "upcoming" || tab === "all" ? (
                            <Link
                              href="/"
                              className={buttonClass("primary", "sm")}
                            >
                              <Search
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              Browse specialists
                            </Link>
                          ) : undefined
                        }
                        className="py-12"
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
                    const receiptLabel =
                      receiptPayment?.status === "Refunded"
                        ? "Download refund receipt"
                        : "Download receipt"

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
                            {doctor.specialty}
                          </p>
                        </td>
                        <td className="px-4 py-4 align-middle">
                          <p className="text-sm leading-[21px] text-ink-muted">
                            {formatLongDate(appointment.date)} ·{" "}
                            {appointment.time} (
                            {appointment.mode === "Online"
                              ? "Video"
                              : "In-Person"}
                            )
                          </p>
                          <p className="mt-0.5 max-w-[300px] text-xs leading-[18px] text-ink-muted">
                            {appointment.reason}
                          </p>
                        </td>
                        <td className="px-4 py-4 align-middle">
                          <StatusBadge status={appointment.status} />
                        </td>
                        <td className="px-4 py-4 align-middle">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {appointment.status === "Confirmed" &&
                            appointment.mode === "Online" ? (
                              <button
                                type="button"
                                onClick={() =>
                                  toast.info("Video room not open yet", {
                                    description:
                                      "Your secure video room opens 5 minutes before the consultation starts.",
                                  })
                                }
                                className={buttonClass(
                                  "primary",
                                  "sm",
                                  "h-[26px] px-3"
                                )}
                              >
                                <Video
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                                Join Video Call
                              </button>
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
                                {receiptLabel}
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
