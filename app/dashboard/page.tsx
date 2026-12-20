import type { Metadata } from "next"

import { DashboardIndexRedirect } from "@/components/dashboard/dashboard-index-redirect"

export const metadata: Metadata = {
  title: "Dashboard",
}

export default function DashboardIndexPage() {
  return <DashboardIndexRedirect />
}
