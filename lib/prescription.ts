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
  formatPdfIssuedAt,
  formatPdfTimeRange,
  pdfSafe,
  setFill,
  setStroke,
  setText,
  wrapPdfText,
} from "@/lib/pdf"

export type PrescriptionPdfMedicine = {
  name: string
  dosage: string
  duration?: string
  instructions?: string
}

export type PrescriptionPdfData = {
  appointmentCode: string
  issuedAt?: string | null
  patientName: string
  patientEmail?: string
  patientPhone?: string
  doctorName: string
  doctorSpecialty: string
  doctorRegistrationNo?: string
  doctorClinicName?: string
  doctorClinicAddress?: string
  appointmentDate: string
  appointmentStartTime?: string
  appointmentEndTime?: string
  visitMode?: string
  diagnosis: string
  medicines: PrescriptionPdfMedicine[]
  notes: string
  fileUrl?: string
}

const FOOTER_NOTES = [
  "This digital prescription was issued through HealthLink by a verified specialist.",
  "Follow the dosage instructions exactly. Contact your clinician or pharmacist if anything is unclear.",
  "For urgent medical help in Bangladesh, call 16263. This document is not a substitute for emergency care.",
]

function parsePrescriptionNotes(rawNotes: string) {
  const sections = {
    advice: "",
    followUp: "",
    consultationNotes: "",
    plain: "",
  }

  let current: keyof typeof sections = "plain"

  for (const rawLine of pdfSafe(rawNotes).split("\n")) {
    const match = rawLine.match(
      /^\s*(Advice|Follow-up|Consultation notes):\s*(.*)$/i
    )

    if (match) {
      const key = match[1].toLowerCase()
      current =
        key === "advice"
          ? "advice"
          : key === "follow-up"
            ? "followUp"
            : "consultationNotes"
      sections[current] = match[2]
    } else {
      sections[current] = sections[current]
        ? `${sections[current]}\n${rawLine}`
        : rawLine
    }
  }

  return {
    advice: sections.advice.trim(),
    followUp: sections.followUp.trim(),
    consultationNotes: sections.consultationNotes.trim(),
    plain: sections.plain.trim(),
  }
}

export async function buildPrescriptionPdf(
  data: PrescriptionPdfData,
  generatedAt: Date = new Date()
): Promise<jsPDF> {
  const doc = await createPdfDoc()

  let y = drawPdfHeader(doc, {
    title: "Digital Prescription",
    subtitle: "Verified specialist care, prescribed through HealthLink",
  })

  const newPage = () => {
    drawPdfFooter(doc, FOOTER_NOTES)
    doc.addPage()
    y = drawPdfHeader(doc, { title: "Digital Prescription", compact: true })
  }

  const ensureSpace = (needed: number) => {
    if (y + needed > PDF_FOOTER_Y - 34) newPage()
  }

  /* --------------------------- Doctor identity --------------------------- */
  ensureSpace(104)
  const cardY = y
  const cardHeight = 84
  setFill(doc, PDF_COLORS.surface)
  setStroke(doc, PDF_COLORS.line)
  doc.setLineWidth(0.75)
  doc.roundedRect(PDF_MARGIN, cardY, PDF_CONTENT_WIDTH, cardHeight, 8, 8, "FD")

  const doctorX = PDF_MARGIN + 16
  const doctorWidth = PDF_CONTENT_WIDTH * 0.6
  doc.setFont("helvetica", "bold")
  doc.setFontSize(13)
  setText(doc, PDF_COLORS.ink)
  doc.text(pdfSafe(data.doctorName || "Medical Specialist"), doctorX, cardY + 22)

  doc.setFont("helvetica", "bold")
  doc.setFontSize(9)
  setText(doc, PDF_COLORS.brand)
  doc.text(pdfSafe(data.doctorSpecialty || "Consultation"), doctorX, cardY + 37)

  doc.setFont("helvetica", "normal")
  doc.setFontSize(8)
  setText(doc, PDF_COLORS.muted)
  const clinicLine = [data.doctorClinicName, data.doctorClinicAddress]
    .filter(Boolean)
    .join(" - ")
  let doctorMetaY = cardY + 51
  if (data.doctorRegistrationNo) {
    doc.text(
      `BMDC Reg. No: ${pdfSafe(data.doctorRegistrationNo)}`,
      doctorX,
      doctorMetaY
    )
    doctorMetaY += 11
  }
  if (clinicLine) {
    const clinicLines = wrapPdfText(doc, clinicLine, doctorWidth - 16).slice(0, 2)
    clinicLines.forEach((line) => {
      doc.text(line, doctorX, doctorMetaY)
      doctorMetaY += 11
    })
  }

  const metaX = PDF_MARGIN + PDF_CONTENT_WIDTH * 0.66
  const metaWidth = PDF_MARGIN + PDF_CONTENT_WIDTH - 16 - metaX
  doc.setFont("helvetica", "bold")
  doc.setFontSize(7)
  setText(doc, PDF_COLORS.muted)
  doc.text("ISSUED ON", metaX, cardY + 20)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(9)
  setText(doc, PDF_COLORS.ink)
  doc.text(
    pdfSafe(formatPdfIssuedAt(data.issuedAt, generatedAt)),
    metaX,
    cardY + 33
  )

  doc.setFont("helvetica", "bold")
  doc.setFontSize(7)
  setText(doc, PDF_COLORS.muted)
  doc.text("BOOKING ID", metaX, cardY + 52)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(9)
  setText(doc, PDF_COLORS.brand)
  doc.text(pdfSafe(data.appointmentCode || "-"), metaX, cardY + 65, {
    maxWidth: metaWidth,
  })

  y = cardY + cardHeight + 22

  /* ----------------------------- Patient info ---------------------------- */
  ensureSpace(120)
  y = drawPdfSectionTitle(doc, "Patient Details", y)

  const leftX = PDF_MARGIN
  const rightX = PDF_MARGIN + PDF_CONTENT_WIDTH / 2 + 12
  const columnWidth = PDF_CONTENT_WIDTH / 2 - 12

  const appointmentDate = formatPdfDate(data.appointmentDate)
  const timeRange = formatPdfTimeRange(
    data.appointmentStartTime,
    data.appointmentEndTime
  )
  const appointmentLabel = timeRange
    ? `${appointmentDate} - ${timeRange}`
    : appointmentDate

  const leftFields: Array<[string, string]> = [
    ["Patient", data.patientName || "HealthLink patient"],
    ...(data.patientEmail
      ? ([["Email", data.patientEmail]] as Array<[string, string]>)
      : []),
    ...(data.patientPhone
      ? ([["Phone", data.patientPhone]] as Array<[string, string]>)
      : []),
  ]

  const rightFields: Array<[string, string]> = [
    ["Appointment", appointmentLabel],
    ...(data.visitMode
      ? ([["Visit Mode", data.visitMode]] as Array<[string, string]>)
      : []),
    ["Prescription Date", formatPdfDate(data.issuedAt?.slice(0, 10))],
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
        width: columnWidth,
        valueSize: 9.5,
        boldValue: label === "Patient",
      })
    }
    return cursor
  }

  ensureSpace(90)
  const afterLeft = renderFieldColumn(leftFields, leftX, y)
  const afterRight = renderFieldColumn(rightFields, rightX, y)
  y = Math.max(afterLeft, afterRight) + 4

  /* ------------------------------- Diagnosis ----------------------------- */
  const drawTextSection = (title: string, content: string) => {
    const lines = wrapPdfText(doc, content || "-", PDF_CONTENT_WIDTH - 24)
    if (lines.length === 0) return
    const boxHeight = Math.max(34, lines.length * 12 + 18)

    ensureSpace(28 + boxHeight)
    y = drawPdfSectionTitle(doc, title, y)

    setFill(doc, PDF_COLORS.surface)
    doc.roundedRect(PDF_MARGIN, y - 4, PDF_CONTENT_WIDTH, boxHeight, 6, 6, "F")

    doc.setFont("helvetica", "normal")
    doc.setFontSize(9.5)
    setText(doc, PDF_COLORS.ink)
    lines.forEach((line, index) => {
      doc.text(line, PDF_MARGIN + 12, y + 12 + index * 12)
    })
    y += boxHeight + 14
  }

  drawTextSection("Clinical Assessment / Diagnosis", data.diagnosis)

  /* ------------------------------ Medications ---------------------------- */
  const medicines = data.medicines.filter(
    (medicine) =>
      medicine.name?.trim() ||
      medicine.dosage?.trim() ||
      medicine.duration?.trim() ||
      medicine.instructions?.trim()
  )

  const drawMedicationsHeader = () => {
    const headerHeight = 24
    setFill(doc, PDF_COLORS.brand)
    doc.rect(PDF_MARGIN, y, PDF_CONTENT_WIDTH, headerHeight, "F")

    doc.setFont("helvetica", "bold")
    doc.setFontSize(7.5)
    setText(doc, PDF_COLORS.white)
    const colMedicine = PDF_MARGIN + 8
    const colDose = PDF_MARGIN + PDF_CONTENT_WIDTH * 0.52
    const colDuration = PDF_MARGIN + PDF_CONTENT_WIDTH * 0.82
    doc.text("MEDICINE", colMedicine, y + 15.5)
    doc.text("DOSE", colDose, y + 15.5)
    doc.text("DURATION", colDuration, y + 15.5)
    y += headerHeight
  }

  ensureSpace(70)
  y = drawPdfSectionTitle(doc, "Medications & Dosage", y)

  if (medicines.length === 0) {
    drawTextSection("Medications", "No medicines were listed on this prescription.")
  } else {
    const originalSectionStart = y
    const medX = PDF_MARGIN + 8
    const medWidth = PDF_CONTENT_WIDTH * 0.52 - 16
    const doseX = PDF_MARGIN + PDF_CONTENT_WIDTH * 0.52
    const doseWidth = PDF_CONTENT_WIDTH * 0.3 - 14
    const durationX = PDF_MARGIN + PDF_CONTENT_WIDTH * 0.82
    const durationWidth = PDF_CONTENT_WIDTH * 0.18 - 8

    ensureSpace(24 + 40)
    if (y === originalSectionStart) {
      // Keep the section title and table header together.
    }
    drawMedicationsHeader()

    medicines.forEach((medicine, index) => {
      doc.setFont("helvetica", "bold")
      doc.setFontSize(9)
      const nameLines = wrapPdfText(
        doc,
        medicine.name || "Medicine",
        medWidth
      )
      doc.setFont("helvetica", "normal")
      doc.setFontSize(8)
      const instructionLines = medicine.instructions
        ? wrapPdfText(doc, medicine.instructions, medWidth)
        : []
      const doseLines = wrapPdfText(doc, medicine.dosage || "-", doseWidth)
      const durationLines = wrapPdfText(
        doc,
        medicine.duration || "As advised",
        durationWidth
      )

      const medicineHeight =
        nameLines.length * 11 + instructionLines.length * 10
      const rowHeight = Math.max(
        34,
        Math.max(
          medicineHeight,
          doseLines.length * 10,
          durationLines.length * 10
        ) + 16
      )

      if (y + rowHeight > PDF_FOOTER_Y - 34) {
        newPage()
        drawMedicationsHeader()
      }

      if (index % 2 === 1) {
        setFill(doc, PDF_COLORS.surface)
        doc.rect(PDF_MARGIN, y, PDF_CONTENT_WIDTH, rowHeight, "F")
      }

      let rowCursor = y + 14
      doc.setFont("helvetica", "bold")
      doc.setFontSize(9)
      setText(doc, PDF_COLORS.ink)
      nameLines.forEach((line) => {
        doc.text(line, medX, rowCursor)
        rowCursor += 11
      })
      if (instructionLines.length > 0) {
        doc.setFont("helvetica", "normal")
        doc.setFontSize(8)
        setText(doc, PDF_COLORS.muted)
        instructionLines.forEach((line) => {
          doc.text(line, medX, rowCursor - 1)
          rowCursor += 10
        })
      }

      doc.setFont("helvetica", "normal")
      doc.setFontSize(8.5)
      setText(doc, PDF_COLORS.ink)
      doseLines.forEach((line, lineIndex) => {
        doc.text(line, doseX, y + 14 + lineIndex * 10)
      })
      durationLines.forEach((line, lineIndex) => {
        doc.text(line, durationX, y + 14 + lineIndex * 10)
      })

      setStroke(doc, PDF_COLORS.line)
      doc.setLineWidth(0.5)
      doc.line(PDF_MARGIN, y + rowHeight, PDF_PAGE_WIDTH - PDF_MARGIN, y + rowHeight)
      y += rowHeight
    })

    y += 16
  }

  /* --------------------------- Advice & follow-up ------------------------ */
  const parsedNotes = parsePrescriptionNotes(data.notes)

  if (parsedNotes.advice) {
    drawTextSection("Advice & Lifestyle Guidance", parsedNotes.advice)
  }
  if (parsedNotes.followUp) {
    drawTextSection("Follow-up", parsedNotes.followUp)
  }
  if (parsedNotes.consultationNotes) {
    drawTextSection("Consultation Notes", parsedNotes.consultationNotes)
  }
  if (parsedNotes.plain) {
    drawTextSection("Additional Notes", parsedNotes.plain)
  }

  /* ------------------------------ Signature ------------------------------ */
  ensureSpace(86)
  const signLineWidth = 220
  setStroke(doc, PDF_COLORS.ink)
  doc.setLineWidth(0.75)
  doc.line(PDF_MARGIN, y + 18, PDF_MARGIN + signLineWidth, y + 18)

  doc.setFont("helvetica", "bold")
  doc.setFontSize(10)
  setText(doc, PDF_COLORS.ink)
  doc.text(pdfSafe(data.doctorName || "Medical Specialist"), PDF_MARGIN, y + 33)

  doc.setFont("helvetica", "normal")
  doc.setFontSize(8.5)
  setText(doc, PDF_COLORS.muted)
  doc.text(pdfSafe(data.doctorSpecialty || "Consultation"), PDF_MARGIN, y + 46)

  if (data.doctorRegistrationNo) {
    doc.text(
      `BMDC Reg. No: ${pdfSafe(data.doctorRegistrationNo)}`,
      PDF_MARGIN,
      y + 58
    )
  }

  const issuedText = `Electronically issued on ${formatPdfIssuedAt(
    data.issuedAt,
    generatedAt
  )}`
  doc.setFontSize(8)
  doc.text(pdfSafe(issuedText), PDF_MARGIN + signLineWidth, y + 33, {
    align: "right",
    maxWidth: PDF_CONTENT_WIDTH - signLineWidth,
  })

  drawPdfFooter(doc, FOOTER_NOTES)
  return doc
}

/**
 * Generates and downloads a PDF prescription. Returns the generated filename
 * so callers can surface it in a toast.
 */
export async function downloadPrescription(
  data: PrescriptionPdfData
): Promise<string> {
  const doc = await buildPrescriptionPdf(data)
  const safeCode =
    (data.appointmentCode || "prescription").replace(/[^A-Za-z0-9-]/g, "") ||
    "prescription"
  const filename = `HealthLink-Prescription-${safeCode}.pdf`

  doc.save(filename)
  return filename
}
