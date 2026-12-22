import type { Metadata } from "next"
import * as React from "react"

import { SiteHeader } from "@/components/site-header"
import { PaymentResult } from "@/components/payment/payment-result"

export const metadata: Metadata = {
  title: "Payment Failed — HealLink",
  description:
    "Your HealLink consultation payment was not completed. You can retry before your slot hold expires.",
}

export default function PaymentFailPage() {
  return (
    <>
      <SiteHeader />
      <React.Suspense fallback={null}>
        <PaymentResult kind="fail" />
      </React.Suspense>
    </>
  )
}
