"use client"

import { MotionConfig } from "motion/react"

import { useAuth } from "@/components/auth-provider"
import { CoordinatorHero } from "@/components/home/coordinator-hero"
import { DiagnosticHero } from "@/components/home/diagnostic-hero"

export function HomeHero() {
  const { user, isReady } = useAuth()

  return (
    <MotionConfig reducedMotion="user">
      {isReady && user ? <CoordinatorHero user={user} /> : <DiagnosticHero />}
    </MotionConfig>
  )
}
