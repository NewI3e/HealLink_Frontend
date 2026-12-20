"use client"

import * as React from "react"
import { motion } from "motion/react"
import {
  AlertCircle,
  Ban,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Stethoscope,
  Trash2,
  UserCheck,
  UserRoundX,
  UsersRound,
} from "lucide-react"
import { toast } from "sonner"

import { useAuth, type AuthUser } from "@/components/auth-provider"
import {
  ConfirmDialog,
  DASH_EASE,
  EmptyState,
  InitialsAvatar,
  PageHeader,
  Panel,
  StatCard,
  StatusBadge,
  buttonClass,
} from "@/components/dashboard/ui"
import {
  ApiError,
  userApi,
  type BackendUser,
  type BackendUserRole,
  type BackendUserStatus,
} from "@/lib/api"
import { formatDate } from "@/lib/dashboard-data"
import { cn } from "@/lib/utils"

const ROLE_LABEL: Record<BackendUserRole, string> = {
  USER: "Patient",
  OPERATOR: "Specialist",
  ADMIN: "Admin",
}

const ROLE_OPTIONS: BackendUserRole[] = ["USER", "OPERATOR", "ADMIN"]

type RoleFilter = "all" | BackendUserRole
type StatusFilter = "all" | BackendUserStatus

type AccountAction =
  | { type: "suspend"; account: BackendUser }
  | { type: "reactivate"; account: BackendUser }
  | { type: "delete"; account: BackendUser }

function isSelfAccount(account: BackendUser, user: AuthUser | null) {
  if (!user) return false
  if (user.id && account._id === user.id) return true
  return (
    !!user.email && account.email.toLowerCase() === user.email.toLowerCase()
  )
}

function formatJoined(createdAt?: string) {
  if (!createdAt) return "—"

  const iso = createdAt.slice(0, 10)

  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "—"

  return formatDate(iso)
}

const SELECT_CLASS =
  "h-10 cursor-pointer rounded-xl border border-line/70 bg-white px-3 text-[13px] leading-5 font-semibold text-ink transition-[border-color,box-shadow] outline-none hover:border-ink-muted/40 focus:border-brand focus:ring-2 focus:ring-brand/15"

export function AdminUsersView() {
  const { user } = useAuth()
  const [users, setUsers] = React.useState<BackendUser[] | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [reloadKey, setReloadKey] = React.useState(0)
  const [query, setQuery] = React.useState("")
  const [roleFilter, setRoleFilter] = React.useState<RoleFilter>("all")
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all")
  const [pendingRoleId, setPendingRoleId] = React.useState<string | null>(null)
  const [actionTarget, setActionTarget] = React.useState<AccountAction | null>(
    null
  )
  const [busy, setBusy] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false

    userApi
      .list()
      .then((list) => {
        if (cancelled) return
        setUsers(list)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setError(
          cause instanceof ApiError
            ? cause.message
            : "We couldn't load users from the HealLink server. Please try again."
        )
      })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const loading = users === null && !error

  function reload() {
    setUsers(null)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  const accounts = users ?? []
  const total = accounts.length
  const activeCount = accounts.filter(
    (account) => account.status === "ACTIVE"
  ).length
  const suspendedCount = accounts.filter(
    (account) => account.status === "SUSPENDED"
  ).length
  const specialistCount = accounts.filter(
    (account) => account.role === "OPERATOR"
  ).length
  const patientCount = accounts.filter(
    (account) => account.role === "USER"
  ).length
  const adminCount = accounts.filter(
    (account) => account.role === "ADMIN"
  ).length

  const normalizedQuery = query.trim().toLowerCase()
  const filtered = accounts.filter((account) => {
    if (roleFilter !== "all" && account.role !== roleFilter) return false
    if (statusFilter !== "all" && account.status !== statusFilter) return false
    if (!normalizedQuery) return true

    return [
      account.name,
      account.email,
      account.phone ?? "",
      ROLE_LABEL[account.role],
      account._id,
    ].some((value) => value.toLowerCase().includes(normalizedQuery))
  })

  const hasFilters =
    normalizedQuery.length > 0 || roleFilter !== "all" || statusFilter !== "all"

  function clearFilters() {
    setQuery("")
    setRoleFilter("all")
    setStatusFilter("all")
  }

  async function handleRoleChange(
    account: BackendUser,
    nextRole: BackendUserRole
  ) {
    if (nextRole === account.role) return

    setPendingRoleId(account._id)

    try {
      const updated = await userApi.update(account._id, { role: nextRole })
      setUsers((prev) =>
        prev
          ? prev.map((item) => (item._id === updated._id ? updated : item))
          : prev
      )
      toast.success("Role updated", {
        description: `${updated.name} is now ${ROLE_LABEL[updated.role]}.`,
      })
    } catch (cause) {
      toast.error("Couldn't update role", {
        description:
          cause instanceof ApiError
            ? cause.message
            : "Please check the connection and try again.",
      })
    } finally {
      setPendingRoleId(null)
    }
  }

  async function handleConfirmAction() {
    if (!actionTarget) return

    const { type, account } = actionTarget
    setBusy(true)

    try {
      if (type === "delete") {
        await userApi.remove(account._id)
        setUsers((prev) =>
          prev ? prev.filter((item) => item._id !== account._id) : prev
        )
        toast.success("User deleted", {
          description: `${account.name} (${account.email}) was permanently removed.`,
        })
      } else {
        const nextStatus: BackendUserStatus =
          type === "suspend" ? "SUSPENDED" : "ACTIVE"
        const updated = await userApi.update(account._id, {
          status: nextStatus,
        })

        setUsers((prev) =>
          prev
            ? prev.map((item) => (item._id === updated._id ? updated : item))
            : prev
        )

        if (nextStatus === "SUSPENDED") {
          toast.success("Account suspended", {
            description: `${updated.name} can no longer sign in until reactivated.`,
          })
        } else {
          toast.success("Account reactivated", {
            description: `${updated.name} can sign in again.`,
          })
        }
      }

      setActionTarget(null)
    } catch (cause) {
      toast.error(
        type === "delete" ? "Couldn't delete user" : "Couldn't update status",
        {
          description:
            cause instanceof ApiError
              ? cause.message
              : "Please check the connection and try again.",
        }
      )
    } finally {
      setBusy(false)
    }
  }

  const dialogCopy = actionTarget
    ? actionTarget.type === "delete"
      ? {
          title: "Delete this user permanently?",
          description: `${actionTarget.account.name} (${actionTarget.account.email}) will be removed from HealLink. This cannot be undone.`,
          confirmLabel: "Delete user",
          cancelLabel: "Keep user",
          tone: "danger" as const,
        }
      : actionTarget.type === "suspend"
        ? {
            title: "Suspend this account?",
            description: `${actionTarget.account.name} (${actionTarget.account.email}) won't be able to sign in or open their dashboard until reactivated. Their profile data is kept.`,
            confirmLabel: "Suspend account",
            cancelLabel: "Keep active",
            tone: "danger" as const,
          }
        : {
            title: "Reactivate this account?",
            description: `${actionTarget.account.name} (${actionTarget.account.email}) will be able to sign in again right away.`,
            confirmLabel: "Reactivate account",
            cancelLabel: "Cancel",
            tone: "primary" as const,
          }
    : null

  return (
    <div>
      <PageHeader
        eyebrow="People"
        title="User Management"
        description="Every registered HealLink account, loaded live from the users API. Search and filter accounts, change roles, suspend or reactivate access, and remove users who should no longer have an account."
        actions={
          <button
            type="button"
            onClick={reload}
            disabled={loading}
            className={buttonClass("outline")}
          >
            {loading ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <RefreshCw className="size-4" aria-hidden="true" />
            )}
            Refresh
          </button>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-3.5 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Total accounts"
          value={loading ? "—" : total}
          hint={
            loading
              ? "Loading from the users API…"
              : `${patientCount} patients · ${adminCount} admins`
          }
          icon={UsersRound}
          tone="brand"
          delay={0.05}
        />
        <StatCard
          label="Specialists"
          value={loading ? "—" : specialistCount}
          hint="Accounts with the specialist role"
          icon={Stethoscope}
          tone="emerald"
          delay={0.1}
        />
        <StatCard
          label="Active accounts"
          value={loading ? "—" : activeCount}
          hint={
            loading || total === 0
              ? "Able to sign in right now"
              : `${Math.round((activeCount / total) * 100)}% of all accounts`
          }
          icon={UserCheck}
          tone="sky"
          delay={0.15}
        />
        <StatCard
          label="Suspended"
          value={loading ? "—" : suspendedCount}
          hint="Blocked from signing in until reactivated"
          icon={UserRoundX}
          tone="amber"
          delay={0.2}
        />
      </div>

      {error && !users ? (
        <div className="mt-5 rounded-2xl border border-line/70 bg-white">
          <EmptyState
            icon={AlertCircle}
            title="Couldn't load users"
            description={error}
            action={
              <button
                type="button"
                onClick={reload}
                className={buttonClass("primary", "sm")}
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Try again
              </button>
            }
            className="py-12"
          />
        </div>
      ) : (
        <div className="mt-5">
          <Panel
            title="Accounts"
            description={
              loading
                ? "Loading accounts…"
                : `${filtered.length} of ${total} ${total === 1 ? "account" : "accounts"} shown`
            }
            icon={UsersRound}
            contentClassName="p-0"
            headerClassName="sm:items-center"
            action={
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] leading-4 font-semibold text-emerald-700">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                Live users API
              </span>
            }
          >
            <div className="flex flex-col gap-3 border-b border-line/60 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:max-w-sm">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted/70"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search name, email, phone or ID…"
                  aria-label="Search users"
                  className="h-10 w-full rounded-xl border border-line/70 bg-white pr-3.5 pl-10 text-sm text-ink transition-[border-color,box-shadow] outline-none placeholder:text-ink-muted/55 hover:border-ink-muted/40 focus:border-brand focus:ring-2 focus:ring-brand/15"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <label className="sr-only" htmlFor="users-role-filter">
                  Filter by role
                </label>
                <select
                  id="users-role-filter"
                  value={roleFilter}
                  onChange={(event) =>
                    setRoleFilter(event.target.value as RoleFilter)
                  }
                  className={SELECT_CLASS}
                >
                  <option value="all">All roles</option>
                  <option value="USER">Patients</option>
                  <option value="OPERATOR">Specialists</option>
                  <option value="ADMIN">Admins</option>
                </select>

                <label className="sr-only" htmlFor="users-status-filter">
                  Filter by status
                </label>
                <select
                  id="users-status-filter"
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value as StatusFilter)
                  }
                  className={SELECT_CLASS}
                >
                  <option value="all">All statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="SUSPENDED">Suspended</option>
                </select>

                {hasFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className={buttonClass("ghost", "sm")}
                  >
                    Clear filters
                  </button>
                ) : null}
              </div>
            </div>

            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[960px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line/60 bg-surface/50">
                    {[
                      "Account",
                      "Email",
                      "Phone",
                      "Role",
                      "Status",
                      "Joined",
                      "Actions",
                    ].map((heading, index) => (
                      <th
                        key={heading}
                        scope="col"
                        className={cn(
                          "px-4 py-3 text-[10.5px] leading-4 font-semibold tracking-[0.12em] text-ink-muted/80 uppercase",
                          index === 0 && "pl-5 sm:pl-6",
                          index === 6 && "pr-5 text-right sm:pr-6"
                        )}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    Array.from({ length: 5 }).map((_, index) => (
                      <tr
                        key={index}
                        className="border-b border-line/50 last:border-b-0"
                      >
                        <td className="py-4 pl-5 sm:pl-6">
                          <div className="flex items-center gap-3">
                            <span className="size-9 animate-pulse rounded-full bg-surface" />
                            <div className="flex flex-col gap-1.5">
                              <span className="h-3 w-32 animate-pulse rounded bg-surface" />
                              <span className="h-2.5 w-20 animate-pulse rounded bg-surface" />
                            </div>
                          </div>
                        </td>
                        {Array.from({ length: 6 }).map((__, cellIndex) => (
                          <td
                            key={cellIndex}
                            className={cn(
                              "px-4 py-4",
                              cellIndex === 5 && "pr-5 sm:pr-6"
                            )}
                          >
                            <span className="block h-3 w-24 animate-pulse rounded bg-surface" />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={7}>
                        <EmptyState
                          icon={UsersRound}
                          title={
                            total === 0
                              ? "No accounts yet"
                              : "No accounts match your filters"
                          }
                          description={
                            total === 0
                              ? "Register a patient or specialist account and they'll show up here right away."
                              : "Try a different search term or clear the filters to see everyone again."
                          }
                          action={
                            hasFilters ? (
                              <button
                                type="button"
                                onClick={clearFilters}
                                className={buttonClass("outline", "sm")}
                              >
                                Clear filters
                              </button>
                            ) : undefined
                          }
                          className="py-10"
                        />
                      </td>
                    </tr>
                  ) : (
                    filtered.map((account, index) => {
                      const self = isSelfAccount(account, user)
                      const rolePending = pendingRoleId === account._id

                      return (
                        <motion.tr
                          key={account._id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.32,
                            ease: DASH_EASE,
                            delay: Math.min(index * 0.04, 0.2),
                          }}
                          className="border-b border-line/50 transition-colors last:border-b-0 hover:bg-surface/40"
                        >
                          <td className="px-4 py-3.5 pl-5 align-middle sm:pl-6">
                            <div className="flex items-center gap-3">
                              <InitialsAvatar
                                name={account.name}
                                image={account.image || undefined}
                                className="size-9 text-[11px]"
                              />
                              <div className="min-w-0">
                                <p className="flex items-center gap-1.5 text-[13px] leading-4 font-semibold text-ink">
                                  <span className="max-w-[180px] truncate">
                                    {account.name}
                                  </span>
                                  {self ? (
                                    <span className="shrink-0 rounded-full bg-brand-soft/60 px-1.5 py-0.5 text-[10px] leading-3 font-semibold text-brand">
                                      You
                                    </span>
                                  ) : null}
                                </p>
                                <p className="mt-0.5 max-w-[180px] truncate font-mono text-[11px] leading-4 text-ink-muted">
                                  {account._id}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 align-middle text-[13px] leading-5 text-ink-muted">
                            {account.email}
                          </td>
                          <td className="px-4 py-3.5 align-middle text-[13px] leading-5 whitespace-nowrap text-ink-muted">
                            {account.phone?.trim() ? (
                              account.phone
                            ) : (
                              <span className="text-ink-muted/50">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-middle">
                            <label className="sr-only" htmlFor={`role-${account._id}`}>
                              Role for {account.name}
                            </label>
                            <select
                              id={`role-${account._id}`}
                              value={account.role}
                              disabled={self || rolePending}
                              title={
                                self
                                  ? "You can't change your own role"
                                  : `Change role for ${account.name}`
                              }
                              onChange={(event) =>
                                void handleRoleChange(
                                  account,
                                  event.target.value as BackendUserRole
                                )
                              }
                              className={cn(
                                "h-8 cursor-pointer rounded-lg border border-line bg-white px-2 text-xs leading-4 font-semibold text-ink transition-colors outline-none hover:border-ink-muted/40 focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:cursor-not-allowed disabled:bg-surface disabled:text-ink-muted disabled:opacity-70"
                              )}
                            >
                              {ROLE_OPTIONS.map((role) => (
                                <option key={role} value={role}>
                                  {ROLE_LABEL[role]}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3.5 align-middle">
                            <StatusBadge
                              status={
                                account.status === "ACTIVE"
                                  ? "Active"
                                  : "Suspended"
                              }
                              label={
                                account.status === "ACTIVE"
                                  ? "Active"
                                  : "Suspended"
                              }
                            />
                          </td>
                          <td className="px-4 py-3.5 align-middle text-xs leading-4 whitespace-nowrap text-ink-muted">
                            {formatJoined(account.createdAt)}
                          </td>
                          <td className="px-4 py-3.5 pr-5 text-right align-middle sm:pr-6">
                            {self ? (
                              <span className="text-[11px] leading-4 font-medium text-ink-muted/70">
                                Current account
                              </span>
                            ) : (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {account.status === "ACTIVE" ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActionTarget({ type: "suspend", account })
                                    }
                                    disabled={rolePending}
                                    aria-label={`Suspend ${account.name}`}
                                    className={buttonClass("dangerSoft", "sm")}
                                  >
                                    <Ban
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                    Suspend
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActionTarget({
                                        type: "reactivate",
                                        account,
                                      })
                                    }
                                    disabled={rolePending}
                                    aria-label={`Reactivate ${account.name}`}
                                    className={buttonClass("outline", "sm")}
                                  >
                                    <RotateCcw
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                    Reactivate
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActionTarget({ type: "delete", account })
                                  }
                                  disabled={rolePending}
                                  aria-label={`Delete ${account.name}`}
                                  title="Delete user"
                                  className={buttonClass(
                                    "ghost",
                                    "smIcon",
                                    "hover:bg-red-50 hover:text-red-600"
                                  )}
                                >
                                  <Trash2
                                    className="size-4"
                                    aria-hidden="true"
                                  />
                                </button>
                              </div>
                            )}
                          </td>
                        </motion.tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-1.5 border-t border-line/60 bg-surface/40 px-5 py-3.5 text-xs leading-4 text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="flex items-start gap-1.5">
                <ShieldCheck
                  className="mt-px size-3.5 shrink-0 text-success"
                  aria-hidden="true"
                />
                Changes save straight to the backend users API. You can&apos;t
                change your own role or suspend your own account.
              </p>
              <p className="text-[11px] text-ink-muted/80">
                Password hashes are never shown.
              </p>
            </div>
          </Panel>
        </div>
      )}

      <ConfirmDialog
        open={actionTarget !== null}
        onClose={() => {
          if (!busy) setActionTarget(null)
        }}
        onConfirm={() => void handleConfirmAction()}
        title={dialogCopy?.title ?? ""}
        description={dialogCopy?.description ?? ""}
        confirmLabel={dialogCopy?.confirmLabel ?? "Confirm"}
        cancelLabel={dialogCopy?.cancelLabel ?? "Cancel"}
        tone={dialogCopy?.tone ?? "danger"}
        busy={busy}
      />
    </div>
  )
}
