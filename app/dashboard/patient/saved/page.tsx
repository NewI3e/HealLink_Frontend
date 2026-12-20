import type { Metadata } from "next"

import { PatientSavedView } from "@/components/dashboard/patient/saved-view"

export const metadata: Metadata = {
  title: "Saved Specialists",
  description:
    "Manage the specialists you have bookmarked for quick follow-ups on HealLink.",
}

export default function PatientSavedPage() {
  return <PatientSavedView />
}
