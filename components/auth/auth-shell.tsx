"use client"

import * as React from "react"
import Link from "next/link"
import { MotionConfig, motion } from "motion/react"
import {
  ArrowLeft,
  BadgeCheck,
  CalendarCheck,
  HeartPulse,
  ShieldCheck,
  Sparkles,
} from "lucide-react"

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

const FEATURES = [
  {
    label: "BMDC & board-verified specialists",
    icon: ShieldCheck,
  },
  {
    label: "Real-time slots, never double-booked",
    icon: CalendarCheck,
  },
  {
    label: "AI-guided triage across 14 specialties",
    icon: Sparkles,
  },
  {
    label: "SSLCommerz-verified secure checkout",
    icon: BadgeCheck,
  },
] as const

const STATS = [
  { value: "10,400+", label: "Consultations" },
  { value: "98.4%", label: "Satisfaction" },
  { value: "420+", label: "Specialists" },
] as const

const COPY = {
  login: {
    heading: "Your care team is ready when you are.",
    description:
      "Sign in to manage upcoming visits, revisit saved specialists, and pick up right where you left off.",
  },
  register: {
    heading: "Join a verified telehealth ecosystem built around you.",
    description:
      "Create an account to book BMDC & board-verified specialists, inspect guaranteed in-person or online slots, and pay securely with transparent clinical pricing.",
  },
} as const

export function AuthShell({
  mode,
  children,
}: {
  mode: "login" | "register"
  children: React.ReactNode
}) {
  const copy = COPY[mode]

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative isolate min-h-svh overflow-hidden bg-page text-ink">
        {/* Ambient backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <motion.span
            className="absolute -top-28 -left-24 size-[300px] rounded-full bg-brand-soft/80 blur-3xl sm:size-[440px]"
            animate={{ x: [0, 34, 0], y: [0, 18, 0], scale: [1, 1.08, 1] }}
            transition={{ duration: 17, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.span
            className="absolute -right-24 -bottom-36 size-[280px] rounded-full bg-[#f4dfd2]/65 blur-3xl sm:size-[420px]"
            animate={{ x: [0, -28, 0], y: [0, -16, 0], scale: [1, 1.1, 1] }}
            transition={{
              duration: 19,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 1.2,
            }}
          />
          <div
            className="absolute inset-0 opacity-70"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(0,89,92,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,89,92,0.05) 1px, transparent 1px)",
              backgroundSize: "48px 48px",
              maskImage:
                "radial-gradient(ellipse 70% 60% at 50% 30%, #000 15%, transparent 78%)",
              WebkitMaskImage:
                "radial-gradient(ellipse 70% 60% at 50% 30%, #000 15%, transparent 78%)",
            }}
          />
        </div>

        {/* Minimal header */}
        <header className="relative z-10 mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href="/"
            aria-label="HealLink — Home"
            className="flex shrink-0 items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2"
          >
            <span className="flex size-9 items-center justify-center rounded-md bg-brand text-white">
              <HeartPulse className="size-5" aria-hidden="true" />
            </span>
            <span className="font-display text-[18px] leading-6 font-semibold tracking-[-0.45px] text-ink">
              HealLink
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold tracking-[0.2px] text-ink-muted transition-colors hover:bg-brand-soft/60 hover:text-brand focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to home
          </Link>
        </header>

        <main className="relative z-10 mx-auto grid w-full max-w-[1280px] grid-cols-1 gap-6 px-4 pt-3 pb-10 sm:px-6 sm:pt-5 sm:pb-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] lg:items-start lg:gap-8 lg:pt-8 lg:pb-14 xl:grid-cols-[minmax(0,1fr)_minmax(0,520px)] xl:gap-12">
          {/* Form card */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE, delay: 0.06 }}
            className="order-1 w-full min-w-0 lg:order-2"
          >
            {children}
          </motion.div>

          {/* Brand panel */}
          <motion.aside
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: EASE, delay: 0.14 }}
            className="relative order-2 flex flex-col justify-between gap-8 overflow-hidden rounded-3xl bg-[linear-gradient(155deg,#00595c_0%,#00494b_52%,#063b3d_100%)] p-6 text-white shadow-[0_28px_60px_-32px_rgba(0,89,92,0.65)] sm:p-8 lg:order-1 lg:min-h-[640px] lg:p-9 xl:p-10"
          >
            {/* Panel decoration */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              <motion.span
                className="absolute -top-24 -right-16 size-64 rounded-full bg-emerald-300/20 blur-3xl"
                animate={{ x: [0, -18, 0], y: [0, 14, 0], scale: [1, 1.12, 1] }}
                transition={{
                  duration: 15,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
              <motion.span
                className="absolute -bottom-28 -left-20 size-72 rounded-full bg-[#f2b48f]/15 blur-3xl"
                animate={{ x: [0, 20, 0], y: [0, -14, 0], scale: [1, 1.08, 1] }}
                transition={{
                  duration: 18,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 1,
                }}
              />
              <div
                className="absolute inset-0 opacity-40"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)",
                  backgroundSize: "44px 44px",
                  maskImage:
                    "radial-gradient(ellipse 75% 65% at 30% 20%, #000 10%, transparent 78%)",
                  WebkitMaskImage:
                    "radial-gradient(ellipse 75% 65% at 30% 20%, #000 10%, transparent 78%)",
                }}
              />
            </div>

            <div className="relative z-10 flex flex-col gap-5">
              <p className="inline-flex w-fit max-w-full items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] leading-4 font-semibold tracking-[0.3px] text-white/95 backdrop-blur-sm">
                <ShieldCheck
                  className="size-[15px] shrink-0"
                  aria-hidden="true"
                />
                Verified Telehealth Ecosystem
              </p>
              <div>
                <h2 className="max-w-[460px] font-display text-[26px] leading-[1.2] font-bold tracking-[-0.5px] text-white sm:text-[32px] sm:leading-[1.17] lg:text-[34px] xl:text-[38px]">
                  {copy.heading}
                </h2>
                <p className="mt-3 max-w-[460px] text-sm leading-6 text-white/75 sm:text-[15px]">
                  {copy.description}
                </p>
              </div>
            </div>

            <ul className="relative z-10 hidden gap-3 sm:grid">
              {FEATURES.map((feature) => (
                <li
                  key={feature.label}
                  className="flex items-center gap-3 text-[13px] leading-5 font-medium text-white/90 lg:text-sm"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/10 text-white">
                    <feature.icon className="size-4" aria-hidden="true" />
                  </span>
                  {feature.label}
                </li>
              ))}
            </ul>

            <dl className="relative z-10 grid grid-cols-3 gap-3 border-t border-white/15 pt-5">
              {STATS.map((stat) => (
                <div key={stat.label} className="flex flex-col-reverse gap-0.5">
                  <dt className="text-[11px] leading-4 text-white/70 sm:text-xs">
                    {stat.label}
                  </dt>
                  <dd className="font-display text-xl leading-7 font-bold tracking-[-0.25px] text-white sm:text-2xl sm:leading-[30px]">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </motion.aside>
        </main>
      </div>
    </MotionConfig>
  )
}
