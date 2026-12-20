import type { Metadata } from "next"

import { OperatorOverview } from "@/components/dashboard/operator/operator-overview"

export const metadata: Metadata = {
  title: "Specialist Overview",
  description:
    "Review today's patient queue, weekly earnings, upcoming slots and practice performance.",
}

export default function OperatorDashboardPage() {
  return <OperatorOverview />
}
