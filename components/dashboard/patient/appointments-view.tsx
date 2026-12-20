"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { motion } from "motion/react"
import {
  CalendarDays,
  CalendarX2,
  Clock,
  Download,
  MapPin,
  Search,
  Stethoscope,
  Video,
  XCircle,
} from "lucide-react"
import { toast } from "sonner"

import { useAuth } from "@/components/auth-provider"
import { useDashboardStore } from "@/components/dashboard/dashboard-store"
import {
  ConfirmDialog,
  DASH_EASE,
  DetailTile,
  EmptyState,
  PageHeader,
  StatusBadge,
  buttonClass,
} from "@/components/dashboard/ui"
import {
  formatDate,
  formatMoney,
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

const STATUS_HINT: Record<PatientAppointment["status"], string> = {
  Pending:
    "Awaiting payment confirmation — you can cancel this booking free of charge.",
  Confirmed: "Confirmed. To reschedule, call the HealLink care desk on 16263.",
  Completed: "Consultation complete. Notes from your visit are shown above.",
  Cancelled: "This booking was cancelled. No further action is needed.",
}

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

    toast.success("Receipt downloaded", {
      description: `${filename} was saved to your device.`,
    })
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
    <div>
      <PageHeader
        eyebrow="Appointments"
        title="My Appointments"
        description="Track every visit from pending to completed, revisit consultation notes and cancel pending bookings before they are confirmed."
        actions={
          <Link href="/" className={buttonClass("primary")}>
            <Stethoscope className="size-4" aria-hidden="true" />
            Find a specialist
          </Link>
        }
      />

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Filter appointments by status"
          className="inline-flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-line/70 bg-white p-1"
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
                  "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[13px] leading-5 font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40 sm:px-3.5",
                  active
                    ? "bg-brand text-white shadow-[0_10px_24px_-14px_rgba(0,89,92,0.95)]"
                    : "text-ink-muted hover:bg-surface hover:text-ink"
                )}
              >
                {item.label}
                <span
                  className={cn(
                    "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] leading-none font-semibold",
                    active
                      ? "bg-white/20 text-white"
                      : "bg-surface text-ink-muted"
                  )}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        <p className="text-xs leading-4 text-ink-muted" role="status">
          Showing {filtered.length} of {appointments.length} appointments
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-line/70 bg-white">
          <EmptyState
            icon={CalendarX2}
            title={currentTab.emptyTitle}
            description={currentTab.emptyDetail}
            action={
              tab === "upcoming" || tab === "all" ? (
                <Link href="/" className={buttonClass("primary", "sm")}>
                  <Search className="size-3.5" aria-hidden="true" />
                  Browse specialists
                </Link>
              ) : undefined
            }
            className="py-12"
          />
        </div>
      ) : (
        <ul className="mt-5 flex flex-col gap-4">
          {filtered.map((appointment, index) => {
            const doctor = getDoctor(appointment.doctorSlug)
            const ModeIcon = appointment.mode === "Online" ? Video : MapPin
            const receiptPayment = payments.find(
              (payment) =>
                payment.appointmentId === appointment.id &&
                (payment.status === "Paid" || payment.status === "Refunded")
            )
            const receiptLabel =
              receiptPayment?.status === "Refunded"
                ? "Download refund receipt"
                : "Download receipt"

            return (
              <motion.li
                key={appointment.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  ease: DASH_EASE,
                  delay: Math.min(index * 0.05, 0.25),
                }}
              >
                <article
                  aria-labelledby={`appointment-${appointment.id}-title`}
                  className="rounded-2xl border border-line/70 bg-white shadow-[0_1px_2px_rgba(24,28,29,0.04)]"
                >
                  <div className="flex flex-col gap-4 p-5 sm:p-6">
                    <div className="flex flex-wrap items-start gap-4">
                      <Image
                        src={doctor.image}
                        alt=""
                        width={56}
                        height={56}
                        className="size-14 shrink-0 rounded-2xl object-cover ring-1 ring-line/60"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2
                            id={`appointment-${appointment.id}-title`}
                            className="font-display text-base leading-6 font-semibold tracking-[-0.2px] text-ink"
                          >
                            {doctor.name}
                          </h2>
                          <StatusBadge status={appointment.status} />
                        </div>
                        <p className="mt-0.5 text-[13px] leading-5 text-ink-muted">
                          {doctor.specialty} · {doctor.hospital}, {doctor.city}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-baseline gap-2 sm:flex-col sm:items-end sm:gap-0.5">
                        <p className="font-display text-xl leading-6 font-semibold tracking-[-0.4px] text-ink">
                          {formatMoney(appointment.fee)}
                        </p>
                        <p className="text-[11px] leading-4 text-ink-muted">
                          Booking {appointment.id}
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <DetailTile
                        icon={CalendarDays}
                        label="Date"
                        value={formatDate(appointment.date, {
                          weekday: true,
                        })}
                      />
                      <DetailTile
                        icon={Clock}
                        label="Time"
                        value={appointment.time}
                      />
                      <DetailTile
                        icon={ModeIcon}
                        label="Visit mode"
                        value={
                          appointment.mode === "Online"
                            ? "Online video"
                            : "In-person visit"
                        }
                      />
                    </div>

                    <div className="flex flex-col gap-1.5 rounded-xl border border-line/70 bg-surface/60 px-4 py-3.5">
                      <p className="text-[13px] leading-5 text-ink">
                        <span className="font-semibold">Reason for visit:</span>{" "}
                        <span className="text-ink-muted">
                          {appointment.reason}
                        </span>
                      </p>
                      <p className="flex items-start gap-1.5 text-xs leading-4 text-ink-muted">
                        <MapPin
                          className="mt-px size-3.5 shrink-0 text-brand"
                          aria-hidden="true"
                        />
                        {appointment.location}
                      </p>
                      {appointment.notes ? (
                        <p className="mt-1 border-t border-line/60 pt-2 text-xs leading-5 text-ink-muted">
                          {appointment.notes}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="max-w-md text-xs leading-4 text-ink-muted">
                        {STATUS_HINT[appointment.status]}
                      </p>

                      <div className="flex flex-wrap items-center gap-2">
                        {appointment.status === "Pending" ? (
                          <button
                            type="button"
                            onClick={() => setCancelId(appointment.id)}
                            className={buttonClass("dangerSoft", "sm")}
                          >
                            <XCircle className="size-3.5" aria-hidden="true" />
                            Cancel booking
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
                            className={buttonClass("outline", "sm")}
                          >
                            <Download
                              className="size-3.5"
                              aria-hidden="true"
                            />
                            {receiptLabel}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </article>
              </motion.li>
            )
          })}
        </ul>
      )}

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
