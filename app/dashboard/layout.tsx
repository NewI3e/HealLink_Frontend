import type { Metadata } from "next"

import { DashboardFrame } from "@/components/dashboard/dashboard-frame"

export const metadata: Metadata = {
  title: {
    default: "Dashboard",
    template: "%s — HealLink",
  },
  description:
    "Your HealLink workspace for appointments, payments, consultation schedules, patient queues and specialist verification.",
}

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return <DashboardFrame>{children}</DashboardFrame>
}
