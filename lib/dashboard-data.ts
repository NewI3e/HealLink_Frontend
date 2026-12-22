/**
 * Shared dashboard types and formatting helpers for HealLink.
 *
 * Appointment, payment, queue and verification data is loaded from the
 * backend APIs; this module only contains view-model types and pure helpers.
 */

/* -------------------------------------------------------------------------- */
/*  Shared formatting helpers                                                 */
/* -------------------------------------------------------------------------- */

export function formatDate(
  iso: string,
  options: { weekday?: boolean; year?: boolean } = {}
): string {
  const [year, month, day] = iso.split("-").map(Number)

  if (!year || !month || !day) return iso

  const date = new Date(Date.UTC(year, month - 1, day))
  const weekday = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    timeZone: "UTC",
  }).format(date)
  const monthName = new Intl.DateTimeFormat("en-GB", {
    month: "short",
    timeZone: "UTC",
  }).format(date)

  const datePart = `${day} ${monthName}`
  const withWeekday = options.weekday ? `${weekday}, ${datePart}` : datePart

  return options.year === false ? withWeekday : `${withWeekday} ${year}`
}

export function formatWeekdayLong(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number)

  if (!year || !month || !day) return iso

  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)))
}

/** Converts a 24-hour "HH:mm" string into a friendly "h:mm AM/PM" label. */
export function formatTime(value: string): string {
  const [hours, minutes] = value.split(":").map(Number)

  if (Number.isNaN(hours) || Number.isNaN(minutes)) return value

  const suffix = hours >= 12 ? "PM" : "AM"
  const hour12 = hours % 12 === 0 ? 12 : hours % 12

  return `${hour12}:${String(minutes).padStart(2, "0")} ${suffix}`
}

export function formatTimeRange(start: string, end: string): string {
  return `${formatTime(start)} – ${formatTime(end)}`
}

export function formatMoney(amount: number): string {
  const fractionDigits = Number.isInteger(amount) ? 0 : 2

  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: 2,
  })}`
}

/** Always two decimals — used in the updated Figma tables and receipts. */
export function formatMoneyExact(amount: number): string {
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

/** "Dec 16, 2026" style date used by the updated Figma tables. */
export function formatLongDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number)

  if (!year || !month || !day) return iso

  const date = new Date(Date.UTC(year, month - 1, day))
  const monthName = new Intl.DateTimeFormat("en-GB", {
    month: "short",
    timeZone: "UTC",
  }).format(date)

  return `${monthName} ${day}, ${year}`
}

/** "Today" / "Tomorrow" / "Thu, 24 Dec" relative-ish label for hints. */
export function getDayHint(iso: string, todayIso: string): string {
  if (iso === todayIso) return "Today"

  const [y, m, d] = iso.split("-").map(Number)
  const [ty, tm, td] = todayIso.split("-").map(Number)
  if (!y || !m || !d) return iso

  const diff = Math.round(
    (Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86_400_000
  )

  if (diff === 1) return "Tomorrow"

  return formatDate(iso, { weekday: true, year: false })
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

/** Local calendar date in YYYY-MM-DD. */
export function getLocalTodayIso(): string {
  const now = new Date()
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-")
}

/* -------------------------------------------------------------------------- */
/*  Patient: appointments, payments                                           */
/* -------------------------------------------------------------------------- */

export type ConsultationMode = "In-Person" | "Online"

export type PatientAppointmentStatus =
  | "Pending"
  | "Confirmed"
  | "In-Progress"
  | "Completed"
  | "Cancelled"

export type PatientPaymentStatus = "Paid" | "Unpaid" | "Failed" | "Refunded"

export type PatientAppointmentPrescription = {
  diagnosis: string
  medicines: Array<{
    name: string
    dosage: string
    duration: string
    instructions: string
  }>
  notes: string
  fileUrl: string
  issuedAt: string | null
}

export type PatientAppointmentReview = {
  rating: number
  comment: string
  createdAt?: string
}

export type PatientAppointment = {
  /** MongoDB appointment id. */
  id: string
  /** Public booking reference shown to patients (APT-XXXXXX). */
  appointmentCode: string
  doctorId: string
  doctorName: string
  doctorSpecialty: string
  doctorRegistrationNo: string
  departmentName: string
  clinicName: string
  clinicAddress: string
  /** ISO calendar date, e.g. "2026-12-24". */
  date: string
  startTime: string
  endTime: string
  /** Formatted start time, e.g. "2:14 PM". */
  time: string
  mode: ConsultationMode
  location: string
  status: PatientAppointmentStatus
  paymentStatus: PatientPaymentStatus
  /** Consultation fee (specialist share). */
  fee: number
  platformFee: number
  totalPayable: number
  reason: string
  symptoms: string
  notes?: string
  attended: boolean
  prescription: PatientAppointmentPrescription | null
  review: PatientAppointmentReview | null
  createdAt?: string
}

export type PaymentStatus = "Paid" | "Unpaid" | "Refunded" | "Failed"
export type PaymentMethod = "bKash" | "Card" | "Nagad"
export type PaymentGateway = "SSLCommerz" | "Stripe"

export type PatientPayment = {
  id: string
  txId: string
  invoiceNo: string
  appointmentId: string
  appointmentCode: string
  doctorId: string
  doctorName: string
  doctorSpecialty: string
  doctorRegistrationNo: string
  doctorClinicName: string
  /** ISO date the payment was recorded. */
  date: string
  /** Full timestamp of the payment attempt/settlement. */
  paidAt?: string | null
  amount: number
  platformFee: number
  doctorEarning: number
  method: PaymentMethod
  gateway: PaymentGateway
  status: PaymentStatus
}

/* -------------------------------------------------------------------------- */
/*  Operator (doctor): schedule, queue, practice                              */
/* -------------------------------------------------------------------------- */

/** Fallback practice settings used only when a doctor profile is incomplete. */
export const OPERATOR_PRACTICE = {
  clinic: "Consultation Clinic",
  department: "General Medicine",
  baseFee: 65,
  weeklyGoal: 3000,
}

export type ScheduleSlot = {
  id: string
  date: string
  /** 24-hour "HH:mm" values so slots can be compared lexicographically. */
  start: string
  end: string
  mode: ConsultationMode
  fee: number
  status: "Open" | "Full"
}

export type SlotInput = Pick<
  ScheduleSlot,
  "date" | "start" | "end" | "mode" | "fee"
>

/**
 * Returns a human-readable error when a slot would be invalid or collide
 * with another consultation window the specialist already has on that day.
 */
export function getSlotValidationError(
  slots: ScheduleSlot[],
  input: SlotInput,
  ignoreId?: string
): string | null {
  if (!input.date) return "Choose a date for this consultation window."
  if (!input.start || !input.end) return "Enter both a start and an end time."
  if (input.start >= input.end) {
    return "The end time must be later than the start time."
  }
  if (!Number.isFinite(input.fee) || input.fee <= 0) {
    return "Enter a consultation fee greater than $0."
  }
  if (input.fee > 2000) {
    return "Consultation fee cannot exceed $2,000."
  }

  const conflict = slots.find(
    (slot) =>
      slot.id !== ignoreId &&
      slot.date === input.date &&
      input.start < slot.end &&
      input.end > slot.start
  )

  if (conflict) {
    return `That window overlaps your ${formatTimeRange(
      conflict.start,
      conflict.end
    )} slot on ${formatDate(conflict.date, {
      weekday: true,
      year: false,
    })}. Pick a different date or time.`
  }

  return null
}

/** Converts a 12-hour label such as "04:15 PM" into minutes since midnight. */
export function timeLabelToMinutes(label: string): number {
  const match = label.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)

  if (!match) return 0

  let hours = Number(match[1]) % 12
  if (match[3].toUpperCase() === "PM") hours += 12

  return hours * 60 + Number(match[2])
}

export function sortScheduleSlots(
  slots: ScheduleSlot[],
  direction: "asc" | "desc" = "asc"
) {
  const sorted = [...slots].sort((a, b) => {
    const left = `${a.date} ${a.start}`
    const right = `${b.date} ${b.start}`
    return direction === "asc"
      ? left.localeCompare(right)
      : right.localeCompare(left)
  })

  return sorted
}

export type QueueStatus =
  | "Pending"
  | "Confirmed"
  | "In-Progress"
  | "Completed"
  | "Cancelled"

export type Prescription = {
  diagnosis: string
  medicines: Array<{ name: string; dose: string; duration: string }>
  advice: string
  followUp: string
  notes?: string
}

export type QueuePatient = {
  /** MongoDB appointment id. */
  id: string
  appointmentCode: string
  name: string
  age: number | null
  gender: string
  avatar?: string
  date: string
  time: string
  startTime: string
  endTime: string
  mode: ConsultationMode
  status: QueueStatus
  /** Raw backend appointment status (PENDING, CONFIRMED, ...). */
  backendStatus:
    | "PENDING"
    | "CONFIRMED"
    | "IN_PROGRESS"
    | "COMPLETED"
    | "CANCELLED"
  paymentStatus: PatientPaymentStatus
  attended: boolean
  phone: string
  email: string
  address?: string
  reason: string
  symptoms: string
  history: string[]
  notes?: string
  prescription?: Prescription
  consultationFee: number
  platformFee: number
  totalPayable: number
  review?: { rating: number; comment: string } | null
  createdAt?: string
}

/* -------------------------------------------------------------------------- */
/*  Verification requests                                                     */
/* -------------------------------------------------------------------------- */

export type VerificationStatus = "Pending" | "Approved" | "Rejected" | "Suspended"
