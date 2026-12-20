import type { Metadata } from "next"

import { PatientOverview } from "@/components/dashboard/patient/patient-overview"

export const metadata: Metadata = {
  title: "Patient Overview",
  description:
    "Track your upcoming visits, completed consultations, saved specialists and payments in one place.",
}

export default function PatientDashboardPage() {
  return <PatientOverview />
}
