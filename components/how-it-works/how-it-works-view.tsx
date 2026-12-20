"use client"

import * as React from "react"
import Link from "next/link"
import {
  BadgeCheck,
  Building2,
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Lock,
  Receipt,
  Search,
  ShieldCheck,
  Stethoscope,
  TrendingUp,
  UserCheck,
  Video,
  Wallet,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"

type Audience = "patients" | "specialists"

type StepItem = {
  icon: LucideIcon
  title: string
  description: string
}

type HighlightCard = {
  icon: LucideIcon
  title: string
  badge: string
  badgeTone: "sky" | "emerald"
  description: string
  bullets: string[]
}

type TrustItem = {
  icon: LucideIcon
  title: string
  description: string
}

const PATIENT_STEPS: StepItem[] = [
  {
    icon: Search,
    title: "1. Find Your Specialist",
    description:
      "Filter verified doctors by medical department, city, fee range, or describe symptoms in the AI Health Assistant for a specialty match.",
  },
  {
    icon: CalendarCheck2,
    title: "2. Pick a Guaranteed Slot",
    description:
      "Inspect real-time In-Person clinic availability or Online Video slots. Selected times are locked immediately to prevent double-booking.",
  },
  {
    icon: ShieldCheck,
    title: "3. Pay Securely",
    description:
      "Complete checkout with SSLCommerz or Stripe at the exact listed fee, and receive an instant booking reference and PDF receipt.",
  },
  {
    icon: FileText,
    title: "4. Consult & Get Notes",
    description:
      "Join your video call or visit the clinic on time. Download digital prescriptions and follow-up instructions from your Patient Dashboard.",
  },
]

const PATIENT_MODES: HighlightCard[] = [
  {
    icon: Video,
    title: "Online Video Consultation",
    badge: "Remote",
    badgeTone: "sky",
    description:
      "Best for follow-ups, lab report reviews, medication adjustments, and initial specialist triage from home.",
    bullets: [
      "Direct join link inside your Patient Dashboard",
      "Digital prescription attached right after the visit",
    ],
  },
  {
    icon: Building2,
    title: "In-Person Clinic Visit",
    badge: "Partner Clinics",
    badgeTone: "emerald",
    description:
      "Ideal for physical examinations, ECG or EEG diagnostics, pediatric checkups, and procedures at verified partner clinics.",
    bullets: [
      "Reserved time window with zero waiting-room guesswork",
      "Clinic address and booking reference in your confirmation",
    ],
  },
]

const PATIENT_TRUST: TrustItem[] = [
  {
    icon: CheckCircle2,
    title: "Verified Medical Licenses",
    description:
      "Every specialist profile undergoes manual BMDC & credential review before appearing in search results.",
  },
  {
    icon: Lock,
    title: "Zero Double-Booking",
    description:
      "Atomic slot locking guarantees that once you reserve a consultation time, no other patient can claim it.",
  },
  {
    icon: Receipt,
    title: "Transparent Billing",
    description:
      "Upfront consultation fees with verified SSLCommerz & Stripe receipts stored in your Payment History.",
  },
]

const SPECIALIST_STEPS: StepItem[] = [
  {
    icon: UserCheck,
    title: "1. Submit Credentials",
    description:
      "Create a Specialist/Operator account and upload your BMDC registration and medical license PDF for Admin verification.",
  },
  {
    icon: Stethoscope,
    title: "2. Set Specialties & Fees",
    description:
      "Select your primary department, add degrees and sub-specialty tags, set your clinic affiliation, and define your visit fee.",
  },
  {
    icon: Clock,
    title: "3. Publish Open Slots",
    description:
      "Open Video and In-Person time windows in your Schedule & Slots manager with built-in conflict prevention.",
  },
  {
    icon: ClipboardList,
    title: "4. Consult & Prescribe",
    description:
      "Review reported patient symptoms, start visits from your queue, and issue downloadable digital prescriptions.",
  },
]

const SPECIALIST_HIGHLIGHTS: HighlightCard[] = [
  {
    icon: CalendarClock,
    title: "Patient Queue & Slot Control",
    badge: "Live Sync",
    badgeTone: "sky",
    description:
      "See upcoming appointments in chronological order alongside reported symptoms, allergies, and prior medical notes.",
    bullets: [
      "Toggle individual Video or In-Person slots on or off anytime",
      "Status progression from Pending to In-Progress and Completed",
    ],
  },
  {
    icon: TrendingUp,
    title: "Digital Prescriptions & Earnings",
    badge: "Analytics",
    badgeTone: "emerald",
    description:
      "Issue structured clinical assessments and medication schedules while tracking monthly consultation volume and payouts.",
    bullets: [
      "Instant downloadable prescription PDFs attached to each booking",
      "Real-time revenue breakdown across SSLCommerz and Stripe",
    ],
  },
]

const SPECIALIST_TRUST: TrustItem[] = [
  {
    icon: BadgeCheck,
    title: "Verified Practice Badge",
    description:
      "Once your BMDC license is approved, your profile displays a verified trust badge across all searches.",
  },
  {
    icon: Wallet,
    title: "Direct Payout Tracking",
    description:
      "Prepaid bookings reduce no-shows, with clear fee settlements and exportable transaction records.",
  },
  {
    icon: CalendarCheck2,
    title: "Zero Schedule Conflicts",
    description:
      "Atomic slot locking prevents overlapping bookings across your online video and clinic hours.",
  },
]

export function HowItWorksView() {
  const [audience, setAudience] = React.useState<Audience>("patients")
  const isPatients = audience === "patients"

  const steps = isPatients ? PATIENT_STEPS : SPECIALIST_STEPS
  const highlights = isPatients ? PATIENT_MODES : SPECIALIST_HIGHLIGHTS
  const trustItems = isPatients ? PATIENT_TRUST : SPECIALIST_TRUST

  return (
    <main className="min-h-[calc(100svh-64px)] bg-page py-8 sm:py-10">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Top header + audience toggle */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-md bg-brand-soft px-2.5 py-1 text-[11px] leading-4 font-semibold tracking-[0.2px] text-brand">
              {isPatients
                ? "End-to-End Care Workflow"
                : "Specialist & Clinic Onboarding"}
            </span>
            <h1 className="mt-2.5 font-display text-[28px] leading-[34px] font-bold tracking-[-0.5px] text-ink sm:text-[32px] sm:leading-[38px]">
              {isPatients
                ? "How HealLink Works"
                : "How HealLink Works for Specialists"}
            </h1>
            <p className="mt-1.5 text-sm leading-5 text-ink-muted">
              {isPatients
                ? "From symptom triage and verified specialist discovery to guaranteed slot booking, secure payment, and digital prescriptions."
                : "Verify your medical credentials, publish real-time clinic and video slots, manage your patient queue, and issue digital prescriptions from one console."}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Choose workflow audience"
            className="inline-flex shrink-0 self-start rounded-lg border border-line bg-card p-1 sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={isPatients}
              onClick={() => setAudience("patients")}
              className={cn(
                "cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                isPatients
                  ? "bg-brand text-white dark:text-[#04201f]"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              For Patients
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isPatients}
              onClick={() => setAudience("specialists")}
              className={cn(
                "cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                !isPatients
                  ? "bg-brand text-white dark:text-[#04201f]"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              For Specialists
            </button>
          </div>
        </div>

        {/* 4-Step Journey + 2 Mode/Feature Cards */}
        <section className="mt-8 rounded-2xl border border-line bg-surface/40 p-5 sm:p-6">
          <div>
            <h2 className="font-display text-lg leading-6 font-bold tracking-[-0.2px] text-ink">
              {isPatients
                ? "Patient Care Journey in 4 Steps"
                : "Specialist Onboarding in 4 Steps"}
            </h2>
            <p className="mt-1 text-xs leading-[18px] text-ink-muted">
              {isPatients
                ? "Book verified video or in-person consultations with transparent fees and instant confirmation."
                : "Start accepting verified online video and in-clinic bookings in under 24 hours."}
            </p>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => {
              const Icon = step.icon
              return (
                <article
                  key={step.title}
                  className="rounded-xl border border-line bg-card p-5"
                >
                  <span className="flex size-9 items-center justify-center rounded-lg bg-brand-soft text-brand">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-[15px] leading-5 font-bold text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-[18px] text-ink-muted">
                    {step.description}
                  </p>
                </article>
              )
            })}
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {highlights.map((card) => {
              const Icon = card.icon
              return (
                <article
                  key={card.title}
                  className="rounded-xl border border-line bg-card p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <h3 className="font-display text-[15px] leading-5 font-bold text-ink">
                        {card.title}
                      </h3>
                    </div>

                    <span
                      className={cn(
                        "inline-flex h-[22px] shrink-0 items-center rounded-full px-2.5 text-[11px] leading-4 font-semibold tracking-[0.2px]",
                        card.badgeTone === "emerald"
                          ? "bg-[#dcfce7] text-[#14532d] dark:bg-emerald-950/70 dark:text-emerald-300"
                          : "bg-[#e0f2fe] text-[#075985] dark:bg-sky-950/70 dark:text-sky-300"
                      )}
                    >
                      {card.badge}
                    </span>
                  </div>

                  <p className="mt-3 text-xs leading-[18px] text-ink-muted">
                    {card.description}
                  </p>

                  <ul className="mt-3 flex flex-col gap-1.5">
                    {card.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex items-center gap-2 text-xs leading-4 text-ink-muted"
                      >
                        <CheckCircle2
                          className="size-3.5 shrink-0 text-brand"
                          aria-hidden="true"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              )
            })}
          </div>
        </section>

        {/* 3 Trust Cards */}
        <section className="mt-6 grid gap-4 md:grid-cols-3">
          {trustItems.map((item) => {
            const Icon = item.icon
            return (
              <article
                key={item.title}
                className="rounded-xl border border-line bg-card p-5"
              >
                <div className="flex items-center gap-2">
                  <Icon
                    className="size-4 shrink-0 text-brand"
                    aria-hidden="true"
                  />
                  <h3 className="font-display text-sm leading-5 font-bold text-ink">
                    {item.title}
                  </h3>
                </div>
                <p className="mt-2 text-xs leading-[18px] text-ink-muted">
                  {item.description}
                </p>
              </article>
            )
          })}
        </section>

        {/* Bottom CTA Banner */}
        <section className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-brand/30 bg-brand-soft/45 p-6 sm:flex-row sm:items-center sm:p-7">
          <div>
            <h2 className="font-display text-lg leading-6 font-bold tracking-[-0.2px] text-ink sm:text-xl">
              {isPatients
                ? "Ready to book your next specialist visit?"
                : "Join 420+ verified specialists on HealLink"}
            </h2>
            <p className="mt-1 text-xs leading-5 text-ink-muted sm:text-sm">
              {isPatients
                ? "Browse verified doctors across 12 medical departments or try AI symptom triage."
                : "Set up your specialty profile, publish open slots, and start seeing patients online or in-clinic."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={isPatients ? "/ai-assistant" : "/dashboard/operator"}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-line bg-card px-4 text-xs font-semibold text-ink transition-colors hover:border-brand/45 hover:text-brand"
            >
              {isPatients ? "Try AI Health Assistant" : "View Specialist Portal"}
            </Link>
            <Link
              href={isPatients ? "/specialists" : "/register"}
              className="inline-flex h-9 items-center justify-center rounded-lg bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-strong dark:text-[#04201f]"
            >
              {isPatients ? "Find Specialists" : "Register as Specialist"}
            </Link>
          </div>
        </section>
      </div>
    </main>
  )
}
