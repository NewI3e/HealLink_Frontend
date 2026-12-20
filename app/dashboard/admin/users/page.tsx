import type { Metadata } from "next"

import { AdminUsersView } from "@/components/dashboard/admin/users-view"

export const metadata: Metadata = {
  title: "User Management",
  description:
    "Search HealLink accounts, change roles, suspend or reactivate access and remove users.",
}

export default function AdminUsersPage() {
  return <AdminUsersView />
}
