import type { Metadata } from "next"
import * as React from "react"

import { SiteHeader } from "@/components/site-header"
import { PaymentResult } from "@/components/payment/payment-result"

export const metadata: Metadata = {
  title: "Payment Cancelled — HealLink",
  description:
    "Your HealLink consultation payment was cancelled before it completed.",
}

export default function PaymentCancelPage() {
  return (
    <>
      <SiteHeader />
      <React.Suspense fallback={null}>
        <PaymentResult kind="cancel" />
      </React.Suspense>
    </>
  )
}
