"use client"

import * as React from "react"
import Link from "next/link"
import {
  Activity,
  Baby,
  Bone,
  Brain,
  CalendarCheck2,
  CreditCard,
  Eye,
  HeartPulse,
  Search,
  Smile,
  Sparkles,
  Star,
  Stethoscope,
  UserRound,
  Video,
  type LucideIcon,
} from "lucide-react"

import { SiteFooter } from "@/components/site-footer"
import {
  departmentApi,
  doctorApi,
  slotApi,
  type BackendDepartment,
  type BackendDoctor,
  type BackendSlot,
  type BackendUser,
} from "@/lib/api"

function getDepartmentIcon(department: BackendDepartment): LucideIcon {
  const key = `${department.slug} ${department.name} ${department.icon ?? ""}`.toLowerCase()

  if (key.includes("cardio") || key.includes("heart")) return HeartPulse
  if (key.includes("derma") || key.includes("skin")) return Sparkles
  if (key.includes("neuro") || key.includes("brain")) return Brain
  if (key.includes("ortho") || key.includes("bone") || key.includes("joint")) {
    return Bone
  }
  if (key.includes("pediatr") || key.includes("child")) return Baby
  if (key.includes("gyne") || key.includes("women") || key.includes("matern")) {
    return UserRound
  }
  if (key.includes("psych") || key.includes("mental")) return Smile
  if (key.includes("ophth") || key.includes("eye") || key.includes("vision")) {
    return Eye
  }
  if (key.includes("diag") || key.includes("lab")) return Activity
  return Stethoscope
}

function getPopulatedUser(doctor: BackendDoctor): BackendUser | null {
  return typeof doctor.userId === "object" && doctor.userId
    ? doctor.userId
    : null
}

function getDoctorName(doctor: BackendDoctor): string {
  return getPopulatedUser(doctor)?.name?.trim() || "Medical Specialist"
}

function getDoctorImage(doctor: BackendDoctor): string | null {
  return getPopulatedUser(doctor)?.image?.trim() || null
}

function getDoctorDepartmentId(doctor: BackendDoctor): string {
  if (typeof doctor.departmentId === "object" && doctor.departmentId) {
    return doctor.departmentId._id
  }
  return typeof doctor.departmentId === "string" ? doctor.departmentId : ""
}

function getInitials(name: string): string {
  const parts = name
    .replace(/^(dr|prof|mr|mrs|ms|md)\.?\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

function formatSlotTime(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":")
  const hours = Number(hStr)
  const mins = Number(mStr)
  if (Number.isNaN(hours) || Number.isNaN(mins)) return hhmm
  const period = hours >= 12 ? "PM" : "AM"
  const h12 = hours % 12 === 0 ? 12 : hours % 12
  return `${h12}:${String(mins).padStart(2, "0")} ${period}`
}

function DoctorAvatar({ name, image }: { name: string; image: string | null }) {
  const [failed, setFailed] = React.useState(false)
  const showImage = Boolean(image && !failed)

  return (
    <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-brand-soft text-xs font-semibold text-brand">
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- doctor avatars may come from ImgBB or external OAuth URLs
        <img
          src={image as string}
          alt={name}
          loading="lazy"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{getInitials(name) || "DR"}</span>
      )}
    </div>
  )
}

const HOW_IT_WORKS_STEPS = [
  {
    icon: Search,
    title: "Find Doctor",
    description:
      "Filter verified specialists by department, fee range, location, or AI triage guidance.",
  },
  {
    icon: CalendarCheck2,
    title: "Pick Slot",
    description:
      "Choose an available in-person clinic time or live video consultation with zero double-booking.",
  },
  {
    icon: CreditCard,
    title: "Instant Payment",
    description:
      "Complete checkout securely via SSLCommerz and receive a downloadable receipt.",
  },
  {
    icon: Video,
    title: "Get Consultation",
    description:
      "Meet your specialist on schedule and access digital prescriptions in your Patient Portal.",
  },
] as const

const TESTIMONIALS = [
  {
    quote:
      "“I used the AI Health Assistant for persistent migraines, got matched with Dr. Marcus Chen, and completed a video consultation the very next morning.”",
    author: "— Sarah Ali, Verified Patient · Dhaka",
  },
  {
    quote:
      "“Transparent pricing and instant SSLCommerz receipts made booking my father's cardiology follow-up effortless.”",
    author: "— Farhan Chowdhury, Verified Patient · Chattogram",
  },
] as const

export function HomeSections() {
  const [departments, setDepartments] = React.useState<BackendDepartment[]>([])
  const [doctors, setDoctors] = React.useState<BackendDoctor[]>([])
  const [slots, setSlots] = React.useState<BackendSlot[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    let active = true

    Promise.all([
      departmentApi.list(),
      doctorApi.listPaginated({
        limit: 50,
        sort: "rating",
        isSuspended: false,
        isVerified: true,
      }),
      slotApi.list({ isBooked: false, limit: 200 }).catch(() => [] as BackendSlot[]),
    ])
      .then(([deptList, doctorPage, slotList]) => {
        if (!active) return
        setDepartments(deptList.filter((dept) => dept.isActive !== false))
        setDoctors(doctorPage.doctors)
        setSlots(slotList)
      })
      .catch(() => {
        // Keep empty arrays if backend is unreachable; hero remains functional.
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const doctorCountByDept = React.useMemo(() => {
    const counts = new Map<string, number>()
    for (const doctor of doctors) {
      const deptId = getDoctorDepartmentId(doctor)
      if (!deptId) continue
      counts.set(deptId, (counts.get(deptId) ?? 0) + 1)
    }
    return counts
  }, [doctors])

  const nextSlotByDoctor = React.useMemo(() => {
    const map = new Map<string, BackendSlot>()
    for (const slot of slots) {
      if (slot.isBooked) continue
      const existing = map.get(slot.doctorId)
      if (
        !existing ||
        slot.date < existing.date ||
        (slot.date === existing.date && slot.startTime < existing.startTime)
      ) {
        map.set(slot.doctorId, slot)
      }
    }
    return map
  }, [slots])

  const visibleDepartments = departments.slice(0, 6)
  const featuredDoctors = React.useMemo(() => {
    return [...doctors]
      .filter(
        (doctor) =>
          (doctor.isVerified || doctor.verificationStatus === "APPROVED") &&
          !doctor.isSuspended
      )
      .sort((a, b) => {
        const countA = Number(a.ratingCount) || 0
        const countB = Number(b.ratingCount) || 0
        const hasRatingA =
          countA > 0 && (Number(a.ratingAvg) || 0) > 0 ? 1 : 0
        const hasRatingB =
          countB > 0 && (Number(b.ratingAvg) || 0) > 0 ? 1 : 0

        if (hasRatingA !== hasRatingB) return hasRatingB - hasRatingA

        const avgDiff =
          (Number(b.ratingAvg) || 0) - (Number(a.ratingAvg) || 0)
        if (Math.abs(avgDiff) > 0.0001) return avgDiff

        return countB - countA
      })
      .slice(0, 4)
  }, [doctors])

  return (
    <>
      {/* Browse by Department */}
      <section
        aria-labelledby="browse-departments-heading"
        className="border-t border-line bg-page py-14 sm:py-16"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="browse-departments-heading"
                className="font-display text-2xl leading-8 font-bold tracking-[-0.4px] text-ink sm:text-[26px]"
              >
                Browse by Department
              </h2>
              <p className="mt-1 text-sm leading-5 text-ink-muted">
                Select a clinical specialty to inspect verified doctors and open
                slots.
              </p>
            </div>

            <Link
              href="/clinics"
              className="shrink-0 text-xs leading-4 font-semibold text-brand transition-colors hover:text-brand-strong hover:underline"
            >
              View all {departments.length || 12} departments
            </Link>
          </div>

          {loading ? (
            <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }, (_, index) => (
                <div
                  key={index}
                  className="h-[112px] animate-pulse rounded-xl border border-line bg-card p-4"
                />
              ))}
            </div>
          ) : visibleDepartments.length === 0 ? (
            <div className="mt-7 rounded-xl border border-line bg-card p-6 text-center text-sm text-ink-muted">
              No clinical departments available right now.
            </div>
          ) : (
            <div className="mt-7 grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
              {visibleDepartments.map((department) => {
                const Icon = getDepartmentIcon(department)
                const count = doctorCountByDept.get(department._id) ?? 0

                return (
                  <Link
                    key={department._id}
                    href={`/specialists?departmentId=${encodeURIComponent(department._id)}`}
                    className="group flex min-w-0 flex-col justify-between rounded-xl border border-line bg-card p-4 transition-all outline-none hover:border-brand/45 hover:shadow-[0_12px_28px_-18px_rgba(0,119,122,0.35)] focus-visible:ring-2 focus-visible:ring-brand/40"
                  >
                    <span className="flex size-9 items-center justify-center rounded-lg bg-brand-soft text-brand transition-colors group-hover:bg-brand group-hover:text-white dark:group-hover:text-[#04201f]">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>

                    <div className="mt-4">
                      <h3 className="truncate font-display text-sm leading-5 font-bold text-ink group-hover:text-brand">
                        {department.name}
                      </h3>
                      <p className="mt-0.5 text-xs leading-4 text-ink-muted tabular-nums">
                        {count} {count === 1 ? "specialist" : "specialists"}
                      </p>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* Featured Medical Specialists */}
      <section
        aria-labelledby="featured-specialists-heading"
        className="border-t border-line bg-surface/35 py-14 sm:py-16"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="featured-specialists-heading"
                className="font-display text-2xl leading-8 font-bold tracking-[-0.4px] text-ink sm:text-[26px]"
              >
                Featured Medical Specialists
              </h2>
              <p className="mt-1 text-sm leading-5 text-ink-muted">
                Top-rated verified doctors with guaranteed same-day and next-day
                consultation slots.
              </p>
            </div>

            <Link
              href="/specialists"
              className="inline-flex h-9 w-full shrink-0 items-center justify-center rounded-lg border border-line bg-card px-3.5 text-xs font-semibold text-ink transition-colors hover:border-brand/45 hover:text-brand sm:w-auto"
            >
              Browse All Specialists
            </Link>
          </div>

          {loading ? (
            <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <div
                  key={index}
                  className="h-[220px] animate-pulse rounded-xl border border-line bg-card p-5"
                />
              ))}
            </div>
          ) : featuredDoctors.length === 0 ? (
            <div className="mt-7 rounded-xl border border-line bg-card p-8 text-center">
              <p className="text-sm font-medium text-ink">
                No specialists published yet.
              </p>
              <Link
                href="/specialists"
                className="mt-3 inline-flex h-9 items-center rounded-lg bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-strong dark:text-[#04201f]"
              >
                Explore Directory
              </Link>
            </div>
          ) : (
            <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featuredDoctors.map((doctor) => {
                const name = getDoctorName(doctor)
                const image = getDoctorImage(doctor)
                const specialtyLine = [
                  doctor.departmentName || doctor.specialty,
                  doctor.qualifications,
                ]
                  .filter(Boolean)
                  .join(" · ")
                const clinicLine = [
                  doctor.clinic?.name,
                  doctor.experienceYears > 0
                    ? `${doctor.experienceYears} yrs`
                    : "",
                ]
                  .filter(Boolean)
                  .join(" · ")
                const nextSlot = nextSlotByDoctor.get(doctor._id)
                const ratingCount = Number(doctor.ratingCount) || 0
                const hasRating =
                  ratingCount > 0 &&
                  Number.isFinite(doctor.ratingAvg) &&
                  doctor.ratingAvg > 0
                const rating = hasRating
                  ? doctor.ratingAvg.toFixed(2)
                  : null

                return (
                  <article
                    key={doctor._id}
                    className="flex min-w-0 flex-col justify-between rounded-xl border border-line bg-card p-4 transition-colors hover:border-brand/40 sm:p-5"
                  >
                    <div className="min-w-0">
                      <div className="flex min-w-0 items-start gap-3">
                        <DoctorAvatar name={name} image={image} />
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate font-display text-[15px] leading-5 font-bold tracking-[-0.15px] text-ink">
                            {name}
                          </h3>
                          <p className="mt-0.5 truncate text-xs leading-4 font-medium text-brand">
                            {specialtyLine || "Medical Specialist"}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] leading-4 text-ink-muted">
                            {clinicLine || "Verified HealLink Practice"}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink tabular-nums">
                          <Star
                            className={
                              hasRating
                                ? "size-3.5 fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400"
                                : "size-3.5 text-ink-muted/40"
                            }
                            aria-hidden="true"
                          />
                          {hasRating && rating ? (
                            <>
                              {rating}
                              <span className="font-normal text-ink-muted">
                                ({ratingCount})
                              </span>
                            </>
                          ) : (
                            <span className="font-normal text-ink-muted">
                              New specialist
                            </span>
                          )}
                        </span>

                        <span className="font-display text-xs font-bold text-ink tabular-nums">
                          ${doctor.baseFee} / visit
                        </span>
                      </div>

                      <p className="mt-2 line-clamp-2 text-[11px] leading-4 text-ink-muted">
                        {nextSlot
                          ? `Next slot: ${nextSlot.date}, ${formatSlotTime(nextSlot.startTime)} (${nextSlot.mode === "ONLINE" ? "Video" : "In-Person"})`
                          : "Check profile for open consultation slots"}
                      </p>
                    </div>

                    <Link
                      href={`/specialists/${doctor._id}`}
                      className="mt-4 inline-flex h-9 w-full items-center justify-center rounded-lg bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-strong dark:text-[#04201f]"
                    >
                      Book Consultation
                    </Link>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* How HealLink Works */}
      <section
        aria-labelledby="how-it-works-heading"
        className="border-t border-line bg-page py-14 sm:py-16"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div>
            <h2
              id="how-it-works-heading"
              className="font-display text-2xl leading-8 font-bold tracking-[-0.4px] text-ink sm:text-[26px]"
            >
              How HealLink Works
            </h2>
            <p className="mt-1 text-sm leading-5 text-ink-muted">
              From symptom triage to verified specialist consultation in four
              structured steps.
            </p>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS_STEPS.map((step) => {
              const Icon = step.icon
              return (
                <div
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
                </div>
              )
            })}
          </div>

          {/* AI Health Assistant Banner */}
          <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-2xl border border-brand/30 bg-brand-soft/45 p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand">
                <Sparkles className="size-3.5" aria-hidden="true" />
                HealLink AI Health Assistant
              </span>
              <h3 className="mt-2 font-display text-xl leading-7 font-bold tracking-[-0.3px] text-ink sm:text-2xl">
                Unsure which specialist fits your symptoms?
              </h3>
              <p className="mt-1.5 text-xs leading-5 text-ink-muted sm:text-sm">
                Describe your symptoms to receive structured department
                recommendations and matched specialists. AI triage does not
                replace professional medical diagnosis.
              </p>
            </div>

            <Link
              href="/ai-assistant"
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-brand px-5 text-xs font-semibold text-white transition-colors hover:bg-brand-strong dark:text-[#04201f]"
            >
              <Sparkles className="size-4" aria-hidden="true" />
              Start AI Triage
            </Link>
          </div>

          {/* Patient Testimonials */}
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {TESTIMONIALS.map((item) => (
              <blockquote
                key={item.author}
                className="flex flex-col justify-between rounded-xl border border-line bg-card p-6"
              >
                <p className="text-sm leading-6 text-ink">{item.quote}</p>
                <footer className="mt-4 text-xs font-medium text-ink-muted">
                  {item.author}
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <SiteFooter />
    </>
  )
}
