import type { Metadata } from "next"

import { AdminVerificationView } from "@/components/dashboard/admin/verification-view"

export const metadata: Metadata = {
  title: "Doctor Verification",
  description:
    "Review specialist credentials and approve, reject, suspend or reactivate doctor applications.",
}

export default function AdminVerificationPage() {
  return <AdminVerificationView />
}
