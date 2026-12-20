"use client"

import * as React from "react"
import { motion } from "motion/react"
import {
  AlertCircle,
  Award,
  BadgeCheck,
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Mail,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  Stethoscope,
  XCircle,
} from "lucide-react"
import { toast } from "sonner"

import { useDashboardStore } from "@/components/dashboard/dashboard-store"
import {
  DASH_EASE,
  EmptyState,
  FieldError,
  InitialsAvatar,
  InfoRow,
  Modal,
  Panel,
  StatCard,
  StatusBadge,
  buttonClass,
  inputClass,
  textareaClass,
} from "@/components/dashboard/ui"
import {
  formatDate,
  type VerificationRequest,
  type VerificationStatus,
} from "@/lib/dashboard-data"
import { cn } from "@/lib/utils"

type FilterId = "all" | "pending" | "approved" | "rejected" | "suspended"

const TABS: Array<{ id: FilterId; label: string }> = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
  { id: "suspended", label: "Suspended" },
]

function matchesTab(request: VerificationRequest, tab: FilterId) {
  if (tab === "all") return true
  return request.status.toLowerCase() === tab
}

const STATUS_PRIORITY: Record<VerificationStatus, number> = {
  Pending: 0,
  Suspended: 1,
  Approved: 2,
  Rejected: 3,
}

const STATUS_LABEL: Record<VerificationStatus, string> = {
  Pending: "Pending Review",
  Approved: "Approved",
  Rejected: "Rejected",
  Suspended: "Suspended",
}

/* -------------------------------------------------------------------------- */
/*  Review decision dialog                                                    */
/* -------------------------------------------------------------------------- */

type DecisionKind = "approve" | "reject" | "suspend" | "reactivate" | "reopen"

type DecisionConfig = {
  title: string
  description: string
  noteLabel: string
  noteRequired: boolean
  placeholder: string
  confirmLabel: string
  tone: "primary" | "danger"
  nextStatus: VerificationStatus
}

const DECISIONS: Record<DecisionKind, DecisionConfig> = {
  approve: {
    title: "Approve this specialist?",
    description:
      "Approving publishes the specialist on HealLink so patients can book in-person and online consultations.",
    noteLabel: "Approval note",
    noteRequired: false,
    placeholder: "e.g. BMDC registration and board certificate verified.",
    confirmLabel: "Approve & publish",
    tone: "primary",
    nextStatus: "Approved",
  },
  reject: {
    title: "Reject this application?",
    description:
      "The applicant will be told why their credentials were not accepted. The reason is kept on the verification record.",
    noteLabel: "Reason for rejection",
    noteRequired: true,
    placeholder:
      "e.g. BMDC certificate is expired or unreadable. Re-apply with a valid copy.",
    confirmLabel: "Reject application",
    tone: "danger",
    nextStatus: "Rejected",
  },
  suspend: {
    title: "Suspend this specialist?",
    description:
      "Suspending hides the specialist from patients and pauses new bookings until the account is reactivated.",
    noteLabel: "Reason for suspension",
    noteRequired: true,
    placeholder:
      "e.g. Suspended pending a phone review after repeated missed consultations.",
    confirmLabel: "Suspend specialist",
    tone: "danger",
    nextStatus: "Suspended",
  },
  reactivate: {
    title: "Reactivate this specialist?",
    description:
      "Reactivating restores the specialist to Approved so patients can book them again.",
    noteLabel: "Reactivation note",
    noteRequired: false,
    placeholder: "e.g. Phone review completed. Account returned to active status.",
    confirmLabel: "Reactivate specialist",
    tone: "primary",
    nextStatus: "Approved",
  },
  reopen: {
    title: "Reopen this application?",
    description:
      "The application moves back to Pending review so the credentials can be assessed again.",
    noteLabel: "Reopen note",
    noteRequired: false,
    placeholder: "e.g. Applicant submitted a clear, valid BMDC certificate.",
    confirmLabel: "Move to pending review",
    tone: "primary",
    nextStatus: "Pending",
  },
}

function DecisionForm({
  request,
  kind,
  onClose,
}: {
  request: VerificationRequest
  kind: DecisionKind
  onClose: () => void
}) {
  const { setVerificationStatus } = useDashboardStore()
  const [note, setNote] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)
  const config = DECISIONS[kind]

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmed = note.trim()

    if (config.noteRequired && trimmed.length < 4) {
      setError(
        "Add a short reason (at least 4 characters) so this decision is auditable."
      )
      return
    }

    setVerificationStatus(request.id, config.nextStatus, trimmed || undefined)

    const doneMessages: Record<DecisionKind, string> = {
      approve: `${request.name} is approved and live for patients.`,
      reject: `${request.name}'s application was rejected and the reason saved.`,
      suspend: `${request.name} is suspended and hidden from patients.`,
      reactivate: `${request.name} is reactivated and bookable again.`,
      reopen: `${request.name}'s application is back in the pending queue.`,
    }

    toast.success(doneMessages[kind], {
      description:
        kind === "reject" || kind === "suspend"
          ? "The decision note has been added to the audit record."
          : "The verification queue and counters are up to date.",
    })
    onClose()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex items-start gap-3 rounded-lg border border-line bg-surface px-3.5 py-3">
        <InitialsAvatar name={request.name} className="size-11 text-xs" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm leading-5 font-semibold text-ink">
            {request.name}
          </p>
          <p className="truncate text-xs leading-4 text-ink-muted">
            {request.specialty} · <span className="font-mono">{request.licenseNo}</span>
          </p>
        </div>
        <StatusBadge status={STATUS_LABEL[request.status]} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="decision-note"
          className="text-xs leading-4 font-semibold tracking-[0.2px] text-ink"
        >
          {config.noteLabel}{" "}
          <span className="font-normal text-ink-muted">
            {config.noteRequired ? "(required)" : "(optional)"}
          </span>
        </label>
        <textarea
          id="decision-note"
          rows={3}
          maxLength={280}
          value={note}
          onChange={(event) => {
            setNote(event.target.value)
            if (error) setError(null)
          }}
          placeholder={config.placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "decision-note-error" : undefined}
          className={textareaClass}
        />
        {error ? (
          <FieldError id="decision-note-error">{error}</FieldError>
        ) : null}
        <p className="text-right text-[11px] leading-4 text-ink-muted/75">
          {note.length}/280
        </p>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onClose}
          className={buttonClass("outline")}
        >
          Cancel
        </button>
        <button
          type="submit"
          className={buttonClass(config.tone === "danger" ? "danger" : "primary")}
        >
          {config.tone === "danger" ? (
            <XCircle className="size-4" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="size-4" aria-hidden="true" />
          )}
          {config.confirmLabel}
        </button>
      </div>
    </form>
  )
}

/* -------------------------------------------------------------------------- */
/*  Detail panel                                                              */
/* -------------------------------------------------------------------------- */

function RequestDetail({
  request,
  onDecision,
}: {
  request: VerificationRequest
  onDecision: (kind: DecisionKind) => void
}) {
  return (
    <Panel>
      <div className="flex flex-wrap items-start gap-4">
        <InitialsAvatar name={request.name} className="size-12 text-sm" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg leading-6 font-semibold tracking-[-0.1px] text-ink">
              {request.name}
            </h2>
            <StatusBadge status={STATUS_LABEL[request.status]} />
          </div>
          <p className="mt-0.5 text-[13px] leading-5 text-ink-muted">
            {request.specialty} · {request.department}
          </p>
          <p className="mt-0.5 text-[11px] leading-4 text-ink-muted/80">
            <span className="font-mono">{request.id}</span> · submitted{" "}
            {formatDate(request.submittedOn)}
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-x-5 gap-y-4 rounded-lg border border-line bg-surface p-4 sm:grid-cols-2">
        <InfoRow icon={Stethoscope} label="Specialty">
          {request.specialty}
        </InfoRow>
        <InfoRow icon={Award} label="BMDC / license number">
          <span className="font-mono text-[13px]">{request.licenseNo}</span>
        </InfoRow>
        <InfoRow icon={Building2} label="Hospital">
          {request.hospital}, {request.city}
        </InfoRow>
        <InfoRow icon={BadgeCheck} label="Experience">
          {request.experienceYears} years in practice
        </InfoRow>
        <InfoRow icon={Mail} label="Email">
          <span className="break-all">{request.email}</span>
        </InfoRow>
        <InfoRow icon={Phone} label="Phone">
          {request.phone}
        </InfoRow>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section className="rounded-lg border border-line bg-card p-4">
          <h3 className="flex items-center gap-2 text-xs leading-4 font-semibold tracking-[0.2px] text-ink">
            <ShieldCheck className="size-4 shrink-0 text-brand" aria-hidden="true" />
            Applicant statement
          </h3>
          <p className="mt-2 text-sm leading-[21px] text-ink-muted">
            {request.statement}
          </p>
        </section>

        <section className="rounded-lg border border-line bg-card p-4">
          <h3 className="flex items-center gap-2 text-xs leading-4 font-semibold tracking-[0.2px] text-ink">
            <FileText className="size-4 shrink-0 text-brand" aria-hidden="true" />
            Uploaded documents
          </h3>
          <ul className="mt-3 flex flex-col gap-2">
            {request.documents.map((document) => (
              <li
                key={document.label}
                className="flex items-center gap-3 rounded-md border border-line bg-surface px-3 py-2.5"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-card text-brand ring-1 ring-line">
                  <FileText className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] leading-4 font-semibold text-ink">
                    {document.label}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-4 text-ink-muted">
                    {document.kind} · {document.size}
                  </span>
                </span>
                <span className="shrink-0 rounded-full border border-line bg-card px-2 py-0.5 text-[10.5px] leading-4 font-semibold text-ink-muted">
                  On file
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] leading-4 text-ink-muted/80">
            Document previews open automatically once verification storage is
            connected to the backend.
          </p>
        </section>
      </div>

      {request.status !== "Pending" ? (
        <div
          className={cn(
            "mt-4 flex items-start gap-3 rounded-lg border p-4",
            request.status === "Approved"
              ? "border-line bg-[#dcfce7]/60 dark:bg-emerald-950/30"
              : "border-line bg-[#fbf5f0] dark:bg-surface"
          )}
        >
          <span
            className={cn(
              "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md",
              request.status === "Approved"
                ? "bg-[#dcfce7] text-[#14532d] dark:bg-emerald-950/60 dark:text-emerald-200"
                : "bg-[#f6e7dd] text-terracotta"
            )}
          >
            {request.status === "Approved" ? (
              <BadgeCheck className="size-4" aria-hidden="true" />
            ) : (
              <AlertCircle className="size-4" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-[13px] leading-5 font-semibold text-ink">
              {request.status === "Approved"
                ? "Approved by admin review"
                : request.status === "Suspended"
                  ? "Suspended by admin review"
                  : "Rejected during verification"}
              {request.reviewedOn ? (
                <span className="font-normal text-ink-muted">
                  {" "}
                  · {formatDate(request.reviewedOn)}
                </span>
              ) : null}
            </p>
            <p className="mt-1 text-[13px] leading-5 text-ink-muted">
              {request.reviewNote ??
                "No note was recorded for this decision."}
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-line bg-[#fef3c7]/70 px-4 py-3 dark:bg-amber-950/30">
          <Clock
            className="mt-0.5 size-4 shrink-0 text-[#78350f] dark:text-amber-200"
            aria-hidden="true"
          />
          <p className="text-[13px] leading-5 text-ink">
            <span className="font-semibold">Waiting for review.</span> Check
            the BMDC register and confirm the uploaded certificates match the
            applicant&apos;s name and license number before deciding.
          </p>
        </div>
      )}

      <div className="mt-5 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md text-xs leading-4 text-ink-muted">
          Decisions apply to this browser session while the verification queue
          runs on demo data.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {request.status === "Pending" ? (
            <>
              <button
                type="button"
                onClick={() => onDecision("reject")}
                className={buttonClass("danger", "md")}
              >
                <XCircle className="size-4" aria-hidden="true" />
                Reject application
              </button>
              <button
                type="button"
                onClick={() => onDecision("approve")}
                className={buttonClass("primary", "md")}
              >
                <BadgeCheck className="size-4" aria-hidden="true" />
                Approve specialist
              </button>
            </>
          ) : null}

          {request.status === "Approved" ? (
            <button
              type="button"
              onClick={() => onDecision("suspend")}
              className={buttonClass("danger", "md")}
            >
              <Ban className="size-4" aria-hidden="true" />
              Suspend specialist
            </button>
          ) : null}

          {request.status === "Suspended" ? (
            <button
              type="button"
              onClick={() => onDecision("reactivate")}
              className={buttonClass("primary", "md")}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Reactivate specialist
            </button>
          ) : null}

          {request.status === "Rejected" ? (
            <button
              type="button"
              onClick={() => onDecision("reopen")}
              className={buttonClass("outline", "md")}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Reopen for review
            </button>
          ) : null}
        </div>
      </div>
    </Panel>
  )
}

/* -------------------------------------------------------------------------- */
/*  Verification console                                                      */
/* -------------------------------------------------------------------------- */

export function AdminVerificationView() {
  const { verifications } = useDashboardStore()
  const [tab, setTab] = React.useState<FilterId>("all")
  const [query, setQuery] = React.useState("")
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [decision, setDecision] = React.useState<{
    request: VerificationRequest
    kind: DecisionKind
  } | null>(null)

  const pendingCount = verifications.filter(
    (request) => request.status === "Pending"
  ).length
  const approvedCount = verifications.filter(
    (request) => request.status === "Approved"
  ).length
  const suspendedCount = verifications.filter(
    (request) => request.status === "Suspended"
  ).length
  const rejectedCount = verifications.filter(
    (request) => request.status === "Rejected"
  ).length

  const normalizedQuery = query.trim().toLowerCase()
  const filtered = verifications.filter((request) => {
    if (!matchesTab(request, tab)) return false
    if (!normalizedQuery) return true

    return [
      request.id,
      request.name,
      request.specialty,
      request.department,
      request.licenseNo,
      request.hospital,
      request.city,
    ].some((value) => value.toLowerCase().includes(normalizedQuery))
  })

  const sorted = [...filtered].sort(
    (a, b) =>
      STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status] ||
      b.submittedOn.localeCompare(a.submittedOn)
  )
  const selected =
    sorted.find((request) => request.id === selectedId) ?? sorted[0] ?? null

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          label="Pending review"
          value={pendingCount}
          hint={
            pendingCount > 0
              ? "Oldest application has waited 4 days"
              : "Every application has been reviewed"
          }
          icon={Clock}
          tone="rating"
          delay={0.05}
        />
        <StatCard
          label="Approved specialists"
          value={approvedCount}
          hint="Live and bookable on HealLink"
          icon={BadgeCheck}
          tone="emerald"
          delay={0.1}
        />
        <StatCard
          label="Suspended"
          value={suspendedCount}
          hint="Hidden from patients until reactivated"
          icon={Ban}
          tone="brand"
          delay={0.15}
        />
        <StatCard
          label="Rejected applications"
          value={rejectedCount}
          hint="Kept on file with review notes"
          icon={XCircle}
          tone="terracotta"
          delay={0.2}
        />
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter applications by status"
          className="flex w-fit max-w-full flex-wrap items-center gap-2"
        >
          {TABS.map((item) => {
            const active = tab === item.id
            const count = verifications.filter((request) =>
              matchesTab(request, item.id)
            ).length

            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  "inline-flex h-[26px] cursor-pointer items-center justify-center gap-1 rounded-full px-3 text-[11px] leading-4 font-semibold tracking-[0.2px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                  active
                    ? "bg-brand text-white dark:text-[#04201f]"
                    : "border border-line bg-card text-ink-muted hover:bg-surface hover:text-ink"
                )}
              >
                {item.label} ({count})
              </button>
            )
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted/70"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, license, hospital…"
            aria-label="Search verification applications"
            className={cn(inputClass, "pl-9")}
          />
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <div className="overflow-hidden rounded-lg border border-line bg-card">
          {sorted.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No applications match"
              description="Try a different status tab or clear the search to see other applications."
              action={
                tab !== "all" || query ? (
                  <button
                    type="button"
                    onClick={() => {
                      setTab("all")
                      setQuery("")
                    }}
                    className={buttonClass("outline", "sm")}
                  >
                    Clear filters
                  </button>
                ) : undefined
              }
              className="py-10"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-left">
                <thead>
                  <tr className="h-[41px] border-b border-line bg-surface">
                    <th
                      scope="col"
                      className="w-[220px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                    >
                      Applicant
                    </th>
                    <th
                      scope="col"
                      className="px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                    >
                      Department &amp; Clinic
                    </th>
                    <th
                      scope="col"
                      className="w-[150px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                    >
                      License ID
                    </th>
                    <th
                      scope="col"
                      className="w-[150px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                    >
                      Status
                    </th>
                    <th
                      scope="col"
                      className="w-[230px] px-4 text-right text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                    >
                      Decision
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((request) => {
                    const isSelected = selected?.id === request.id

                    return (
                      <tr
                        key={request.id}
                        onClick={() => setSelectedId(request.id)}
                        className={cn(
                          "cursor-pointer border-b border-line transition-colors last:border-b-0",
                          isSelected
                            ? "bg-brand-soft/25"
                            : "hover:bg-surface/60"
                        )}
                      >
                        <td className="px-4 py-3.5 align-middle">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation()
                              setSelectedId(request.id)
                            }}
                            className="block max-w-full cursor-pointer truncate text-left text-sm leading-[21px] font-medium text-ink transition-colors outline-none hover:text-brand focus-visible:text-brand focus-visible:underline"
                          >
                            {request.name}
                          </button>
                          <p className="truncate text-xs leading-[18px] tracking-[0.1px] text-ink-muted">
                            {request.email}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 align-middle text-sm leading-[21px] text-ink-muted">
                          {request.department} · {request.hospital}
                        </td>
                        <td className="px-4 py-3.5 align-middle font-mono text-[13px] leading-[18px] text-ink">
                          {request.licenseNo}
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <StatusBadge
                            status={STATUS_LABEL[request.status]}
                            className="max-w-full"
                          />
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {request.status === "Pending" ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDecision({ request, kind: "approve" })
                                  }
                                  className={buttonClass(
                                    "primary",
                                    "sm",
                                    "h-[26px] px-3 text-[11px] tracking-[0.3px]"
                                  )}
                                >
                                  Approve License
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDecision({ request, kind: "reject" })
                                  }
                                  className={buttonClass(
                                    "danger",
                                    "sm",
                                    "h-7 px-3 text-[11px] tracking-[0.3px]"
                                  )}
                                >
                                  Reject
                                </button>
                              </>
                            ) : request.status === "Approved" ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setDecision({ request, kind: "suspend" })
                                }
                                className={buttonClass(
                                  "outline",
                                  "sm",
                                  "h-7 px-3 text-[11px] tracking-[0.3px]"
                                )}
                              >
                                Suspend
                              </button>
                            ) : request.status === "Suspended" ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setDecision({ request, kind: "reactivate" })
                                }
                                className={buttonClass(
                                  "primary",
                                  "sm",
                                  "h-[26px] px-3 text-[11px] tracking-[0.3px]"
                                )}
                              >
                                Reactivate
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setDecision({ request, kind: "reopen" })
                                }
                                className={buttonClass(
                                  "outline",
                                  "sm",
                                  "h-7 px-3 text-[11px] tracking-[0.3px]"
                                )}
                              >
                                Reopen
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {selected ? (
          <motion.div
            key={selected.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: DASH_EASE }}
            className="min-w-0"
          >
            <RequestDetail
              request={selected}
              onDecision={(kind) => setDecision({ request: selected, kind })}
            />
          </motion.div>
        ) : null}
      </div>

      <p className="flex items-start gap-2 rounded-lg border border-line bg-card px-4 py-3 text-xs leading-[18px] text-ink-muted">
        <AlertCircle
          className="mt-0.5 size-4 shrink-0 text-terracotta"
          aria-hidden="true"
        />
        <span>
          Suspended or rejected specialists are hidden from patients
          immediately. Approval decisions are recorded with the reviewer note
          and date so every credential check stays auditable.
        </span>
      </p>

      <Modal
        open={decision !== null}
        onClose={() => setDecision(null)}
        title={decision ? DECISIONS[decision.kind].title : ""}
        description={decision ? DECISIONS[decision.kind].description : undefined}
        size="md"
      >
        {decision ? (
          <DecisionForm
            key={`${decision.request.id}-${decision.kind}`}
            request={decision.request}
            kind={decision.kind}
            onClose={() => setDecision(null)}
          />
        ) : null}
      </Modal>
    </div>
  )
}
