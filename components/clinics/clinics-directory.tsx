"use client"

import * as React from "react"
import Link from "next/link"
import {
  Activity,
  AlertCircle,
  Baby,
  Bone,
  Brain,
  Building2,
  Eye,
  HeartPulse,
  RefreshCw,
  Search,
  SearchX,
  Smile,
  Sparkles,
  Stethoscope,
  UserRound,
  type LucideIcon,
} from "lucide-react"

import {
  ApiError,
  departmentApi,
  doctorApi,
  type BackendDepartment,
  type BackendDoctor,
} from "@/lib/api"
import { cn } from "@/lib/utils"

type PartnerClinic = {
  name: string
  city: string
  address: string
  specialties: string[]
  specialistCount: number
  verified: boolean
}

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

function getDoctorDepartmentId(doctor: BackendDoctor): string {
  if (typeof doctor.departmentId === "object" && doctor.departmentId) {
    return doctor.departmentId._id
  }
  return typeof doctor.departmentId === "string" ? doctor.departmentId : ""
}

function buildPartnerClinics(doctors: BackendDoctor[]): PartnerClinic[] {
  const map = new Map<string, PartnerClinic>()

  for (const doctor of doctors) {
    const rawName = doctor.clinic?.name?.trim()
    if (!rawName) continue

    const key = rawName.toLowerCase()
    const existing = map.get(key)
    const isVerified = Boolean(
      doctor.isVerified || doctor.verificationStatus === "APPROVED"
    )
    const specialty = doctor.departmentName?.trim() || doctor.specialty?.trim()

    if (!existing) {
      map.set(key, {
        name: rawName,
        city: doctor.clinic?.city?.trim() || "",
        address: doctor.clinic?.address?.trim() || "",
        specialties: specialty ? [specialty] : [],
        specialistCount: 1,
        verified: isVerified,
      })
    } else {
      existing.specialistCount += 1
      if (isVerified) existing.verified = true
      if (!existing.city && doctor.clinic?.city?.trim()) {
        existing.city = doctor.clinic.city.trim()
      }
      if (!existing.address && doctor.clinic?.address?.trim()) {
        existing.address = doctor.clinic.address.trim()
      }
      if (specialty && !existing.specialties.includes(specialty)) {
        existing.specialties.push(specialty)
      }
    }
  }

  return Array.from(map.values()).sort(
    (a, b) =>
      b.specialistCount - a.specialistCount || a.name.localeCompare(b.name)
  )
}

function DepartmentCardSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-line bg-card p-5">
      <div className="flex items-start gap-3.5">
        <div className="size-10 shrink-0 rounded-lg bg-surface" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="h-5 w-32 rounded bg-surface" />
            <div className="h-5 w-20 rounded-full bg-surface" />
          </div>
          <div className="mt-2.5 h-3.5 w-full rounded bg-surface" />
          <div className="mt-1.5 h-3.5 w-4/5 rounded bg-surface" />
        </div>
      </div>
    </div>
  )
}

export function ClinicsDirectory() {
  const [departments, setDepartments] = React.useState<BackendDepartment[]>([])
  const [doctors, setDoctors] = React.useState<BackendDoctor[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [query, setQuery] = React.useState("")
  const [reloadNonce, setReloadNonce] = React.useState(0)

  React.useEffect(() => {
    let active = true

    Promise.all([
      departmentApi.list(),
      doctorApi.listPaginated({ limit: 100, isSuspended: false }),
    ])
      .then(([deptList, doctorPage]) => {
        if (!active) return
        setDepartments(deptList.filter((dept) => dept.isActive !== false))
        setDoctors(doctorPage.doctors)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load departments and partner clinics right now."
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadNonce])

  const doctorCountByDeptId = React.useMemo(() => {
    const counts = new Map<string, number>()
    for (const doctor of doctors) {
      const deptId = getDoctorDepartmentId(doctor)
      if (!deptId) continue
      counts.set(deptId, (counts.get(deptId) ?? 0) + 1)
    }
    return counts
  }, [doctors])

  const partnerClinics = React.useMemo(
    () => buildPartnerClinics(doctors),
    [doctors]
  )

  const normalizedQuery = query.trim().toLowerCase()

  const filteredDepartments = React.useMemo(() => {
    if (!normalizedQuery) return departments
    return departments.filter((dept) => {
      const haystack = `${dept.name} ${dept.description ?? ""} ${dept.departmentCode}`.toLowerCase()
      return haystack.includes(normalizedQuery)
    })
  }, [departments, normalizedQuery])

  const filteredClinics = React.useMemo(() => {
    if (!normalizedQuery) return partnerClinics
    return partnerClinics.filter((clinic) => {
      const haystack = `${clinic.name} ${clinic.city} ${clinic.address} ${clinic.specialties.join(" ")}`.toLowerCase()
      return haystack.includes(normalizedQuery)
    })
  }, [partnerClinics, normalizedQuery])

  return (
    <main className="min-h-[calc(100svh-64px)] overflow-x-hidden bg-page py-8 sm:py-10">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Page header + live search */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-md bg-brand-soft px-2.5 py-1 text-[11px] leading-4 font-semibold tracking-[0.2px] text-brand">
              Medical Specialties &amp; Partner Clinics
            </span>
            <h1 className="mt-2.5 font-display text-[28px] leading-[34px] font-bold tracking-[-0.5px] text-ink sm:text-[32px] sm:leading-[38px]">
              Clinics &amp; Departments
            </h1>
            <p className="mt-1.5 text-sm leading-5 text-ink-muted">
              Browse all {departments.length || 12} clinical departments and
              verified partner diagnostic centers to connect with
              board-certified specialists.
            </p>
          </div>

          <div className="relative w-full sm:w-[290px] shrink-0">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter department or clinic..."
              aria-label="Filter department or clinic"
              className="h-10 w-full rounded-lg border border-line bg-card pr-3 pl-9 text-sm text-ink placeholder:text-ink-muted/70 outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </div>
        </div>

        {error ? (
          <div className="mt-7 flex flex-col items-center justify-center rounded-xl border border-line bg-card px-6 py-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-danger/10 text-danger">
              <AlertCircle className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-3 font-display text-base font-bold text-ink">
              Couldn&apos;t load clinics &amp; departments
            </h2>
            <p className="mt-1 max-w-md text-sm text-ink-muted">{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true)
                setError(null)
                setReloadNonce((n) => n + 1)
              }}
              className="mt-4 inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-strong dark:text-[#04201f]"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Try Again
            </button>
          </div>
        ) : (
          <>
            {/* All Medical Departments */}
            <section
              aria-labelledby="departments-heading"
              className="mt-7 rounded-2xl border border-line bg-surface/40 p-4 sm:mt-8 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="departments-heading"
                  className="font-display text-lg leading-6 font-bold tracking-[-0.2px] text-ink"
                >
                  All Medical Departments
                </h2>
                <span className="text-xs leading-4 font-medium text-ink-muted tabular-nums">
                  {filteredDepartments.length}{" "}
                  {filteredDepartments.length === 1
                    ? "Specialty"
                    : "Specialties"}
                </span>
              </div>

              {loading ? (
                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 6 }, (_, index) => (
                    <DepartmentCardSkeleton key={index} />
                  ))}
                </div>
              ) : filteredDepartments.length === 0 ? (
                <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-line bg-card px-6 py-10 text-center">
                  <SearchX
                    className="size-7 text-ink-muted"
                    aria-hidden="true"
                  />
                  <p className="mt-2.5 text-sm font-semibold text-ink">
                    No departments match &ldquo;{query.trim()}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="mt-3 text-xs font-semibold text-brand hover:underline"
                  >
                    Clear filter
                  </button>
                </div>
              ) : (
                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredDepartments.map((department) => {
                    const Icon = getDepartmentIcon(department)
                    const count = doctorCountByDeptId.get(department._id) ?? 0

                    return (
                      <Link
                        key={department._id}
                        href={`/specialists?departmentId=${encodeURIComponent(department._id)}`}
                        className="group flex min-w-0 items-start gap-3 rounded-xl border border-line bg-card p-4 transition-all outline-none hover:border-brand/45 hover:shadow-[0_12px_30px_-18px_rgba(0,119,122,0.35)] focus-visible:ring-2 focus-visible:ring-brand/40 sm:gap-3.5 sm:p-5"
                      >
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand transition-colors group-hover:bg-brand group-hover:text-white dark:group-hover:text-[#04201f]">
                          <Icon className="size-5" aria-hidden="true" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-1.5 sm:gap-2">
                            <h3 className="min-w-0 font-display text-[15px] leading-5 font-bold tracking-[-0.15px] text-ink group-hover:text-brand">
                              {department.name}
                            </h3>
                            <span className="inline-flex h-[22px] shrink-0 items-center rounded-full border border-line bg-surface px-2.5 text-[11px] leading-4 font-semibold text-ink-muted tabular-nums">
                              {count} {count === 1 ? "Doctor" : "Doctors"}
                            </span>
                          </div>
                          <p className="mt-1.5 line-clamp-3 text-xs leading-[18px] text-ink-muted">
                            {department.description?.trim() ||
                              `Connect with board-certified ${department.name.toLowerCase()} specialists for in-person or video consultations.`}
                          </p>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              )}
            </section>

            {/* Partner Clinics & Diagnostic Centers */}
            <section
              aria-labelledby="clinics-heading"
              className="mt-8 min-w-0 sm:mt-9"
            >
              <div>
                <h2
                  id="clinics-heading"
                  className="font-display text-lg leading-6 font-bold tracking-[-0.2px] text-ink"
                >
                  Partner Clinics &amp; Diagnostic Centers
                </h2>
                <p className="mt-1 text-xs leading-[18px] text-ink-muted">
                  Verified in-person facilities integrated with HealLink slot
                  scheduling.
                </p>
              </div>

              {loading ? (
                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 3 }, (_, index) => (
                    <div
                      key={index}
                      className="h-[140px] animate-pulse rounded-xl border border-line bg-card p-5"
                    />
                  ))}
                </div>
              ) : filteredClinics.length === 0 ? (
                <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-line bg-card px-6 py-10 text-center">
                  <Building2
                    className="size-7 text-ink-muted"
                    aria-hidden="true"
                  />
                  <p className="mt-2.5 text-sm font-semibold text-ink">
                    {normalizedQuery
                      ? `No partner clinics match "${query.trim()}"`
                      : "No partner clinics listed yet"}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Browse all specialists directly to book an online or
                    in-person visit.
                  </p>
                  <Link
                    href="/specialists"
                    className="mt-3 inline-flex h-9 items-center rounded-lg bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-strong dark:text-[#04201f]"
                  >
                    Browse All Specialists
                  </Link>
                </div>
              ) : (
                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredClinics.map((clinic) => {
                    const locationPart = [clinic.address, clinic.city]
                      .filter(Boolean)
                      .join(", ")
                    const specialtyPart = clinic.specialties
                      .slice(0, 2)
                      .join(" & ")
                    const subtitle = [locationPart, specialtyPart]
                      .filter(Boolean)
                      .join(" · ")

                    return (
                      <article
                        key={clinic.name}
                        className={cn(
                          "flex w-full min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-line bg-card p-4 transition-colors hover:border-brand/40 sm:p-5"
                        )}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-start justify-between gap-1.5 sm:gap-2">
                            <h3 className="min-w-0 break-words font-display text-[15px] leading-5 font-bold tracking-[-0.15px] text-ink">
                              {clinic.name}
                            </h3>
                            {clinic.verified ? (
                              <span className="inline-flex h-[22px] shrink-0 items-center rounded-full bg-[#dcfce7] px-2.5 text-[11px] leading-4 font-semibold tracking-[0.2px] text-[#14532d] dark:bg-emerald-950/70 dark:text-emerald-300">
                                Verified
                              </span>
                            ) : (
                              <span className="inline-flex h-[22px] shrink-0 items-center rounded-full bg-surface px-2.5 text-[11px] leading-4 font-semibold text-ink-muted">
                                Partner
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 line-clamp-2 break-words text-xs leading-[18px] text-ink-muted">
                            {subtitle || "In-person consultations available"}
                          </p>
                        </div>

                        <Link
                          href={`/specialists?search=${encodeURIComponent(clinic.name)}`}
                          className="mt-4 inline-flex min-h-9 w-full items-center justify-center rounded-lg border border-line bg-page px-4 py-2 text-center text-xs font-semibold text-ink transition-colors outline-none hover:border-brand/45 hover:bg-brand-soft/40 hover:text-brand focus-visible:ring-2 focus-visible:ring-brand/40"
                        >
                          View {clinic.specialistCount}{" "}
                          {clinic.specialistCount === 1
                            ? "Specialist"
                            : "Specialists"}
                        </Link>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  )
}
