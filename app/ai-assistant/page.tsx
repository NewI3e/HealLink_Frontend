import type { Metadata } from "next"

import { AiAssistant } from "@/components/ai/ai-assistant"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = {
  title: "AI Health Assistant — HealLink",
  description:
    "Describe your symptoms to CareSync for initial triage guidance, a recommended medical department, and matched verified specialists.",
}

export default function AiAssistantPage() {
  return (
    <>
      <SiteHeader />
      <AiAssistant />
      <SiteFooter />
    </>
  )
}
