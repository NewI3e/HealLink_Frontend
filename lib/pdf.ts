import type { jsPDF } from "jspdf"

import { formatDate, formatTimeRange } from "@/lib/dashboard-data"

export type PdfColor = readonly [number, number, number]

export const PDF_PAGE_WIDTH = 595.28
export const PDF_PAGE_HEIGHT = 841.89
export const PDF_MARGIN = 44
export const PDF_CONTENT_WIDTH = PDF_PAGE_WIDTH - PDF_MARGIN * 2
export const PDF_FOOTER_Y = PDF_PAGE_HEIGHT - 58

export const PDF_COLORS = {
  brand: [0, 89, 92],
  brandSoft: [232, 242, 242],
  ink: [24, 28, 29],
  muted: [82, 96, 96],
  line: [211, 222, 222],
  surface: [245, 248, 248],
  white: [255, 255, 255],
  success: [21, 128, 61],
  amber: [180, 83, 9],
  danger: [185, 28, 28],
} as const satisfies Record<string, PdfColor>

/** Loads jsPDF only in the browser so server rendering never touches it. */
export async function createPdfDoc(): Promise<jsPDF> {
  const { jsPDF } = await import("jspdf")
  return new jsPDF({ unit: "pt", format: "a4", compress: true })
}

export function setFill(doc: jsPDF, color: PdfColor) {
  doc.setFillColor(color[0], color[1], color[2])
}

export function setStroke(doc: jsPDF, color: PdfColor) {
  doc.setDrawColor(color[0], color[1], color[2])
}

export function setText(doc: jsPDF, color: PdfColor) {
  doc.setTextColor(color[0], color[1], color[2])
}

/** Normalizes punctuation that the built-in PDF fonts may not render well. */
export function pdfSafe(value: string | null | undefined): string {
  return String(value ?? "")
    .replace(/\u2014|\u2013/g, "-")
    .replace(/\u2022/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, "...")
    .replace(/\u00a0/g, " ")
    .replace(/\r\n?/g, "\n")
}

export function wrapPdfText(
  doc: jsPDF,
  value: string | null | undefined,
  width: number
): string[] {
  const text = pdfSafe(value).trim()
  if (!text) return []
  return doc.splitTextToSize(text, width) as string[]
}

export function formatPdfDate(iso: string | null | undefined): string {
  if (!iso) return "-"
  const value = iso.slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return pdfSafe(iso)
  return formatDate(value)
}

export function formatPdfTimeRange(
  start?: string | null,
  end?: string | null
): string | null {
  if (!start || !end) return null
  return formatTimeRange(start, end)
}

export function formatPdfTimestamp(date: Date): string {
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

export function formatPdfIssuedAt(iso: string | null | undefined, fallback = new Date()): string {
  if (!iso) return formatPdfTimestamp(fallback)
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return pdfSafe(iso)
  return formatPdfTimestamp(parsed)
}

export function pdfMoney(amount: number): string {
  return `$${Number(amount || 0).toFixed(2)}`
}

/**
 * Draws the branded top band on the current page and returns the next
 * content baseline. Compact mode is used on continuation pages.
 */
export function drawPdfHeader(
  doc: jsPDF,
  options: { title: string; subtitle?: string; compact?: boolean }
): number {
  const compact = Boolean(options.compact)
  const height = compact ? 54 : 92

  setFill(doc, PDF_COLORS.brand)
  doc.rect(0, 0, PDF_PAGE_WIDTH, height, "F")

  setText(doc, PDF_COLORS.white)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(compact ? 14 : 22)
  doc.text("HealthLink", PDF_MARGIN, compact ? 27 : 44)

  if (!compact) {
    doc.setFont("helvetica", "normal")
    doc.setFontSize(9)
    doc.text(
      pdfSafe(options.subtitle ?? "Verified specialist care, booked in seconds"),
      PDF_MARGIN,
      63
    )
  }

  doc.setFont("helvetica", "bold")
  doc.setFontSize(compact ? 8 : 9.5)
  doc.text(
    pdfSafe(options.title.toUpperCase()),
    PDF_PAGE_WIDTH - PDF_MARGIN,
    compact ? 27 : 45,
    { align: "right" }
  )

  return height + (compact ? 22 : 26)
}

/** Draws the footer disclaimer on the current page. */
export function drawPdfFooter(doc: jsPDF, notes: string[]) {
  setStroke(doc, PDF_COLORS.line)
  doc.setLineWidth(0.75)
  doc.line(
    PDF_MARGIN,
    PDF_FOOTER_Y - 26,
    PDF_PAGE_WIDTH - PDF_MARGIN,
    PDF_FOOTER_Y - 26
  )

  doc.setFont("helvetica", "normal")
  doc.setFontSize(7.5)
  setText(doc, PDF_COLORS.muted)

  const lines = notes.flatMap((note) => wrapPdfText(doc, note, PDF_CONTENT_WIDTH))
  lines.slice(0, 4).forEach((line, index) => {
    doc.text(line, PDF_MARGIN, PDF_FOOTER_Y - 12 + index * 10)
  })
}

/** Section heading with a subtle rule underneath. Returns the next baseline. */
export function drawPdfSectionTitle(
  doc: jsPDF,
  title: string,
  y: number
): number {
  doc.setFont("helvetica", "bold")
  doc.setFontSize(8.5)
  setText(doc, PDF_COLORS.brand)
  doc.text(pdfSafe(title.toUpperCase()), PDF_MARGIN, y)

  setStroke(doc, PDF_COLORS.line)
  doc.setLineWidth(0.75)
  doc.line(PDF_MARGIN, y + 6, PDF_PAGE_WIDTH - PDF_MARGIN, y + 6)

  return y + 20
}

/** Draws a label/value pair and returns the next baseline. */
export function drawPdfField(
  doc: jsPDF,
  options: {
    label: string
    value: string
    x: number
    y: number
    width: number
    valueSize?: number
    boldValue?: boolean
  }
): number {
  doc.setFont("helvetica", "bold")
  doc.setFontSize(7)
  setText(doc, PDF_COLORS.muted)
  doc.text(pdfSafe(options.label.toUpperCase()), options.x, options.y)

  doc.setFont("helvetica", options.boldValue ? "bold" : "normal")
  doc.setFontSize(options.valueSize ?? 10)
  setText(doc, PDF_COLORS.ink)
  const lines = wrapPdfText(doc, options.value || "-", options.width)

  let cursor = options.y + 14
  for (const line of lines) {
    doc.text(line, options.x, cursor)
    cursor += (options.valueSize ?? 10) + 3
  }

  return cursor + 6
}
