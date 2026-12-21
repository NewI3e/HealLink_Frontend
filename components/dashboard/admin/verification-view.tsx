"use client"

import * as React from "react"
import {
  AlertCircle,
  BadgeCheck,
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  LoaderCircle,
  Mail,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Stethoscope,
  XCircle,
} from "lucide-react"
import { toast } from "sonner"

import {
  ConfirmDialog,
  EmptyState,
  InfoRow,
  InitialsAvatar,
  Panel,
  StatCard,
  StatusBadge,
  buttonClass,
  inputClass,
} from "@/components/dashboard/ui"
import {
  adminApi,
  ApiError,
  type BackendDoctor,
  type DoctorVerificationPayload,
} from "@/lib/api"
import { formatDate, formatMoney } from "@/lib/dashboard-data"
import { cn } from "@/lib/utils"

type FilterId = "all" | "pending" | "approved" | "rejected" | "suspended"

const TABS: Array<{ id: FilterId; label: string }> = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
  { id: "suspended", label: "Suspended" },
]

function getDoctorName(doctor: BackendDoctor): string {
  if (typeof doctor.userId === "object" && doctor.userId?.name) {
    return doctor.userId.name
  }
  return doctor.clinic?.name || "Medical Specialist"
}

function getDoctorEmail(doctor: BackendDoctor): string {
  if (typeof doctor.userId === "object" && doctor.userId?.email) {
    return doctor.userId.email
  }
  return ""
}

function getDoctorPhone(doctor: BackendDoctor): string {
  if (typeof doctor.userId === "object" && doctor.userId?.phone) {
    return doctor.userId.phone
  }
  return doctor.clinic?.phone || ""
}

function getDoctorStatus(doctor: BackendDoctor): FilterId {
  if (doctor.isSuspended) return "suspended"
  if (doctor.verificationStatus === "APPROVED") return "approved"
  if (doctor.verificationStatus === "REJECTED") return "rejected"
  return "pending"
}

function getStatusLabel(doctor: BackendDoctor): string {
  if (doctor.isSuspended) return "Suspended"
  if (doctor.verificationStatus === "APPROVED") return "Approved"
  if (doctor.verificationStatus === "REJECTED") return "Rejected"
  return "Pending Review"
}

type ConfirmAction = {
  doctor: BackendDoctor
  title: string
  description: string
  confirmLabel: string
  tone: "primary" | "danger"
  payload: DoctorVerificationPayload
  successTitle: string
}

export function AdminVerificationView() {
  const [doctors, setDoctors] = React.useState<BackendDoctor[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = React.useState(0)

  const [tab, setTab] = React.useState<FilterId>("all")
  const [query, setQuery] = React.useState("")
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [confirmAction, setConfirmAction] =
    React.useState<ConfirmAction | null>(null)
  const [busy, setBusy] = React.useState(false)

  React.useEffect(() => {
    let active = true

    adminApi
      .doctors({ limit: 100 })
      .then((res) => {
        if (!active) return
        setDoctors(res.doctors)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load doctor applications."
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadNonce])

  const counts = {
    all: doctors.length,
    pending: doctors.filter((d) => getDoctorStatus(d) === "pending").length,
    approved: doctors.filter((d) => getDoctorStatus(d) === "approved").length,
    rejected: doctors.filter((d) => getDoctorStatus(d) === "rejected").length,
    suspended: doctors.filter((d) => getDoctorStatus(d) === "suspended").length,
  }

  const normalizedQuery = query.trim().toLowerCase()
  const filtered = doctors
    .filter((doctor) => tab === "all" || getDoctorStatus(doctor) === tab)
    .filter((doctor) => {
      if (!normalizedQuery) return true
      return [
        getDoctorName(doctor),
        getDoctorEmail(doctor),
        doctor.registrationNo,
        doctor.departmentName,
        doctor.specialty,
        doctor.clinic?.name ?? "",
        doctor.clinic?.city ?? "",
      ].some((value) => value.toLowerCase().includes(normalizedQuery))
    })
    .sort((a, b) => {
      const priority: Record<FilterId, number> = {
        pending: 0,
        suspended: 1,
        approved: 2,
        rejected: 3,
        all: 4,
      }
      const pDiff =
        priority[getDoctorStatus(a)] - priority[getDoctorStatus(b)]
      if (pDiff !== 0) return pDiff
      return (b.createdAt ?? "").localeCompare(a.createdAt ?? "")
    })

  const selected =
    filtered.find((item) => item._id === selectedId) ?? filtered[0] ?? null

  async function applyDecision(
    doctor: BackendDoctor,
    payload: DoctorVerificationPayload,
    successTitle: string
  ) {
    setBusy(true)
    try {
      const updated = await adminApi.updateDoctorVerification(
        doctor._id,
        payload
      )
      setDoctors((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      )
      toast.success(successTitle, {
        description: `${getDoctorName(updated)} is now ${getStatusLabel(updated)}.`,
      })
      setConfirmAction(null)
    } catch (err) {
      toast.error("Update failed", {
        description:
          err instanceof ApiError ? err.message : "Please try again.",
      })
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-line bg-card py-20">
        <LoaderCircle
          className="size-6 animate-spin text-brand"
          aria-hidden="true"
        />
        <p className="text-sm text-ink-muted">
          Loading specialist verification queue...
        </p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-line bg-card px-6 py-16 text-center">
        <AlertCircle className="size-7 text-danger" aria-hidden="true" />
        <p className="font-display text-base font-semibold text-ink">
          Unable to load verification queue
        </p>
        <p className="max-w-md text-xs text-ink-muted">{error}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true)
            setError(null)
            setReloadNonce((n) => n + 1)
          }}
          className={buttonClass("primary", "sm")}
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Retry
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          label="Pending Review"
          value={counts.pending}
          hint="Awaiting credential check"
          icon={Clock}
          tone="rating"
        />
        <StatCard
          label="Approved & Active"
          value={counts.approved}
          hint="Visible to patients"
          icon={BadgeCheck}
          tone="brand"
        />
        <StatCard
          label="Suspended"
          value={counts.suspended}
          hint="Paused from bookings"
          icon={Ban}
          tone="amber"
        />
        <StatCard
          label="Rejected"
          value={counts.rejected}
          hint="Needs valid documents"
          icon={XCircle}
          tone="terracotta"
        />
      </div>

      {/* Filter tabs + search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter applications by status"
          className="flex flex-wrap items-center gap-2"
        >
          {TABS.map((item) => {
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  "inline-flex h-[28px] cursor-pointer items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                  active
                    ? "bg-brand text-white dark:text-[#04201f]"
                    : "border border-line bg-card text-ink-muted hover:bg-surface hover:text-ink"
                )}
              >
                {item.label}
                <span>({counts[item.id]})</span>
              </button>
            )
          })}
        </div>

        <div className="relative w-full lg:w-[280px]">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search doctor, BMDC, clinic..."
            aria-label="Search doctor applications"
            className={cn(inputClass, "pl-9")}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-line bg-card">
          <EmptyState
            icon={ShieldCheck}
            title="No specialist applications found"
            description={
              doctors.length === 0
                ? "No specialists have submitted their Clinic & Specialty Profile yet."
                : "Try clearing your search or switching status tabs."
            }
            className="py-12"
          />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* Left: list */}
          <div className="overflow-hidden rounded-lg border border-line bg-card">
            <ul className="divide-y divide-line">
              {filtered.map((doctor) => {
                const name = getDoctorName(doctor)
                const isSelected = selected?._id === doctor._id
                return (
                  <li key={doctor._id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(doctor._id)}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors outline-none focus-visible:bg-surface",
                        isSelected
                          ? "bg-brand-soft/35"
                          : "hover:bg-surface/60"
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <InitialsAvatar name={name} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate font-display text-sm font-semibold text-ink">
                              {name}
                            </p>
                            {doctor.isVerified ? (
                              <BadgeCheck
                                className="size-4 shrink-0 text-brand"
                                aria-label="Verified badge"
                              />
                            ) : null}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-ink-muted">
                            {doctor.departmentName || doctor.specialty} ·{" "}
                            {doctor.registrationNo || "No BMDC"}
                          </p>
                        </div>
                      </div>

                      <StatusBadge status={getStatusLabel(doctor)} />
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>

          {/* Right: inspector panel */}
          {selected ? (
            <Panel
              title={getDoctorName(selected)}
              description={
                selected.qualifications ||
                selected.departmentName ||
                selected.specialty
              }
              icon={Stethoscope}
              action={<StatusBadge status={getStatusLabel(selected)} />}
            >
              <dl className="flex flex-col gap-3 text-xs">
                <InfoRow icon={Mail} label="Email">
                  {getDoctorEmail(selected) || "—"}
                </InfoRow>
                <InfoRow icon={Phone} label="Phone">
                  {getDoctorPhone(selected) || "—"}
                </InfoRow>
                <InfoRow icon={Building2} label="Clinic">
                  {[selected.clinic?.name, selected.clinic?.city]
                    .filter(Boolean)
                    .join(", ") || "—"}
                </InfoRow>
                <InfoRow icon={FileText} label="BMDC No.">
                  {selected.registrationNo || "—"}
                </InfoRow>
                <InfoRow icon={CheckCircle2} label="Base Fee">
                  {`${formatMoney(selected.baseFee)} · ${selected.experienceYears} yrs exp`}
                </InfoRow>
                {selected.createdAt ? (
                  <InfoRow icon={Clock} label="Submitted">
                    {formatDate(selected.createdAt.slice(0, 10), {
                      weekday: false,
                    })}
                  </InfoRow>
                ) : null}
              </dl>

              {selected.licenseDocUrl ? (
                <a
                  href={selected.licenseDocUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClass("outline", "sm", "mt-4 w-full")}
                >
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                  Inspect License Document
                </a>
              ) : (
                <p className="mt-4 rounded-md bg-surface px-3 py-2 text-xs text-ink-muted">
                  No license PDF uploaded yet.
                </p>
              )}

              <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    applyDecision(
                      selected,
                      { isVerified: !selected.isVerified },
                      selected.isVerified
                        ? "Verification badge removed"
                        : "Verification badge granted"
                    )
                  }
                  className={buttonClass("outline", "sm", "w-full")}
                >
                  <BadgeCheck className="size-3.5" aria-hidden="true" />
                  {selected.isVerified
                    ? "Remove Verified Badge"
                    : "Grant Verified Badge"}
                </button>

                <div className="grid grid-cols-2 gap-2">
                  {selected.verificationStatus !== "APPROVED" ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setConfirmAction({
                          doctor: selected,
                          title: "Approve this specialist?",
                          description:
                            "Approving marks the specialist as APPROVED and grants the verified badge.",
                          confirmLabel: "Approve & Verify",
                          tone: "primary",
                          payload: {
                            verificationStatus: "APPROVED",
                            isVerified: true,
                          },
                          successTitle: "License approved",
                        })
                      }
                      className={buttonClass("primary", "sm")}
                    >
                      Approve
                    </button>
                  ) : null}

                  {selected.verificationStatus !== "REJECTED" ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setConfirmAction({
                          doctor: selected,
                          title: "Reject this application?",
                          description:
                            "The specialist will be marked REJECTED and unverified.",
                          confirmLabel: "Reject",
                          tone: "danger",
                          payload: {
                            verificationStatus: "REJECTED",
                            isVerified: false,
                          },
                          successTitle: "Application rejected",
                        })
                      }
                      className={buttonClass("danger", "sm")}
                    >
                      Reject
                    </button>
                  ) : null}

                  {selected.isSuspended ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setConfirmAction({
                          doctor: selected,
                          title: "Reactivate this specialist?",
                          description:
                            "Reactivating allows this specialist to manage slots and appear in public searches.",
                          confirmLabel: "Reactivate",
                          tone: "primary",
                          payload: { isSuspended: false },
                          successTitle: "Specialist reactivated",
                        })
                      }
                      className={buttonClass("primary", "sm", "col-span-2")}
                    >
                      <RotateCcw className="size-3.5" aria-hidden="true" />
                      Reactivate Account
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setConfirmAction({
                          doctor: selected,
                          title: "Suspend this specialist?",
                          description:
                            "Suspending hides the specialist from public listings and blocks slot management.",
                          confirmLabel: "Suspend",
                          tone: "danger",
                          payload: { isSuspended: true },
                          successTitle: "Specialist suspended",
                        })
                      }
                      className={buttonClass("outline", "sm")}
                    >
                      <Ban className="size-3.5" aria-hidden="true" />
                      Suspend
                    </button>
                  )}
                </div>
              </div>
            </Panel>
          ) : null}
        </div>
      )}

      <ConfirmDialog
        open={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => {
          if (!confirmAction) return
          void applyDecision(
            confirmAction.doctor,
            confirmAction.payload,
            confirmAction.successTitle
          )
        }}
        title={confirmAction?.title ?? ""}
        description={confirmAction?.description ?? ""}
        confirmLabel={confirmAction?.confirmLabel ?? "Confirm"}
        tone={confirmAction?.tone ?? "primary"}
      />
    </div>
  )
}
