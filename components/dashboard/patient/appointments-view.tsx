"use client"

import * as React from "react"
import Link from "next/link"
import {
  AlertCircle,
  CalendarX2,
  LoaderCircle,
  RefreshCw,
  Search,
  Star,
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
  formatMoneyExact,
  formatTimeRange,
  type PatientAppointment,
  type PatientPayment,
} from "@/lib/dashboard-data"
import { downloadPrescription } from "@/lib/prescription"
import { downloadReceipt } from "@/lib/receipt"
import { cn } from "@/lib/utils"
import { ReviewDialog } from "./review-dialog"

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
      appointment.status === "Pending" ||
      appointment.status === "Confirmed" ||
      appointment.status === "In-Progress",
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
    appointment.status === "Pending" ||
    appointment.status === "Confirmed" ||
    appointment.status === "In-Progress"
  )
}

function canCancel(appointment: PatientAppointment) {
  return (
    appointment.status === "Pending" || appointment.status === "Confirmed"
  )
}

function sortAppointments(a: PatientAppointment, b: PatientAppointment) {
  const aUpcoming = isUpcoming(a)
  const bUpcoming = isUpcoming(b)

  if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1

  const left = `${a.date} ${a.startTime}`
  const right = `${b.date} ${b.startTime}`

  return aUpcoming ? left.localeCompare(right) : right.localeCompare(left)
}

export function PatientAppointmentsView() {
  const { user } = useAuth()
  const {
    appointments,
    payments,
    patientLoading,
    patientError,
    refreshPatientData,
    cancelAppointment: cancelBooking,
    reviewAppointment,
  } = useDashboardStore()
  const [tab, setTab] = React.useState<TabId>("all")
  const [cancelId, setCancelId] = React.useState<string | null>(null)
  const [cancelling, setCancelling] = React.useState(false)
  const [reviewId, setReviewId] = React.useState<string | null>(null)

  const currentTab = TABS.find((item) => item.id === tab) ?? TABS[0]
  const sorted = [...appointments].sort(sortAppointments)
  const filtered = sorted.filter(currentTab.match)

  const cancelTarget = cancelId
    ? (appointments.find((appointment) => appointment.id === cancelId) ?? null)
    : null
  const reviewTarget = reviewId
    ? (appointments.find((appointment) => appointment.id === reviewId) ?? null)
    : null

  async function handleSubmitReview(
    id: string,
    payload: { rating: number; comment?: string }
  ) {
    const target = appointments.find((appointment) => appointment.id === id)
    const result = await reviewAppointment(id, payload)

    if (result.ok) {
      toast.success("Rating submitted", {
        description: `Thanks for rating ${
          target?.doctorName ?? "your specialist"
        }. Your feedback is now live.`,
      })
    }

    return result
  }

  async function handleDownloadReceipt(
    appointment: PatientAppointment,
    payment: PatientPayment
  ) {
    const isRefund = payment.status === "Refunded"

    try {
      const filename = await downloadReceipt({
        kind: isRefund ? "refund" : "payment",
        invoiceNo: payment.invoiceNo,
        txId: payment.txId,
        issuedTo: user?.name ?? "HealLink patient",
        issuedToEmail: user?.email,
        doctorName: appointment.doctorName,
        doctorSpecialty: appointment.doctorSpecialty,
        doctorRegistrationNo: appointment.doctorRegistrationNo || undefined,
        doctorClinicName: appointment.clinicName || undefined,
        appointmentId: appointment.appointmentCode || appointment.id,
        appointmentDate: appointment.date,
        appointmentStartTime: appointment.startTime,
        appointmentEndTime: appointment.endTime,
        paymentDate: payment.date,
        amount: payment.amount,
        consultationFee:
          appointment.totalPayable > 0 ? appointment.fee : undefined,
        platformFee: payment.platformFee,
        doctorPayout: payment.doctorEarning,
        method: payment.method,
        gateway: payment.gateway,
        status: payment.status,
        visitMode: appointment.mode,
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

  async function handleDownloadPrescription(appointment: PatientAppointment) {
    const prescription = appointment.prescription
    if (!prescription) return

    try {
      const filename = await downloadPrescription({
        appointmentCode: appointment.appointmentCode || appointment.id,
        issuedAt: prescription.issuedAt,
        patientName: user?.name ?? "HealLink patient",
        patientEmail: user?.email,
        patientPhone: user?.phone,
        doctorName: appointment.doctorName,
        doctorSpecialty: appointment.doctorSpecialty,
        doctorRegistrationNo: appointment.doctorRegistrationNo || undefined,
        doctorClinicName: appointment.clinicName || undefined,
        doctorClinicAddress: appointment.clinicAddress || undefined,
        appointmentDate: appointment.date,
        appointmentStartTime: appointment.startTime,
        appointmentEndTime: appointment.endTime,
        visitMode: appointment.mode,
        diagnosis: prescription.diagnosis,
        medicines: prescription.medicines,
        notes: prescription.notes,
        fileUrl: prescription.fileUrl || undefined,
      })

      toast.success("Prescription PDF downloaded", {
        description: `${filename} was saved to your device.`,
      })
    } catch {
      toast.error("Could not generate prescription PDF", {
        description: "Please try again in a moment.",
      })
    }
  }

  async function handleConfirmCancel() {
    if (!cancelTarget || cancelling) return

    setCancelling(true)
    const result = await cancelBooking(cancelTarget.id)
    setCancelling(false)

    if (!result.ok) {
      toast.error("Could not cancel appointment", {
        description: result.error,
      })
      return
    }

    setCancelId(null)
    toast.success("Appointment cancelled", {
      description: `${cancelTarget.appointmentCode || cancelTarget.id} with ${
        cancelTarget.doctorName
      } was cancelled.${
        cancelTarget.paymentStatus === "Paid"
          ? " Your payment is marked for refund."
          : " The slot has been released."
      }`,
    })
  }

  const showLoading = patientLoading && appointments.length === 0
  const showError = !!patientError && appointments.length === 0

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4">
        <SectionTitle
          title="My Appointments"
          description="Track every visit from pending to completed, revisit consultation notes and cancel pending or confirmed bookings."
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

        {patientError && appointments.length > 0 ? (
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

        <p className="text-xs leading-4 text-ink-muted" role="status">
          Showing {filtered.length} of {appointments.length} appointments
        </p>

        <div className="overflow-hidden rounded-lg border border-line bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] border-collapse text-left">
              <thead>
                <tr className="h-[41px] border-b border-line bg-surface">
                  {[
                    "Booking ID",
                    "Specialist",
                    "Schedule & Mode",
                    "Payment",
                    "Status",
                    "Action",
                  ].map((heading, index) => (
                    <th
                      key={heading}
                      scope="col"
                      className={cn(
                        "px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted",
                        index === 5 && "text-right"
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
                    <td colSpan={6}>
                      <div
                        role="status"
                        className="flex flex-col items-center justify-center gap-2 py-12 text-xs text-ink-muted"
                      >
                        <LoaderCircle
                          className="size-5 animate-spin text-brand"
                          aria-hidden="true"
                        />
                        Loading your appointments…
                      </div>
                    </td>
                  </tr>
                ) : showError ? (
                  <tr>
                    <td colSpan={6}>
                      <EmptyState
                        icon={AlertCircle}
                        title="Couldn't load appointments"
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
                        className="py-12"
                      />
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <EmptyState
                        icon={CalendarX2}
                        title={currentTab.emptyTitle}
                        description={currentTab.emptyDetail}
                        action={
                          tab === "upcoming" || tab === "all" ? (
                            <Link
                              href="/specialists"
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
                    const receiptPayment = payments.find(
                      (payment) =>
                        payment.appointmentId === appointment.id &&
                        (payment.status === "Paid" ||
                          payment.status === "Refunded")
                    )
                    const receiptLabel =
                      receiptPayment?.status === "Refunded"
                        ? "Download refund receipt PDF"
                        : "Download receipt PDF"
                    const bookingCode =
                      appointment.appointmentCode || appointment.id
                    const prescription = appointment.prescription
                    const hasPrescription =
                      prescription &&
                      (prescription.diagnosis ||
                        prescription.medicines.length > 0 ||
                        prescription.notes)

                    return (
                      <tr
                        key={appointment.id}
                        className="border-b border-line last:border-b-0"
                      >
                        <td className="px-4 py-4 align-middle font-mono text-[13px] leading-[18px] text-ink">
                          {bookingCode}
                        </td>
                        <td className="px-4 py-4 align-middle">
                          <p className="text-sm leading-[21px] font-medium text-ink">
                            {appointment.doctorName}
                          </p>
                          <p className="text-xs leading-[18px] text-ink-muted">
                            {appointment.doctorSpecialty}
                          </p>
                          {appointment.doctorRegistrationNo ? (
                            <p className="mt-0.5 font-mono text-[11px] leading-4 text-ink-muted/80">
                              {appointment.doctorRegistrationNo}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-4 align-middle">
                          <p className="text-sm leading-[21px] text-ink-muted">
                            {formatLongDate(appointment.date)} ·{" "}
                            {formatTimeRange(
                              appointment.startTime,
                              appointment.endTime
                            )}{" "}
                            ({appointment.mode === "Online"
                              ? "Video"
                              : "In-Person"})
                          </p>
                          <p className="mt-0.5 max-w-[300px] text-xs leading-[18px] text-ink-muted">
                            {appointment.symptoms ||
                              appointment.reason ||
                              "General consultation"}
                          </p>
                          {hasPrescription && prescription ? (
                            <p className="mt-1 max-w-[320px] text-[11px] leading-4 text-brand">
                              Rx:{" "}
                              {prescription.diagnosis ||
                                `${prescription.medicines.length} medicine(s)`}
                              {prescription.medicines.length > 0 &&
                              prescription.diagnosis
                                ? ` · ${prescription.medicines.length} medicine(s)`
                                : ""}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-4 align-middle">
                          <div className="flex flex-col items-start gap-1">
                            <StatusBadge status={appointment.paymentStatus} />
                            <span className="text-[11px] leading-4 text-ink-muted">
                              {formatMoneyExact(appointment.totalPayable)}
                            </span>
                            {receiptPayment ? (
                              <span className="font-mono text-[10px] leading-3 text-ink-muted/80">
                                {receiptPayment.txId}
                              </span>
                            ) : null}
                          </div>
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

                            {canCancel(appointment) ? (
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

                            {appointment.status === "Completed" ? (
                              appointment.review ? (
                                <span
                                  title={
                                    appointment.review.comment ||
                                    "Your submitted rating"
                                  }
                                  className="inline-flex h-7 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 text-[11px] leading-4 font-semibold text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
                                >
                                  <Star
                                    className="size-3.5 fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400"
                                    aria-hidden="true"
                                  />
                                  Rated {appointment.review.rating}/5
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setReviewId(appointment.id)}
                                  className={buttonClass(
                                    "primary",
                                    "sm",
                                    "h-7 px-3"
                                  )}
                                >
                                  <Star
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                  Rate Doctor
                                </button>
                              )
                            ) : null}

                            {hasPrescription && prescription ? (
                              <button
                                type="button"
                                onClick={() =>
                                  handleDownloadPrescription(appointment)
                                }
                                className={buttonClass(
                                  "outline",
                                  "sm",
                                  "h-7 px-3"
                                )}
                              >
                                Download Prescription PDF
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

      <ReviewDialog
        appointment={reviewTarget}
        onClose={() => setReviewId(null)}
        onSubmit={handleSubmitReview}
      />

      <ConfirmDialog
        open={!!cancelTarget}
        busy={cancelling}
        onClose={() => {
          if (!cancelling) setCancelId(null)
        }}
        onConfirm={handleConfirmCancel}
        title="Cancel this appointment?"
        description={
          cancelTarget
            ? `Your visit with ${cancelTarget.doctorName} on ${formatDate(
                cancelTarget.date,
                { weekday: true }
              )} at ${cancelTarget.time} will be cancelled and the slot released.${
                cancelTarget.paymentStatus === "Paid"
                  ? " Your payment will be marked for refund within 3–5 business days."
                  : ""
              }`
            : "This will release your booking."
        }
        confirmLabel={cancelling ? "Cancelling…" : "Yes, cancel booking"}
        cancelLabel="Keep appointment"
      />
    </div>
  )
}
