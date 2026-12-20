import type { Metadata } from "next"

import { HowItWorksView } from "@/components/how-it-works/how-it-works-view"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = {
  title: "How It Works — HealLink",
  description:
    "See how patients book verified specialists and how doctors manage schedules, queues, and digital prescriptions on HealLink.",
}

export default function HowItWorksPage() {
  return (
    <>
      <SiteHeader />
      <HowItWorksView />
      <SiteFooter />
    </>
  )
}
