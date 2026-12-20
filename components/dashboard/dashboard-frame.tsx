"use client"

import * as React from "react"
import { MotionConfig } from "motion/react"

import { DashboardProvider } from "@/components/dashboard/dashboard-store"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"

/**
 * Shared frame for every signed-in dashboard screen (including /profile):
 * reduced-motion config, dashboard data store and the role-aware shell.
 */
export function DashboardFrame({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <DashboardProvider>
        <DashboardShell>{children}</DashboardShell>
      </DashboardProvider>
    </MotionConfig>
  )
}
