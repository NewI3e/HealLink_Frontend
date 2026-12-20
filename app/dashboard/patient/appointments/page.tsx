import type { Metadata } from "next"

import { PatientAppointmentsView } from "@/components/dashboard/patient/appointments-view"

export const metadata: Metadata = {
  title: "My Appointments",
  description:
    "View upcoming, completed and cancelled HealLink appointments and cancel pending bookings.",
}

export default function PatientAppointmentsPage() {
  return <PatientAppointmentsView />
}
