import type { Metadata } from "next"

import { PatientPaymentsView } from "@/components/dashboard/patient/payments-view"

export const metadata: Metadata = {
  title: "Payment History",
  description:
    "Review consultation payments, unpaid invoices and refunds, and download receipts.",
}

export default function PatientPaymentsPage() {
  return <PatientPaymentsView />
}
