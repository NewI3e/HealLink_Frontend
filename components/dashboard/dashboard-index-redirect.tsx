"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { LoaderCircle } from "lucide-react"

import { getDashboardPath, useAuth } from "@/components/auth-provider"

/**
 * `/dashboard` has no role of its own — send signed-in visitors to the
 * workspace that matches their role.
 */
export function DashboardIndexRedirect() {
  const router = useRouter()
  const { user, isReady } = useAuth()

  React.useEffect(() => {
    if (!isReady) return

    router.replace(
      user ? getDashboardPath(user.role) : "/login?next=%2Fdashboard"
    )
  }, [isReady, user, router])

  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
      <LoaderCircle
        className="size-6 animate-spin text-brand"
        aria-hidden="true"
      />
      <p className="text-sm leading-6 text-ink-muted" role="status">
        Taking you to your dashboard…
      </p>
    </div>
  )
}
