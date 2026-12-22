import type { Metadata } from "next"
import * as React from "react"

import { SiteHeader } from "@/components/site-header"
import { PaymentResult } from "@/components/payment/payment-result"

export const metadata: Metadata = {
  title: "Payment Successful — HealLink",
  description:
    "Your HealLink consultation payment is confirmed and your appointment is booked.",
}

export default function PaymentSuccessPage() {
  return (
    <>
      <SiteHeader />
      <React.Suspense fallback={null}>
        <PaymentResult kind="success" />
      </React.Suspense>
    </>
  )
}
