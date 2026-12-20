import type { Metadata } from "next"

import { ClinicsDirectory } from "@/components/clinics/clinics-directory"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = {
  title: "Clinics & Departments — HealLink",
  description:
    "Browse all clinical departments and verified partner clinics to connect with board-certified specialists.",
}

export default function ClinicsPage() {
  return (
    <>
      <SiteHeader />
      <ClinicsDirectory />
      <SiteFooter />
    </>
  )
}
