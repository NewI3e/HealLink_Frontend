import type { Metadata } from "next"

import { OperatorPatientsView } from "@/components/dashboard/operator/patients-view"

export const metadata: Metadata = {
  title: "Patient Queue",
  description:
    "Review symptoms and history, start consultations, and issue digital prescriptions.",
}

export default function OperatorPatientsPage() {
  return <OperatorPatientsView />
}
