"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { motion } from "motion/react"
import {
  HeartPulse,
  MapPin,
  Search,
  ShieldCheck,
  Stethoscope,
} from "lucide-react"

import {
  BadgeShine,
  CountUp,
  HERO_EASE,
  HeroBackdrop,
  SplitWords,
} from "@/components/home/hero-motion"

const TRUST_STATS = [
  {
    value: 10400,
    decimals: 0,
    suffix: "+",
    label: "Completed Consultations",
    icon: Stethoscope,
  },
  {
    value: 98.4,
    decimals: 1,
    suffix: "%",
    label: "Patient Satisfaction",
    icon: HeartPulse,
  },
  {
    value: 420,
    decimals: 0,
    suffix: "+",
    label: "Verified Specialists",
    icon: ShieldCheck,
  },
] as const

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: HERO_EASE },
  },
}

export function DiagnosticHero() {
  const router = useRouter()
  const [query, setQuery] = React.useState("")
  const [location, setLocation] = React.useState("")

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const params = new URLSearchParams()
    if (query.trim()) params.set("query", query.trim())
    if (location.trim()) params.set("location", location.trim())

    const search = params.toString()
    router.push(search ? `/specialists?${search}` : "/specialists")
  }

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative isolate overflow-hidden border-b border-line bg-surface"
    >
      <HeroBackdrop />

      <motion.div
        initial="hidden"
        animate="show"
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
        }}
        className="relative z-10 mx-auto flex w-full max-w-[1024px] flex-col items-center gap-5 px-4 py-12 text-center sm:gap-6 sm:px-6 sm:py-14 lg:py-16"
      >
        {/* Trust badge */}
        <motion.p
          variants={fadeUp}
          className="relative inline-flex max-w-full items-center justify-center gap-1.5 overflow-hidden rounded-full bg-brand-soft px-3 py-1.5 text-[11px] leading-4 font-semibold tracking-[0.2px] text-brand sm:min-h-6 sm:py-1 sm:text-xs"
        >


          
          <BadgeShine />
          <ShieldCheck
            className="relative size-4 shrink-0"
            aria-hidden="true"
          />
          <span className="relative">
            BMDC &amp; Board-Verified Telehealth Ecosystem
          </span>
        </motion.p>

        {/* Headline */}
        <SplitWords
          id="hero-heading"
          label="Verified Specialist Care, Booked in Seconds"
          lines={["Verified Specialist Care,", "Booked in Seconds"]}
          className="max-w-[768px] font-display text-[28px] leading-[34px] font-bold tracking-[-0.75px] text-ink min-[400px]:text-[32px] min-[400px]:leading-[38px] sm:text-[38px] sm:leading-[44px] md:text-[44px] md:leading-[50px] lg:text-[48px] lg:leading-[54px]"
        />

        {/* Supporting copy */}
        <motion.p
          variants={fadeUp}
          className="max-w-[672px] text-[15px] leading-6 text-ink-muted sm:text-base"
        >
          Explore transparent consultation fees, real-time clinic and video
          slots, and AI-guided symptom triage across 14 medical specialties.
        </motion.p>

        {/* Search */}
        <motion.form
          variants={fadeUp}
          role="search"
          aria-label="Find a medical specialist"
          onSubmit={handleSubmit}
          className="flex w-full max-w-[896px] flex-col gap-2 rounded-lg border border-line bg-white p-2 text-left shadow-soft transition-[border-color,box-shadow] duration-300 focus-within:border-brand/45 focus-within:shadow-[0_16px_40px_-18px_rgba(0,89,92,0.35)] md:flex-row md:items-center md:gap-0"
        >
          <div className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-md px-3 md:h-[41px]">
            <Search
              className="size-[18px] shrink-0 text-ink-muted"
              aria-hidden="true"
            />
            <label htmlFor="hero-specialty" className="sr-only">
              Specialty, condition, or doctor
            </label>
            <input
              id="hero-specialty"
              name="query"
              type="text"
              autoComplete="off"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cardiology, migraine, or Dr. Rahman..."
              className="h-full w-full min-w-0 bg-transparent text-base text-ink outline-none placeholder:text-ink-muted sm:text-sm"
            />
          </div>

          <span
            aria-hidden="true"
            className="hidden h-[41px] w-px shrink-0 bg-line md:block"
          />

          <div className="flex h-11 min-w-0 items-center gap-2.5 rounded-md px-3 md:h-[41px] md:w-[287px] md:shrink-0">
            <MapPin
              className="size-[18px] shrink-0 text-ink-muted"
              aria-hidden="true"
            />
            <label htmlFor="hero-location" className="sr-only">
              City or consultation mode
            </label>
            <input
              id="hero-location"
              name="location"
              type="text"
              autoComplete="off"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="Dhaka, Chattogram, or Video Call"
              className="h-full w-full min-w-0 bg-transparent text-base text-ink outline-none placeholder:text-ink-muted sm:text-sm"
            />
          </div>

          <motion.button
            type="submit"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
            className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center rounded-md bg-brand px-6 text-sm leading-5 font-semibold tracking-[0.1px] text-white transition-colors hover:bg-brand-strong focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 focus-visible:outline-none md:h-[41px] md:w-[214px]"
          >
            Find Specialists
          </motion.button>
        </motion.form>

        {/* Trust stats */}
        <motion.dl
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.1 } },
          }}
          className="grid w-full max-w-[768px] grid-cols-1 gap-4 pt-2 text-left sm:pt-4 md:grid-cols-3"
        >
          {TRUST_STATS.map((stat) => (
            <motion.div
              key={stat.label}
              variants={fadeUp}
              whileHover={{
                y: -4,
                transition: { duration: 0.2, ease: "easeOut" },
              }}
              className="group flex min-h-[82px] items-center justify-between gap-3 rounded-lg border border-line bg-white px-5 py-4 transition-[border-color,box-shadow] duration-300 hover:border-brand/30 hover:shadow-[0_18px_36px_-24px_rgba(0,89,92,0.45)]"
            >
              <div className="flex min-w-0 flex-col">
                <dt className="sr-only">{stat.label}</dt>
                <dd className="font-display text-2xl leading-[30px] font-bold tracking-[-0.25px] text-ink">
                  <CountUp
                    value={stat.value}
                    decimals={stat.decimals}
                    suffix={stat.suffix}
                  />
                </dd>
                <dd className="text-xs leading-[18px] tracking-[0.1px] text-ink-muted">
                  {stat.label}
                </dd>
              </div>
              <stat.icon
                className="size-6 shrink-0 text-brand transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
                aria-hidden="true"
              />
            </motion.div>
          ))}
        </motion.dl>
      </motion.div>
    </section>
  )
}
