import { formatDate, formatTimeRange } from "@/lib/dashboard-data"

export type ReceiptData = {
  kind?: "payment" | "refund"
  invoiceNo: string
  txId: string
  issuedTo: string
  issuedToEmail?: string
  doctorName: string
  doctorSpecialty: string
  /** Specialist BMDC registration number shown on the invoice. */
  doctorRegistrationNo?: string
  doctorClinicName?: string
  appointmentId: string
  /** ISO date of the appointment. */
  appointmentDate: string
  /** Optional consultation window (24-hour "HH:mm" values). */
  appointmentStartTime?: string
  appointmentEndTime?: string
  /** ISO date the payment was recorded. */
  paymentDate: string
  /** Total amount paid/refunded, including the platform fee. */
  amount: number
  method: string
  gateway: string
  status: string
  /** Fee breakdown. When omitted, the total is shown as consultation fee. */
  consultationFee?: number
  platformFee?: number
  /** Admin receipts also show the specialist payout. */
  doctorPayout?: number
  visitMode?: string
}

const WIDTH = 62

function money(amount: number) {
  return `$${amount.toFixed(2)}`
}

function row(label: string, value: string) {
  const right = value
  const left = `  ${label}`
  const dots = Math.max(2, WIDTH - left.length - right.length)
  return `${left}${" ".repeat(dots)}${right}`
}

function divider(char = "-") {
  return char.repeat(WIDTH)
}

function center(text: string) {
  const left = Math.max(0, Math.floor((WIDTH - text.length) / 2))
  return `${" ".repeat(left)}${text}`
}

function formatTimestamp(date: Date) {
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ]
  const hours = date.getHours()
  const minutes = String(date.getMinutes()).padStart(2, "0")
  const suffix = hours >= 12 ? "PM" : "AM"
  const hour12 = hours % 12 === 0 ? 12 : hours % 12

  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}, ${hour12}:${minutes} ${suffix}`
}

function formatAppointmentDate(data: ReceiptData) {
  if (!data.appointmentDate) return "—"
  const dateLabel = formatDate(data.appointmentDate)
  if (data.appointmentStartTime && data.appointmentEndTime) {
    return `${dateLabel} · ${formatTimeRange(
      data.appointmentStartTime,
      data.appointmentEndTime
    )}`
  }
  return dateLabel
}

export function buildReceipt(data: ReceiptData, issuedAt: Date = new Date()) {
  const isRefund = data.kind === "refund"
  const heading = isRefund ? "REFUND RECEIPT" : "PAYMENT RECEIPT"
  const totalLabel = isRefund ? "TOTAL REFUNDED" : "TOTAL PAID"

  const hasPlatformFee = typeof data.platformFee === "number"
  const consultationFee =
    typeof data.consultationFee === "number"
      ? data.consultationFee
      : hasPlatformFee
        ? Math.max(0, data.amount - (data.platformFee ?? 0))
        : data.amount
  const platformFee = hasPlatformFee ? data.platformFee ?? 0 : 0

  const lines: string[] = [
    divider("="),
    center("H E A L L I N K"),
    center("Verified specialist care, booked in seconds"),
    divider("="),
    "",
    center(heading),
    "",
    row("Invoice No", data.invoiceNo),
    row("Transaction ID", data.txId),
    row("Issued on", formatTimestamp(issuedAt)),
    row("Status", data.status.toUpperCase()),
    "",
    divider(),
    "BILLED TO",
    `  ${data.issuedTo}`,
    ...(data.issuedToEmail ? [`  ${data.issuedToEmail}`] : []),
    "",
    divider(),
    "CONSULTATION",
    row("Specialist", data.doctorName),
    row("Specialty", data.doctorSpecialty),
    ...(data.doctorRegistrationNo
      ? [row("BMDC Reg. No", data.doctorRegistrationNo)]
      : []),
    ...(data.doctorClinicName ? [row("Clinic", data.doctorClinicName)] : []),
    row("Booking ID", data.appointmentId),
    row("Appointment", formatAppointmentDate(data)),
    ...(data.visitMode ? [row("Visit mode", data.visitMode)] : []),
    row("Paid on", formatDate(data.paymentDate)),
    row("Method", `${data.method} via ${data.gateway}`),
    "",
    divider(),
    "FEE BREAKDOWN",
    row("Consultation fee", money(consultationFee)),
    row("Platform fee", money(platformFee)),
  ]

  if (isRefund) {
    if (typeof data.doctorPayout === "number") {
      lines.push(row("Specialist payout reversed", money(data.doctorPayout)))
    }
  } else if (typeof data.doctorPayout === "number") {
    lines.push(row("Specialist payout", money(data.doctorPayout)))
  }

  lines.push(
    row(totalLabel, money(data.amount)),
    "",
    divider("="),
    "  HealLink is a telehealth coordination platform and does not provide",
    "  emergency care. For urgent medical help in Bangladesh, call 16263.",
    "",
    "  This is a computer-generated receipt and requires no signature.",
    divider("="),
    ""
  )

  return lines.join("\n")
}

/**
 * Triggers a browser download of a plain-text receipt and returns the
 * generated filename so callers can surface it in a toast.
 */
export function downloadReceipt(data: ReceiptData): string {
  const content = buildReceipt(data)
  const safeInvoice = data.invoiceNo.replace(/[^A-Za-z0-9-]/g, "")
  const filename = `HealLink-${data.kind === "refund" ? "Refund" : "Receipt"}-${safeInvoice}.txt`
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")

  link.href = url
  link.download = filename
  link.rel = "noopener"
  link.style.display = "none"
  document.body.appendChild(link)
  link.click()
  link.remove()

  window.setTimeout(() => URL.revokeObjectURL(url), 1500)

  return filename
}
