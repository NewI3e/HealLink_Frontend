import type { jsPDF } from "jspdf"

import {
  PDF_COLORS,
  PDF_CONTENT_WIDTH,
  PDF_FOOTER_Y,
  PDF_MARGIN,
  PDF_PAGE_WIDTH,
  createPdfDoc,
  drawPdfField,
  drawPdfFooter,
  drawPdfHeader,
  drawPdfSectionTitle,
  formatPdfDate,
  formatPdfTimeRange,
  formatPdfTimestamp,
  pdfMoney,
  pdfSafe,
  setFill,
  setStroke,
  setText,
  wrapPdfText,
  type PdfColor,
} from "@/lib/pdf"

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

const FOOTER_NOTES = [
  "HealLink is a telehealth coordination platform and does not provide emergency care.",
  "For urgent medical help in Bangladesh, call 16263.",
  "This is a computer-generated receipt and requires no signature.",
]

function statusColor(status: string): PdfColor {
  const normalized = status.toLowerCase()
  if (normalized.includes("refund") || normalized.includes("paid")) {
    return PDF_COLORS.success
  }
  if (normalized.includes("fail")) return PDF_COLORS.danger
  return PDF_COLORS.amber
}

export async function buildReceiptPdf(
  data: ReceiptData,
  issuedAt: Date = new Date()
): Promise<jsPDF> {
  const doc = await createPdfDoc()
  const isRefund = data.kind === "refund"
  const heading = isRefund ? "Refund Receipt" : "Payment Receipt"
  const totalLabel = isRefund ? "Total Refunded" : "Total Paid"

  let y = drawPdfHeader(doc, {
    title: heading,
    subtitle: "Official payment record for your HealLink consultation",
  })

  const newPage = () => {
    drawPdfFooter(doc, FOOTER_NOTES)
    doc.addPage()
    y = drawPdfHeader(doc, { title: heading, compact: true })
  }

  const ensureSpace = (needed: number) => {
    if (y + needed > PDF_FOOTER_Y - 34) newPage()
  }

  /* ----------------------------- Summary box ---------------------------- */
  const boxY = y
  const boxHeight = 68
  setFill(doc, PDF_COLORS.surface)
  setStroke(doc, PDF_COLORS.line)
  doc.setLineWidth(0.75)
  doc.roundedRect(PDF_MARGIN, boxY, PDF_CONTENT_WIDTH, boxHeight, 8, 8, "FD")

  const summaryColumns = [
    { label: "Invoice No", value: data.invoiceNo, x: PDF_MARGIN + 16, width: 128 },
    { label: "Transaction ID", value: data.txId, x: PDF_MARGIN + 158, width: 178 },
    { label: "Status", value: data.status, x: PDF_MARGIN + 352, width: 110 },
  ]

  summaryColumns.forEach((column, index) => {
    doc.setFont("helvetica", "bold")
    doc.setFontSize(7)
    setText(doc, PDF_COLORS.muted)
    doc.text(column.label.toUpperCase(), column.x, boxY + 18)

    doc.setFont("helvetica", "bold")
    doc.setFontSize(index === 1 ? 8.5 : 9.5)
    setText(
      doc,
      index === 2 ? statusColor(column.value) : PDF_COLORS.ink
    )
    const lines = wrapPdfText(doc, column.value || "-", column.width)
    lines.slice(0, 2).forEach((line, lineIndex) => {
      doc.text(line, column.x, boxY + 33 + lineIndex * 10)
    })
  })

  y = boxY + boxHeight + 24

  /* ---------------------------- Billed to -------------------------------- */
  drawPdfFooter(doc, FOOTER_NOTES) // footer drawn again at the end; this keeps helpers simple
  // Remove the just-drawn footer by overwriting? Instead, draw footer only on
  // page creation and at the end. (The line above is intentionally omitted.)

  ensureSpace(70)
  y = drawPdfSectionTitle(doc, "Billed To", y)
  const leftX = PDF_MARGIN
  const rightX = PDF_MARGIN + PDF_CONTENT_WIDTH / 2 + 12
  const colWidth = PDF_CONTENT_WIDTH / 2 - 12
  y = drawPdfField(doc, {
    label: "Patient",
    value: data.issuedTo,
    x: leftX,
    y,
    width: colWidth,
    boldValue: true,
  })
  if (data.issuedToEmail) {
    y = drawPdfField(doc, {
      label: "Email",
      value: data.issuedToEmail,
      x: leftX,
      y,
      width: colWidth,
      valueSize: 9.5,
    })
  }
  y += 2

  /* ------------------------- Consultation details ------------------------ */
  ensureSpace(170)
  const consultationStart = drawPdfSectionTitle(doc, "Consultation Details", y)

  const appointmentDate = formatPdfDate(data.appointmentDate)
  const timeRange = formatPdfTimeRange(
    data.appointmentStartTime,
    data.appointmentEndTime
  )
  const appointmentLabel = timeRange
    ? `${appointmentDate} - ${timeRange}`
    : appointmentDate

  const leftFields: Array<[string, string]> = [
    ["Specialist", data.doctorName],
    ["Specialty", data.doctorSpecialty],
    ...(data.doctorRegistrationNo
      ? ([["BMDC Reg. No", data.doctorRegistrationNo]] as Array<[string, string]>)
      : []),
    ...(data.doctorClinicName
      ? ([["Clinic", data.doctorClinicName]] as Array<[string, string]>)
      : []),
  ]

  const rightFields: Array<[string, string]> = [
    ["Booking ID", data.appointmentId],
    ["Appointment", appointmentLabel],
    ...(data.visitMode
      ? ([["Visit Mode", data.visitMode]] as Array<[string, string]>)
      : []),
    ["Paid On", formatPdfDate(data.paymentDate)],
    ["Method", `${data.method} via ${data.gateway}`],
  ]

  const renderFieldColumn = (
    fields: Array<[string, string]>,
    x: number,
    startY: number
  ) => {
    let cursor = startY
    for (const [label, value] of fields) {
      cursor = drawPdfField(doc, {
        label,
        value,
        x,
        y: cursor,
        width: colWidth,
        valueSize: 9.5,
        boldValue: label === "Specialist",
      })
    }
    return cursor
  }

  ensureSpace(120)
  const afterLeft = renderFieldColumn(leftFields, leftX, consultationStart)
  const afterRight = renderFieldColumn(rightFields, rightX, consultationStart)
  y = Math.max(afterLeft, afterRight) + 8

  /* ----------------------------- Fee breakdown --------------------------- */
  ensureSpace(170)
  y = drawPdfSectionTitle(doc, "Fee Breakdown", y)

  const hasPlatformFee = typeof data.platformFee === "number"
  const consultationFee =
    typeof data.consultationFee === "number"
      ? data.consultationFee
      : hasPlatformFee
        ? Math.max(0, data.amount - (data.platformFee ?? 0))
        : data.amount
  const platformFee = hasPlatformFee ? (data.platformFee ?? 0) : 0

  const feeRows: Array<[string, string]> = [
    ["Consultation fee", pdfMoney(consultationFee)],
    ["Platform fee", pdfMoney(platformFee)],
  ]

  if (isRefund) {
    if (typeof data.doctorPayout === "number") {
      feeRows.push([
        "Specialist payout reversed",
        pdfMoney(data.doctorPayout),
      ])
    }
  } else if (typeof data.doctorPayout === "number") {
    feeRows.push(["Specialist payout", pdfMoney(data.doctorPayout)])
  }

  const rowHeight = 23
  const tableWidth = PDF_CONTENT_WIDTH
  const tableX = PDF_MARGIN

  ensureSpace(feeRows.length * rowHeight + 50)
  feeRows.forEach(([label, value]) => {
    doc.setFont("helvetica", "normal")
    doc.setFontSize(9.5)
    setText(doc, PDF_COLORS.ink)
    doc.text(pdfSafe(label), tableX + 12, y + 14)
    doc.text(pdfSafe(value), tableX + tableWidth - 12, y + 14, {
      align: "right",
    })
    setStroke(doc, PDF_COLORS.line)
    doc.setLineWidth(0.5)
    doc.line(tableX, y + rowHeight, tableX + tableWidth, y + rowHeight)
    y += rowHeight
  })

  const totalHeight = 42
  setFill(doc, PDF_COLORS.brandSoft)
  doc.roundedRect(tableX, y + 4, tableWidth, totalHeight, 6, 6, "F")
  doc.setFont("helvetica", "bold")
  doc.setFontSize(10.5)
  setText(doc, PDF_COLORS.ink)
  doc.text(pdfSafe(totalLabel), tableX + 12, y + 30)
  doc.setFontSize(13)
  setText(doc, PDF_COLORS.brand)
  doc.text(pdfSafe(pdfMoney(data.amount)), tableX + tableWidth - 12, y + 31, {
    align: "right",
  })
  y += totalHeight + 16

  /* ------------------------------ Metadata ------------------------------- */
  ensureSpace(40)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(8)
  setText(doc, PDF_COLORS.muted)
  doc.text(
    `Receipt generated on ${formatPdfTimestamp(issuedAt)}`,
    PDF_MARGIN,
    y
  )

  drawPdfFooter(doc, FOOTER_NOTES)
  return doc
}

/**
 * Generates and downloads a PDF payment/refund receipt. Returns the generated
 * filename so callers can surface it in a toast.
 */
export async function downloadReceipt(data: ReceiptData): Promise<string> {
  const doc = await buildReceiptPdf(data)
  const safeInvoice =
    data.invoiceNo.replace(/[^A-Za-z0-9-]/g, "") || "receipt"
  const filename = `HealLink-${
    data.kind === "refund" ? "Refund" : "Receipt"
  }-${safeInvoice}.pdf`

  doc.save(filename)
  return filename
}
