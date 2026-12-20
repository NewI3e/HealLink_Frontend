import type { Metadata } from "next"

import { OperatorScheduleView } from "@/components/dashboard/operator/schedule-view"

export const metadata: Metadata = {
  title: "Schedule & Slots",
  description:
    "Create, edit and remove consultation windows. Overlapping slots on the same day are blocked automatically.",
}

export default function OperatorSchedulePage() {
  return <OperatorScheduleView />
}
