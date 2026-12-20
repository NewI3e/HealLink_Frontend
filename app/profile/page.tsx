import type { Metadata } from "next"

import { DashboardFrame } from "@/components/dashboard/dashboard-frame"
import { ProfileView } from "@/components/dashboard/profile-view"

export const metadata: Metadata = {
  title: "Profile Settings — HealLink",
  description:
    "Manage your HealLink name, profile photo, phone number and bio.",
}

export default function ProfilePage() {
  return (
    <DashboardFrame>
      <ProfileView />
    </DashboardFrame>
  )
}
