import type { Metadata } from "next"

import { ClinicProfileView } from "@/components/dashboard/operator/clinic-profile-view"

export const metadata: Metadata = {
  title: "Clinic & Specialty Profile",
  description:
    "Manage your primary medical department, sub-specialties, qualifications, clinic affiliation, consultation fee, and BMDC license certificate.",
}

export default function OperatorClinicProfilePage() {
  return <ClinicProfileView />
}
