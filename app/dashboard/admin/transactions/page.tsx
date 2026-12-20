import type { Metadata } from "next"

import { AdminTransactionsView } from "@/components/dashboard/admin/transactions-view"

export const metadata: Metadata = {
  title: "Transactions",
  description:
    "Audit consultation payments, platform fees, specialist payouts and refunds across HealLink.",
}

export default function AdminTransactionsPage() {
  return <AdminTransactionsView />
}
