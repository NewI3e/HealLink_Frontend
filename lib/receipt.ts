import { formatDate } from "@/lib/dashboard-data"

export type ReceiptData = {
  kind?: "payment" | "refund"
  invoiceNo: string
  txId: string
  issuedTo: string
  issuedToEmail?: string
  doctorName: string
  doctorSpecialty: string
  appointmentId: string
  /** ISO date of the appointment. */
  appointmentDate: string
  /** ISO date the payment was recorded. */
  paymentDate: string
  amount: number
  method: string
  gateway: string
  status: string
  /** Admin receipts also show the platform split. */
  platformFee?: number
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

export function buildReceipt(data: ReceiptData, issuedAt: Date = new Date()) {
  const isRefund = data.kind === "refund"
  const heading = isRefund ? "REFUND RECEIPT" : "PAYMENT RECEIPT"
  const totalLabel = isRefund ? "TOTAL REFUNDED" : "TOTAL PAID"

  const lines: string[] = [
    divider("="),
    center("H E A L L I N K"),
    center("Verified specialist care, booked in seconds"),
    divider("="),
    "",
    heading,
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
    row("Booking ID", data.appointmentId),
    row("Visit date", formatDate(data.appointmentDate)),
    ...(data.visitMode ? [row("Visit mode", data.visitMode)] : []),
    row("Paid on", formatDate(data.paymentDate)),
    row("Method", `${data.method} via ${data.gateway}`),
    "",
    divider(),
    "AMOUNT BREAKDOWN",
    row("Consultation fee", money(data.amount)),
  ]

  if (typeof data.platformFee === "number" && typeof data.doctorPayout === "number") {
    lines.push(
      row("Platform fee (included)", money(data.platformFee)),
      row("Specialist payout", money(data.doctorPayout))
    )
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
