"use client"

import * as React from "react"
import Link from "next/link"
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  LoaderCircle,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Video,
  XCircle,
} from "lucide-react"
import { toast } from "sonner"

import { useAuth } from "@/components/auth-provider"
import {
  ApiError,
  appointmentApi,
  paymentApi,
  slotApi,
  type BackendAppointment,
  type BackendDoctor,
  type BackendPaymentGateway,
  type BackendPaymentMethod,
  type BackendSlot,
} from "@/lib/api"
import {
  formatDate,
  formatMoneyExact,
  formatTimeRange,
} from "@/lib/dashboard-data"
import { cn } from "@/lib/utils"

const PAYMENT_METHODS_BY_GATEWAY: Record<
  BackendPaymentGateway,
  Array<{ id: BackendPaymentMethod; label: string; hint: string }>
> = {
  SSLCOMMERZ: [
    { id: "bKash", label: "bKash", hint: "Mobile wallet" },
    { id: "Card", label: "Card", hint: "Visa / Mastercard" },
    { id: "Nagad", label: "Nagad", hint: "Mobile wallet" },
  ],
  STRIPE: [{ id: "Card", label: "Card", hint: "Visa / Mastercard" }],
}

const EMPTY_SLOTS: BackendSlot[] = []

type ModeFilter = "ALL" | "ONLINE" | "IN_PERSON"

const MODE_FILTERS: Array<{ id: ModeFilter; label: string }> = [
  { id: "ALL", label: "All modes" },
  { id: "ONLINE", label: "Online Video" },
  { id: "IN_PERSON", label: "In-Person" },
]

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback
}

function isFutureSlot(slot: BackendSlot): boolean {
  const start = new Date(`${slot.date}T${slot.startTime}:00`)
  return !Number.isNaN(start.getTime()) && start.getTime() > Date.now()
}

function sortSlots(a: BackendSlot, b: BackendSlot): number {
  const left = `${a.date} ${a.startTime}`
  const right = `${b.date} ${b.startTime}`
  return left.localeCompare(right)
}

function ModeBadge({ mode }: { mode: BackendSlot["mode"] }) {
  const online = mode === "ONLINE"
  const Icon = online ? Video : MapPin

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
        online
          ? "bg-brand-soft text-brand"
          : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {online ? "Online" : "In-Person"}
    </span>
  )
}

function getExpiryLabel(expiresAt: string | null): string | null {
  if (!expiresAt) return null
  const parsed = new Date(expiresAt)
  if (Number.isNaN(parsed.getTime())) return null

  return parsed.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  })
}

export function BookingPanel({ doctor }: { doctor: BackendDoctor }) {
  const { user, isReady } = useAuth()
  const isPatient = user?.role === "Patient"

  const [slotResult, setSlotResult] = React.useState<{
    key: string
    slots: BackendSlot[]
    error: string | null
  } | null>(null)
  const [reloadKey, setReloadKey] = React.useState(0)
  const fetchKey = `${doctor._id}:${user?.id ?? "guest"}:${reloadKey}`

  const [selectedSlotId, setSelectedSlotId] = React.useState<string | null>(
    null
  )
  const [modeFilter, setModeFilter] = React.useState<ModeFilter>("ALL")
  const [bookingMode, setBookingMode] =
    React.useState<BackendSlot["mode"]>("IN_PERSON")
  const [updatingMode, setUpdatingMode] = React.useState(false)
  const [symptoms, setSymptoms] = React.useState("")
  const [notes, setNotes] = React.useState("")
  const [booking, setBooking] = React.useState<BackendAppointment | null>(null)
  const [bookingError, setBookingError] = React.useState<string | null>(null)
  const [bookingSubmitting, setBookingSubmitting] = React.useState(false)

  const [gateway, setGateway] = React.useState<BackendPaymentGateway>("SSLCOMMERZ")
  const [paymentMethod, setPaymentMethod] =
    React.useState<BackendPaymentMethod>("bKash")
  const [paying, setPaying] = React.useState(false)
  const [payError, setPayError] = React.useState<string | null>(null)
  const [cancelling, setCancelling] = React.useState(false)

  const suspended = doctor.isSuspended

  React.useEffect(() => {
    if (!isPatient || suspended) return

    let active = true

    slotApi
      .list({ doctorId: doctor._id, isBooked: false, limit: 100 })
      .then((data) => {
        if (!active) return

        const available = (Array.isArray(data) ? data : [])
          .filter((slot) => !slot.isBooked && isFutureSlot(slot))
          .sort(sortSlots)

        setSlotResult({ key: fetchKey, slots: available, error: null })
      })
      .catch((error) => {
        if (!active) return
        setSlotResult({
          key: fetchKey,
          slots: [],
          error: getErrorMessage(
            error,
            "Couldn't load available consultation slots. Please try again."
          ),
        })
      })

    return () => {
      active = false
    }
  }, [doctor._id, fetchKey, isPatient, suspended])

  const slotResultReady = slotResult?.key === fetchKey
  const slots = slotResultReady ? slotResult.slots : EMPTY_SLOTS
  const slotsError = slotResultReady ? slotResult.error : null
  const slotsLoading = isPatient && !suspended && !slotResultReady

  const modeCounts = React.useMemo(
    () => ({
      ALL: slots.length,
      ONLINE: slots.filter((slot) => slot.mode === "ONLINE").length,
      IN_PERSON: slots.filter((slot) => slot.mode === "IN_PERSON").length,
    }),
    [slots]
  )

  const visibleSlots = React.useMemo(
    () =>
      modeFilter === "ALL"
        ? slots
        : slots.filter((slot) => slot.mode === modeFilter),
    [slots, modeFilter]
  )

  const groupedSlots = React.useMemo(() => {
    const groups: Array<{ date: string; slots: BackendSlot[] }> = []

    for (const slot of visibleSlots) {
      const last = groups[groups.length - 1]
      if (last && last.date === slot.date) {
        last.slots.push(slot)
      } else {
        groups.push({ date: slot.date, slots: [slot] })
      }
    }

    return groups
  }, [visibleSlots])

  const selectedSlot =
    visibleSlots.find((slot) => slot._id === selectedSlotId) ?? null

  const availableMethods = PAYMENT_METHODS_BY_GATEWAY[gateway]
  const effectivePaymentMethod = availableMethods.some(
    (method) => method.id === paymentMethod
  )
    ? paymentMethod
    : availableMethods[0].id

  function refreshSlots() {
    setReloadKey((key) => key + 1)
  }

  async function handleBook(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedSlot) {
      setBookingError("Please select an available consultation slot first.")
      return
    }

    setBookingSubmitting(true)
    setBookingError(null)

    try {
      const appointment = await appointmentApi.create({
        slotId: selectedSlot._id,
        mode: bookingMode,
        symptoms: symptoms.trim() || undefined,
        notes: notes.trim() || undefined,
      })

      setBooking(appointment)
      setSelectedSlotId(null)
      setSymptoms("")
      setNotes("")
      setGateway("SSLCOMMERZ")
      setPaymentMethod("bKash")
      setPayError(null)
      refreshSlots()
      toast.success("Slot reserved", {
        description: `Appointment ${appointment.appointmentCode} is held for 30 minutes until payment.`,
      })
    } catch (error) {
      setBookingError(
        getErrorMessage(
          error,
          "Couldn't book this slot. Please choose another slot and try again."
        )
      )

      if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
        setSelectedSlotId(null)
        refreshSlots()
      }
    } finally {
      setBookingSubmitting(false)
    }
  }

  async function handleChangeBookingMode(nextMode: BackendSlot["mode"]) {
    if (!booking || booking.mode === nextMode || updatingMode || paying) return

    setUpdatingMode(true)
    setPayError(null)

    try {
      const updated = await appointmentApi.update(booking._id, {
        mode: nextMode,
      })
      setBooking(updated)
      toast.success("Consultation mode updated", {
        description:
          nextMode === "IN_PERSON"
            ? "Switched to In-Person clinic consultation."
            : "Switched to Online Video consultation.",
      })
    } catch (error) {
      setPayError(
        getErrorMessage(
          error,
          "Couldn't update consultation mode. Please try again."
        )
      )
    } finally {
      setUpdatingMode(false)
    }
  }

  async function handlePay() {
    if (!booking) return

    setPaying(true)
    setPayError(null)

    try {
      const result = await paymentApi.initiate({
        appointmentId: booking._id,
        gateway,
        paymentMethod: effectivePaymentMethod,
      })

      if (!result.gatewayPageURL) {
        throw new ApiError(
          "The payment gateway did not return a checkout link. Please try again.",
          500
        )
      }

      window.location.assign(result.gatewayPageURL)
    } catch (error) {
      setPayError(
        getErrorMessage(
          error,
          "Couldn't start the payment. Please try again in a moment."
        )
      )
      setPaying(false)
    }
  }

  async function handleCancelBooking() {
    if (!booking) return

    setCancelling(true)
    setPayError(null)

    try {
      await appointmentApi.cancel(booking._id, "Cancelled before payment")
      toast.success("Appointment cancelled", {
        description: "The slot has been released for other patients.",
      })
      setBooking(null)
      refreshSlots()
    } catch (error) {
      setPayError(
        getErrorMessage(
          error,
          "Couldn't cancel this appointment. If the hold already expired, choose a new slot."
        )
      )
    } finally {
      setCancelling(false)
    }
  }

  function handleBackToSlots() {
    setBooking(null)
    setPayError(null)
    refreshSlots()
  }

  // ---------------- Unavailable specialist ----------------
  if (suspended) {
    return (
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-line bg-page p-4">
        <div>
          <h2 className="font-display text-sm font-semibold text-ink">
            Consultation Booking
          </h2>
          <p className="mt-1.5 text-xs leading-5 text-ink-muted">
            This specialist is temporarily unavailable and isn&apos;t accepting
            new appointments right now.
          </p>
        </div>
        <Link
          href="/specialists"
          className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-line bg-card px-4 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
        >
          Browse Other Specialists
        </Link>
      </div>
    )
  }

  // ---------------- Session loading ----------------
  if (!isReady) {
    return (
      <div className="flex flex-col gap-4 rounded-lg border border-line bg-page p-4">
        <h2 className="font-display text-sm font-semibold text-ink">
          Consultation Booking
        </h2>
        <div className="h-9 w-full animate-pulse rounded-lg bg-surface" />
        <div className="h-10 w-full animate-pulse rounded-lg bg-surface" />
      </div>
    )
  }

  // ---------------- Guest ----------------
  if (!user) {
    const nextPath = `/specialists/${doctor._id}`

    return (
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-line bg-page p-4">
        <div>
          <h2 className="font-display text-sm font-semibold text-ink">
            Consultation Booking
          </h2>
          <p className="mt-1.5 text-xs leading-5 text-ink-muted">
            Sign in with a patient account to choose an available slot and pay
            the consultation fee ({formatMoneyExact(doctor.baseFee)}) online.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Link
            href={`/login?next=${encodeURIComponent(nextPath)}`}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-strong dark:text-[#04201f]"
          >
            <CalendarDays className="size-4" aria-hidden="true" />
            Login to Book Appointment
          </Link>
          <Link
            href={`/register?next=${encodeURIComponent(nextPath)}`}
            className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-line bg-card px-4 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
          >
            Create Patient Account
          </Link>
        </div>
      </div>
    )
  }

  // ---------------- Non-patient roles ----------------
  if (!isPatient) {
    return (
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-line bg-page p-4">
        <div>
          <h2 className="font-display text-sm font-semibold text-ink">
            Consultation Booking
          </h2>
          <p className="mt-1.5 text-xs leading-5 text-ink-muted">
            Only patient accounts can book appointments and pay consultation
            fees. You&apos;re signed in as {user.role === "Doctor" ? "a specialist" : "an admin"}.
          </p>
        </div>
        <Link
          href="/specialists"
          className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-line bg-card px-4 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
        >
          Browse More Specialists
        </Link>
      </div>
    )
  }

  // ---------------- Payment step ----------------
  if (booking) {
    const expiryLabel = getExpiryLabel(booking.expiresAt)

    return (
      <div className="flex flex-col gap-4 rounded-lg border border-brand/40 bg-page p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-ink">
              <CreditCard className="size-4 text-brand" aria-hidden="true" />
              Complete Payment
            </h2>
            <p className="mt-1 text-[11px] text-ink-muted">
              Appointment{" "}
              <span className="font-mono font-semibold text-brand">
                {booking.appointmentCode}
              </span>
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
            <Clock className="size-3" aria-hidden="true" />
            Awaiting payment
          </span>
        </div>

        <div className="rounded-lg border border-line bg-card p-3 text-xs">
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold text-ink">
              {formatDate(booking.date, { weekday: true })}
            </span>
            <ModeBadge mode={booking.mode} />
          </div>
          <p className="mt-1 text-ink-muted">
            {formatTimeRange(booking.startTime, booking.endTime)} ·{" "}
            {booking.doctorName}
          </p>
        </div>

        <dl className="flex flex-col gap-1.5 text-xs">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-muted">Consultation fee</dt>
            <dd className="font-medium text-ink tabular-nums">
              {formatMoneyExact(booking.consultationFee)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-muted">Platform fee</dt>
            <dd className="font-medium text-ink tabular-nums">
              {formatMoneyExact(booking.platformFee)}
            </dd>
          </div>
          <div className="mt-1 flex items-center justify-between gap-3 border-t border-line pt-2">
            <dt className="font-semibold text-ink">Total payable</dt>
            <dd className="font-display text-base font-bold text-ink tabular-nums">
              {formatMoneyExact(booking.totalPayable)}
            </dd>
          </div>
        </dl>

        {expiryLabel ? (
          <p className="flex items-start gap-1.5 rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] leading-4 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
            <Clock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>
              This slot is held for you until{" "}
              <strong className="font-semibold">{expiryLabel}</strong>. Pay
              before then to confirm your appointment.
            </span>
          </p>
        ) : null}

        {payError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[#fecaca] bg-[#fef2f2] p-2.5 text-[11px] leading-4 text-[#991b1b] dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-200"
          >
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>{payError}</span>
          </div>
        ) : null}

        <div>
          <p className="text-[11px] font-semibold text-ink">
            Consultation mode
          </p>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {(
              [
                {
                  id: "IN_PERSON",
                  label: "In-Person",
                  hint: doctor.clinic?.name || "Clinic visit",
                  icon: MapPin,
                },
                {
                  id: "ONLINE",
                  label: "Online Video",
                  hint: "Telehealth call",
                  icon: Video,
                },
              ] as const
            ).map((option) => {
              const Icon = option.icon
              const active = booking.mode === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  disabled={paying || updatingMode || cancelling}
                  onClick={() => handleChangeBookingMode(option.id)}
                  className={cn(
                    "rounded-lg border px-2.5 py-2 text-left transition-colors disabled:opacity-60",
                    active
                      ? "border-brand bg-brand-soft text-brand"
                      : "border-line bg-card text-ink hover:border-brand/50"
                  )}
                >
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold">
                    <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                    {option.label}
                  </span>
                  <span className="mt-0.5 block truncate text-[10px] text-ink-muted">
                    {option.hint}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <p className="text-[11px] font-semibold text-ink">Payment gateway</p>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {(
              [
                { id: "SSLCOMMERZ", label: "SSLCommerz", hint: "bKash · Card · Nagad" },
                { id: "STRIPE", label: "Stripe", hint: "Card only" },
              ] as Array<{ id: BackendPaymentGateway; label: string; hint: string }>
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={gateway === option.id}
                disabled={paying}
                onClick={() => {
                  setGateway(option.id)
                  if (option.id === "STRIPE") setPaymentMethod("Card")
                }}
                className={cn(
                  "rounded-lg border px-2.5 py-2 text-left transition-colors disabled:opacity-60",
                  gateway === option.id
                    ? "border-brand bg-brand-soft text-brand"
                    : "border-line bg-card text-ink hover:border-brand/50"
                )}
              >
                <span className="block text-[11px] font-semibold">
                  {option.label}
                </span>
                <span className="mt-0.5 block text-[10px] text-ink-muted">
                  {option.hint}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[11px] font-semibold text-ink">Pay with</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {availableMethods.map((method) => (
              <button
                key={method.id}
                type="button"
                aria-pressed={effectivePaymentMethod === method.id}
                disabled={paying}
                onClick={() => setPaymentMethod(method.id)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors disabled:opacity-60",
                  effectivePaymentMethod === method.id
                    ? "border-brand bg-brand text-white dark:text-[#04201f]"
                    : "border-line bg-card text-ink-muted hover:border-brand/50 hover:text-brand"
                )}
              >
                {method.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={handlePay}
            disabled={paying || cancelling}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-60 dark:text-[#04201f]"
          >
            {paying ? (
              <>
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                Redirecting to payment…
              </>
            ) : (
              <>
                <ShieldCheck className="size-4" aria-hidden="true" />
                Pay {formatMoneyExact(booking.totalPayable)} Securely
              </>
            )}
          </button>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleCancelBooking}
              disabled={paying || cancelling}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-muted transition-colors hover:text-red-600 disabled:opacity-60"
            >
              {cancelling ? (
                <LoaderCircle className="size-3 animate-spin" aria-hidden="true" />
              ) : (
                <XCircle className="size-3" aria-hidden="true" />
              )}
              Cancel appointment
            </button>
            <button
              type="button"
              onClick={handleBackToSlots}
              disabled={paying || cancelling}
              className="text-[11px] font-semibold text-brand hover:underline disabled:opacity-60"
            >
              Choose another slot
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ---------------- Slot selection step ----------------
  return (
    <form
      onSubmit={handleBook}
      className="flex flex-col justify-between gap-4 rounded-lg border border-line bg-page p-4"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-ink">
            <CalendarDays className="size-4 text-brand" aria-hidden="true" />
            Consultation Booking
          </h2>
          <button
            type="button"
            onClick={refreshSlots}
            disabled={slotsLoading}
            aria-label="Refresh available slots"
            title="Refresh available slots"
            className="inline-flex size-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-brand-soft hover:text-brand disabled:opacity-50"
          >
            <RefreshCw
              className={cn("size-3.5", slotsLoading && "animate-spin")}
              aria-hidden="true"
            />
          </button>
        </div>
        <p className="mt-1 text-xs leading-5 text-ink-muted">
          Pick an available slot for{" "}
          <span className="font-semibold text-ink">{doctorNameFrom(doctor)}</span>{" "}
          and pay securely online to confirm.
        </p>

        {slots.length > 0 ? (
          <div
            role="group"
            aria-label="Filter slots by consultation mode"
            className="mt-3 flex flex-wrap items-center gap-1.5"
          >
            {MODE_FILTERS.map((item) => {
              const active = modeFilter === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setModeFilter(item.id)
                    setBookingError(null)
                    if (
                      selectedSlot &&
                      item.id !== "ALL" &&
                      selectedSlot.mode !== item.id
                    ) {
                      setSelectedSlotId(null)
                    }
                  }}
                  className={cn(
                    "inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[10px] font-semibold transition-colors",
                    active
                      ? "border-brand bg-brand text-white dark:text-[#04201f]"
                      : "border-line bg-card text-ink-muted hover:border-brand/50 hover:text-brand"
                  )}
                >
                  {item.id === "ONLINE" ? (
                    <Video className="size-3" aria-hidden="true" />
                  ) : item.id === "IN_PERSON" ? (
                    <MapPin className="size-3" aria-hidden="true" />
                  ) : null}
                  {item.label} ({modeCounts[item.id]})
                </button>
              )
            })}
          </div>
        ) : null}

        {slotsLoading && slots.length === 0 ? (
          <div className="mt-3 flex flex-col gap-2" aria-label="Loading slots">
            <div className="h-16 animate-pulse rounded-lg bg-surface" />
            <div className="h-16 animate-pulse rounded-lg bg-surface" />
          </div>
        ) : slotsError ? (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-lg border border-[#fecaca] bg-[#fef2f2] p-2.5 text-[11px] leading-4 text-[#991b1b] dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-200"
          >
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <div className="flex flex-col gap-1.5">
              <span>{slotsError}</span>
              <button
                type="button"
                onClick={refreshSlots}
                className="self-start font-semibold underline"
              >
                Try again
              </button>
            </div>
          </div>
        ) : slots.length === 0 ? (
          <div className="mt-3 rounded-lg border border-dashed border-line bg-card p-3 text-center">
            <Clock className="mx-auto size-5 text-ink-muted" aria-hidden="true" />
            <p className="mt-1.5 text-xs font-semibold text-ink">
              No open consultation slots
            </p>
            <p className="mt-1 text-[11px] leading-4 text-ink-muted">
              This specialist hasn&apos;t published upcoming slots right now.
              Please check back soon or refresh.
            </p>
          </div>
        ) : visibleSlots.length === 0 ? (
          <div className="mt-3 rounded-lg border border-dashed border-line bg-card p-3 text-center">
            <Clock className="mx-auto size-5 text-ink-muted" aria-hidden="true" />
            <p className="mt-1.5 text-xs font-semibold text-ink">
              No {modeFilter === "ONLINE" ? "online video" : "in-person"} slots
              available
            </p>
            <p className="mt-1 text-[11px] leading-4 text-ink-muted">
              Try another consultation mode or show every open slot.
            </p>
            <button
              type="button"
              onClick={() => setModeFilter("ALL")}
              className="mt-2 text-[11px] font-semibold text-brand hover:underline"
            >
              Show all slots
            </button>
          </div>
        ) : (
          <div className="mt-3 flex max-h-[230px] flex-col gap-3 overflow-y-auto pr-1">
            {groupedSlots.map((group) => (
              <div key={group.date}>
                <p className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                  {formatDate(group.date, { weekday: true })}
                </p>
                <div className="mt-1.5 flex flex-col gap-1.5">
                  {group.slots.map((slot) => {
                    const selected = slot._id === selectedSlotId
                    return (
                      <button
                        key={slot._id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          if (selected) {
                            setSelectedSlotId(null)
                          } else {
                            setSelectedSlotId(slot._id)
                            setBookingMode(slot.mode)
                          }
                        }}
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors",
                          selected
                            ? "border-brand bg-brand-soft"
                            : "border-line bg-card hover:border-brand/50"
                        )}
                      >
                        <span className="flex flex-col gap-0.5">
                          <span
                            className={cn(
                              "text-xs font-semibold tabular-nums",
                              selected ? "text-brand" : "text-ink"
                            )}
                          >
                            {formatTimeRange(slot.startTime, slot.endTime)}
                          </span>
                          <span className="text-[10px] text-ink-muted">
                            Fee {formatMoneyExact(slot.fee)}
                          </span>
                        </span>
                        <span className="flex items-center gap-1.5">
                          <ModeBadge mode={slot.mode} />
                          {selected ? (
                            <CheckCircle2
                              className="size-4 text-brand"
                              aria-label="Selected"
                            />
                          ) : null}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {slots.length > 0 ? (
          <div className="mt-3 flex flex-col gap-2">
            {selectedSlot ? (
              <div>
                <p className="text-[11px] font-semibold text-ink">
                  Consultation type
                </p>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(
                    [
                      {
                        id: "IN_PERSON",
                        label: "In-Person",
                        icon: MapPin,
                      },
                      {
                        id: "ONLINE",
                        label: "Online Video",
                        icon: Video,
                      },
                    ] as const
                  ).map((option) => {
                    const Icon = option.icon
                    const active = bookingMode === option.id
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setBookingMode(option.id)}
                        className={cn(
                          "inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors",
                          active
                            ? "border-brand bg-brand-soft text-brand"
                            : "border-line bg-card text-ink-muted hover:border-brand/50 hover:text-ink"
                        )}
                      >
                        <Icon className="size-3.5" aria-hidden="true" />
                        {option.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : null}
            <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink">
              Symptoms / reason for visit
              <textarea
                value={symptoms}
                onChange={(event) => setSymptoms(event.target.value)}
                rows={2}
                maxLength={1000}
                placeholder="Optional — helps the specialist prepare"
                className="w-full resize-none rounded-lg border border-line bg-card px-2.5 py-2 text-xs font-normal text-ink placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink">
              Note for the specialist
              <input
                type="text"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                maxLength={1000}
                placeholder="Optional"
                className="h-9 w-full rounded-lg border border-line bg-card px-2.5 text-xs font-normal text-ink placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </label>
          </div>
        ) : null}

        {bookingError ? (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-lg border border-[#fecaca] bg-[#fef2f2] p-2.5 text-[11px] leading-4 text-[#991b1b] dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-200"
          >
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>{bookingError}</span>
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-ink-muted">
            {selectedSlot ? "Selected slot fee" : "Consultation fee from"}
          </span>
          <span className="font-semibold text-ink tabular-nums">
            {formatMoneyExact(selectedSlot ? selectedSlot.fee : doctor.baseFee)}
          </span>
        </div>
        <button
          type="submit"
          disabled={bookingSubmitting || slotsLoading || !selectedSlot}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#04201f]"
        >
          {bookingSubmitting ? (
            <>
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              Reserving your slot…
            </>
          ) : (
            <>
              <CalendarDays className="size-4" aria-hidden="true" />
              {selectedSlot
                ? `Book Appointment · ${formatTimeRange(selectedSlot.startTime, selectedSlot.endTime)}`
                : "Select a Slot to Book"}
            </>
          )}
        </button>
        <p className="text-center text-[10px] leading-4 text-ink-muted">
          Platform fee is added at checkout. Unpaid bookings are released after
          30 minutes.
        </p>
      </div>
    </form>
  )
}

function doctorNameFrom(doctor: BackendDoctor): string {
  const user =
    typeof doctor.userId === "object" && doctor.userId ? doctor.userId : null
  return user?.name?.trim() || "this specialist"
}
