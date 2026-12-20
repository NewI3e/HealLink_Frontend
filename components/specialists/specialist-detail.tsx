"use client"

import * as React from "react"
import Link from "next/link"
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Building2,
  Clock,
  FileText,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  Star,
  Stethoscope,
} from "lucide-react"

import { ApiError, doctorApi, type BackendDoctor, type BackendUser } from "@/lib/api"

function getUser(doctor: BackendDoctor): BackendUser | null {
  return typeof doctor.userId === "object" && doctor.userId
    ? doctor.userId
    : null
}

function getInitials(name: string): string {
  return name
    .replace(/^(dr|prof|mr|mrs|ms|md)\.?\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

function formatMoney(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0)
}

export function SpecialistDetail({ doctorId }: { doctorId: string }) {
  const [doctor, setDoctor] = React.useState<BackendDoctor | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let active = true

    doctorApi
      .getById(doctorId)
      .then((data) => {
        if (!active) return
        setDoctor(data)
        setError(null)
      })
      .catch((cause) => {
        if (!active) return
        setError(
          cause instanceof ApiError
            ? cause.message
            : "Couldn't load this specialist profile."
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [doctorId])

  if (loading) {
    return (
      <main className="min-h-[calc(100svh-64px)] bg-page py-8 sm:py-10">
        <div className="mx-auto max-w-[960px] px-4 sm:px-6">
          <div className="h-5 w-40 animate-pulse rounded bg-surface" />
          <div className="mt-5 h-[280px] animate-pulse rounded-xl border border-line bg-card" />
        </div>
      </main>
    )
  }

  if (error || !doctor) {
    return (
      <main className="min-h-[calc(100svh-64px)] bg-page py-8 sm:py-10">
        <div className="mx-auto max-w-[960px] px-4 sm:px-6">
          <Link
            href="/specialists"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-brand"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Find Specialists
          </Link>
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#fecaca] bg-[#fef2f2] p-6 text-[#991b1b] dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-200">
            <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <div>
              <h1 className="font-display text-lg font-semibold">
                Specialist not available
              </h1>
              <p className="mt-1 text-sm opacity-90">
                {error || "This doctor profile could not be found."}
              </p>
            </div>
          </div>
        </div>
      </main>
    )
  }

  const user = getUser(doctor)
  const name = user?.name?.trim() || "Medical Specialist"
  const verified = doctor.isVerified || doctor.verificationStatus === "APPROVED"

  return (
    <main className="min-h-[calc(100svh-64px)] bg-page py-8 sm:py-10">
      <div className="mx-auto max-w-[960px] px-4 sm:px-6">
        <Link
          href="/specialists"
          className="inline-flex items-center gap-1.5 rounded text-sm font-semibold text-ink-muted transition-colors hover:text-brand focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Find Specialists
        </Link>

        <section className="mt-5 rounded-xl border border-line bg-card p-6 sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-brand-soft text-lg font-bold text-brand sm:size-24">
              {user?.image ? (
                // eslint-disable-next-line @next/next/no-img-element -- doctor avatars may come from ImgBB or external OAuth URLs
                <img
                  src={user.image}
                  alt={name}
                  className="size-full object-cover"
                />
              ) : (
                <span>{getInitials(name) || "DR"}</span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-bold tracking-[-0.3px] text-ink">
                  {name}
                </h1>
                {verified ? (
                  <span className="inline-flex h-6 items-center gap-1 rounded-full bg-[#dcfce7] px-2.5 text-xs font-semibold text-[#14532d] dark:bg-emerald-950/70 dark:text-emerald-300">
                    <BadgeCheck className="size-3.5" aria-hidden="true" />
                    Verified
                  </span>
                ) : doctor.verificationStatus === "REJECTED" ? (
                  <span className="inline-flex h-6 items-center gap-1 rounded-full bg-[#fee2e2] px-2.5 text-xs font-semibold text-[#991b1b] dark:bg-red-950/70 dark:text-red-300">
                    <ShieldAlert className="size-3.5" aria-hidden="true" />
                    Rejected
                  </span>
                ) : (
                  <span className="inline-flex h-6 items-center gap-1 rounded-full bg-[#fef3c7] px-2.5 text-xs font-semibold text-[#78350f] dark:bg-amber-950/70 dark:text-amber-300">
                    <Clock className="size-3.5" aria-hidden="true" />
                    Pending Review
                  </span>
                )}
              </div>

              <p className="mt-1 text-sm font-semibold text-brand">
                {[doctor.departmentName || doctor.specialty, doctor.qualifications]
                  .filter(Boolean)
                  .join(" · ")}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1.5 font-semibold text-ink tabular-nums">
                  <Star
                    className="size-3.5 fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400"
                    aria-hidden="true"
                  />
                  {doctor.ratingAvg.toFixed(2)} ({doctor.ratingCount} reviews)
                </span>
                {doctor.experienceYears > 0 ? (
                  <span>{doctor.experienceYears} years experience</span>
                ) : null}
                {doctor.registrationNo ? (
                  <span className="inline-flex items-center gap-1 font-mono">
                    <FileText className="size-3.5" aria-hidden="true" />
                    {doctor.registrationNo}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-start rounded-lg border border-line bg-page px-4 py-3 sm:items-end">
              <span className="text-[11px] font-semibold tracking-[0.2px] text-ink-muted uppercase">
                Consultation Fee
              </span>
              <span className="mt-0.5 font-display text-2xl font-bold text-ink tabular-nums">
                {formatMoney(doctor.baseFee)}
              </span>
            </div>
          </div>

          {doctor.subSpecialties?.length > 0 ? (
            <div className="mt-6 border-t border-line pt-5">
              <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-ink">
                <Stethoscope className="size-4 text-brand" aria-hidden="true" />
                Sub-Specialties &amp; Conditions Treated
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {doctor.subSpecialties.map((tag) => (
                  <li
                    key={tag}
                    className="rounded-full border border-brand/20 bg-brand-soft px-3 py-1 text-xs font-semibold text-brand"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {doctor.about ? (
            <div className="mt-6 border-t border-line pt-5">
              <h2 className="font-display text-sm font-semibold text-ink">
                About
              </h2>
              <p className="mt-2 text-sm leading-6 text-ink-muted">
                {doctor.about}
              </p>
            </div>
          ) : null}

          <div className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
            <div className="rounded-lg border border-line bg-page p-4">
              <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-ink">
                <Building2 className="size-4 text-brand" aria-hidden="true" />
                Clinic &amp; Location
              </h2>
              <dl className="mt-3 flex flex-col gap-2 text-xs text-ink-muted">
                {doctor.clinic?.name ? (
                  <dd className="font-semibold text-ink">
                    {doctor.clinic.name}
                  </dd>
                ) : null}
                {doctor.clinic?.city || doctor.clinic?.address ? (
                  <dd className="flex items-start gap-1.5">
                    <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {[doctor.clinic?.address, doctor.clinic?.city]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </dd>
                ) : null}
                {doctor.clinic?.phone ? (
                  <dd className="flex items-center gap-1.5">
                    <Phone className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{doctor.clinic.phone}</span>
                  </dd>
                ) : null}
                {user?.email ? (
                  <dd className="flex items-center gap-1.5">
                    <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{user.email}</span>
                  </dd>
                ) : null}
              </dl>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-lg border border-line bg-page p-4">
              <div>
                <h2 className="font-display text-sm font-semibold text-ink">
                  Consultation Booking
                </h2>
                <p className="mt-1.5 text-xs leading-5 text-ink-muted">
                  Appointment slot scheduling is coming next. Your consultation
                  fee ({formatMoney(doctor.baseFee)}) and specialist details are
                  ready for booking.
                </p>
              </div>
              <Link
                href="/specialists"
                className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-strong dark:text-[#04201f]"
              >
                Browse More Specialists
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
