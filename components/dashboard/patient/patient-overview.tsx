"use client"

import * as React from "react"
import Link from "next/link"
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Heart,
  LoaderCircle,
  RefreshCw,
  Star,
  Video,
  Wallet,
} from "lucide-react"
import { toast } from "sonner"

import { useAuth } from "@/components/auth-provider"
import {
  getTodayIso,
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
  formatTimeRange,
  getDayHint,
  type PatientAppointment,
  type PatientPayment,
} from "@/lib/dashboard-data"
import { downloadPrescription } from "@/lib/prescription"
import { downloadReceipt } from "@/lib/receipt"
import { cn } from "@/lib/utils"
import { ReviewDialog } from "./review-dialog"

type FilterId = "all" | "confirmed" | "pending"

const FILTERS: Array<{ id: FilterId; label: string }> = [
  { id: "all", label: "All" },
  { id: "confirmed", label: "Confirmed" },
  { id: "pending", label: "Pending" },
]

function sortByDateTime(a: PatientAppointment, b: PatientAppointment) {
  return `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)
}

function matchesFilter(appointment: PatientAppointment, filter: FilterId) {
  if (filter === "all") return true
  if (filter === "confirmed") return appointment.status === "Confirmed"
  return appointment.status === "Pending"
}

function canCancel(appointment: PatientAppointment) {
  return (
    appointment.status === "Pending" || appointment.status === "Confirmed"
  )
}

function hasPrescriptionContent(appointment: PatientAppointment) {
  const prescription = appointment.prescription
  return Boolean(
    prescription &&
      (prescription.diagnosis ||
        prescription.medicines.length > 0 ||
        prescription.notes)
  )
}

export function PatientOverview() {
  const { user } = useAuth()
  const {
    appointments,
    payments,
    savedDoctors,
    patientLoading,
    patientError,
    refreshPatientData,
    cancelAppointment: cancelBooking,
    reviewAppointment,
  } = useDashboardStore()
  const [filter, setFilter] = React.useState<FilterId>("all")
  const [cancelId, setCancelId] = React.useState<string | null>(null)
  const [cancelling, setCancelling] = React.useState(false)
  const [reviewId, setReviewId] = React.useState<string | null>(null)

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

  const todayIso = getTodayIso()

  const upcoming = appointments
    .filter(
      (appointment) =>
        appointment.status === "Pending" ||
        appointment.status === "Confirmed" ||
        appointment.status === "In-Progress"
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
      const isUpcoming = (item: PatientAppointment) =>
        item.status === "Pending" ||
        item.status === "Confirmed" ||
        item.status === "In-Progress"
      const aUpcoming = isUpcoming(a)
      const bUpcoming = isUpcoming(b)
      if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1
      const left = `${a.date} ${a.startTime}`
      const right = `${b.date} ${b.startTime}`
      return aUpcoming ? left.localeCompare(right) : right.localeCompare(left)
    })

  const recentPayments = payments
    .filter(
      (payment) => payment.status === "Paid" || payment.status === "Refunded"
    )
    .sort((a, b) =>
      (b.paidAt || b.date).localeCompare(a.paidAt || a.date)
    )
    .slice(0, 3)

  const cancelTarget = cancelId
    ? (appointments.find((appointment) => appointment.id === cancelId) ?? null)
    : null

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

  async function handleDownloadPayment(payment: PatientPayment) {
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
        consultationFee: Math.max(0, payment.amount - payment.platformFee),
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

  const nextHint = next
    ? `Next: ${getDayHint(next.date, todayIso)}, ${next.time}`
    : "Nothing booked yet"

  const showLoading = patientLoading && appointments.length === 0

  return (
    <div className="flex flex-col gap-6">
      {patientError ? (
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
          hint="SSLCommerz"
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
            <table className="w-full min-w-[960px] border-collapse text-left">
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
                {showLoading ? (
                  <tr>
                    <td colSpan={5}>
                      <div
                        role="status"
                        className="flex flex-col items-center justify-center gap-2 py-10 text-xs text-ink-muted"
                      >
                        <LoaderCircle
                          className="size-5 animate-spin text-brand"
                          aria-hidden="true"
                        />
                        Loading your appointments…
                      </div>
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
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
                          <Link
                            href="/specialists"
                            className={buttonClass("primary", "sm")}
                          >
                            Book a consultation
                          </Link>
                        }
                        className="py-10"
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

                    return (
                      <tr
                        key={appointment.id}
                        className="border-b border-line last:border-b-0"
                      >
                        <td className="px-4 py-4 align-middle font-mono text-[13px] leading-[18px] text-ink">
                          {appointment.appointmentCode || appointment.id}
                        </td>
                        <td className="px-4 py-4 align-middle">
                          <p className="text-sm leading-[21px] font-medium text-ink">
                            {appointment.doctorName}
                          </p>
                          <p className="text-xs leading-[18px] text-ink-muted">
                            {appointment.departmentName ||
                              appointment.doctorSpecialty}
                          </p>
                        </td>
                        <td className="px-4 py-4 align-middle text-sm leading-[21px] text-ink-muted">
                          {formatLongDate(appointment.date)} ·{" "}
                          {formatTimeRange(
                            appointment.startTime,
                            appointment.endTime
                          )}{" "}
                          ({appointment.mode === "Online" ? "Video" : "In-Person"})
                        </td>
                        <td className="px-4 py-4 align-middle">
                          <div className="flex flex-col items-start gap-1">
                            <StatusBadge status={appointment.status} />
                            <StatusBadge
                              status={appointment.paymentStatus}
                              className="h-[18px] px-2 text-[10px]"
                            />
                          </div>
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

                            {hasPrescriptionContent(appointment) ? (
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
                                Download Receipt PDF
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
              {recentPayments.map((payment) => (
                <li
                  key={payment.id}
                  className="flex items-center justify-between gap-3 border-b border-line py-3 last:border-b-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[13px] leading-[18px] text-ink">
                      {payment.txId}
                    </p>
                    <p className="mt-0.5 truncate text-xs leading-[18px] text-ink-muted">
                      {payment.doctorName} · {payment.gateway}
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
              ))}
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
                        {docDept} ·{" "}
                        {formatMoneyExact(doctor.baseFee).replace(".00", "")}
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
