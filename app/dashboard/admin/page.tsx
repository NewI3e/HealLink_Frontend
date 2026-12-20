import type { Metadata } from "next"

import { AdminOverview } from "@/components/dashboard/admin/admin-overview"

export const metadata: Metadata = {
  title: "Admin Overview",
  description:
    "Monitor booking revenue, registered users, active appointments and pending specialist verifications.",
}

export default function AdminDashboardPage() {
  return <AdminOverview />
}
