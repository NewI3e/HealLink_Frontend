import type { Metadata } from "next"

import { SiteHeader } from "@/components/site-header"
import { SpecialistDetail } from "@/components/specialists/specialist-detail"

export const metadata: Metadata = {
  title: "Specialist Profile — HealLink",
  description:
    "View specialist qualifications, sub-specialties, clinic affiliation, and consultation fee.",
}

export default async function SpecialistDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return (
    <>
      <SiteHeader />
      <SpecialistDetail doctorId={id} />
    </>
  )
}
