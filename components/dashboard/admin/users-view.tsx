"use client"

import * as React from "react"
import { motion } from "motion/react"
import {
  AlertCircle,
  ChevronDown,
  LoaderCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  UsersRound,
} from "lucide-react"
import { toast } from "sonner"

import { useAuth, type AuthUser } from "@/components/auth-provider"
import {
  ConfirmDialog,
  DASH_EASE,
  EmptyState,
  FieldError,
  Modal,
  StatusBadge,
  buttonClass,
  inputClass,
} from "@/components/dashboard/ui"
import {
  adminApi,
  ApiError,
  departmentApi,
  userApi,
  type BackendUser,
  type BackendUserRole,
  type BackendUserStatus,
} from "@/lib/api"
import { cn } from "@/lib/utils"

const ROLE_LABEL: Record<BackendUserRole, string> = {
  USER: "Patient",
  OPERATOR: "Operator",
  ADMIN: "Admin",
}

const ROLE_OPTIONS: BackendUserRole[] = ["USER", "OPERATOR", "ADMIN"]

const ROLE_PILL: Record<BackendUserRole, string> = {
  USER: "bg-[#ebeeee] text-ink dark:bg-surface dark:text-ink",
  OPERATOR: "bg-brand-soft text-brand",
  ADMIN: "bg-brand-soft text-brand",
}

type RoleFilter = "all" | BackendUserRole
type StatusFilter = "all" | BackendUserStatus

type AccountAction =
  | { type: "suspend"; account: BackendUser }
  | { type: "reactivate"; account: BackendUser }
  | { type: "delete"; account: BackendUser }

type Department = { name: string; count: number }

function isSelfAccount(account: BackendUser, user: AuthUser | null) {
  if (!user) return false
  if (user.id && account._id === user.id) return true
  return (
    !!user.email && account.email.toLowerCase() === user.email.toLowerCase()
  )
}

const SELECT_CLASS =
  "h-9 cursor-pointer rounded-md border border-line bg-card px-3 text-xs leading-4 font-semibold text-ink transition-colors outline-none hover:border-ink-muted/40 focus:border-brand focus:ring-2 focus:ring-brand/15"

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

  const [departments, setDepartments] = React.useState<Department[]>([])
  const [departmentOpen, setDepartmentOpen] = React.useState(false)
  const [departmentName, setDepartmentName] = React.useState("")
  const [departmentError, setDepartmentError] = React.useState<string | null>(
    null
  )

  React.useEffect(() => {
    let cancelled = false

    Promise.all([
      adminApi.users({ limit: 100 }),
      departmentApi.list().catch(() => []),
      adminApi
        .doctors({ limit: 100 })
        .then((res) => res.doctors)
        .catch(() => []),
    ])
      .then(([list, deptList, doctorList]) => {
        if (cancelled) return
        setUsers(list)

        const countByDeptId = new Map<string, number>()
        for (const doc of doctorList) {
          const deptId =
            typeof doc.departmentId === "object" && doc.departmentId
              ? doc.departmentId._id
              : String(doc.departmentId ?? "")
          if (deptId) {
            countByDeptId.set(deptId, (countByDeptId.get(deptId) ?? 0) + 1)
          }
        }

        setDepartments(
          deptList.map((dept) => ({
            name: dept.name,
            count: countByDeptId.get(dept._id) ?? 0,
          }))
        )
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

  function openDepartmentModal() {
    setDepartmentName("")
    setDepartmentError(null)
    setDepartmentOpen(true)
  }

  function handleAddDepartment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = departmentName.trim()

    if (!name) {
      setDepartmentError("Department name is required.")
      return
    }

    if (name.length > 40) {
      setDepartmentError("Department name cannot exceed 40 characters.")
      return
    }

    if (
      departments.some(
        (department) => department.name.toLowerCase() === name.toLowerCase()
      )
    ) {
      setDepartmentError("That department already exists.")
      return
    }

    setDepartments((prev) => [...prev, { name, count: 0 }])
    setDepartmentOpen(false)
    toast.success("Department added", {
      description: `${name} is now listed under Medical Categories / Departments.`,
    })
  }

  async function handleRoleChange(
    account: BackendUser,
    nextRole: BackendUserRole
  ) {
    if (nextRole === account.role) return

    setPendingRoleId(account._id)

    try {
      const updated = await adminApi.updateUserRoleOrStatus(account._id, {
        role: nextRole,
      })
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
        const updated = await adminApi.updateUserRoleOrStatus(account._id, {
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
    <div className="flex flex-col gap-6">
      <section className="rounded-lg border border-line bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink">
            Medical Categories / Departments
          </h2>
          <button
            type="button"
            onClick={openDepartmentModal}
            className={buttonClass(
              "primary",
              "sm",
              "h-[30px] gap-1.5 px-3.5 text-[11px] tracking-[0.3px]"
            )}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Add Department
          </button>
        </div>

        <ul className="mt-4 flex flex-wrap items-center gap-2">
          {departments.map((department) => (
            <li
              key={department.name}
              className="inline-flex h-7 items-center justify-center rounded-full border border-line bg-surface px-[13px] text-[11px] leading-4 font-semibold tracking-[0.3px] whitespace-nowrap text-ink"
            >
              {department.name} ({department.count})
            </li>
          ))}
        </ul>
      </section>

      {error && !users ? (
        <div className="rounded-lg border border-line bg-card">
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
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-[300px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted/70"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name, email, phone or ID…"
                aria-label="Search users"
                className={cn(inputClass, "h-9 pl-9")}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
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
                <option value="OPERATOR">Operators</option>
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
                  className={buttonClass("ghost", "sm", "h-9 px-2.5")}
                >
                  Clear filters
                </button>
              ) : null}

              <button
                type="button"
                onClick={reload}
                disabled={loading}
                aria-label="Refresh users"
                title="Refresh users"
                className={buttonClass("outline", "sm", "size-9 p-0")}
              >
                {loading ? (
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <RefreshCw className="size-4" aria-hidden="true" />
                )}
              </button>

              <span className="hidden h-7 items-center gap-1.5 rounded-full border border-[#86efac] bg-[#dcfce7] px-2.5 text-[11px] leading-4 font-semibold tracking-[0.2px] text-[#14532d] dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200 xl:inline-flex">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                Live users API
              </span>
            </div>
          </div>

          <section className="overflow-hidden rounded-lg border border-line bg-card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left">
                <thead>
                  <tr className="h-[41px] border-b border-line bg-surface">
                    <th
                      scope="col"
                      className="w-[361px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                    >
                      User
                    </th>
                    <th
                      scope="col"
                      className="w-[189px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                    >
                      Role
                    </th>
                    <th
                      scope="col"
                      className="w-[227px] px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                    >
                      Account Status
                    </th>
                    <th
                      scope="col"
                      className="w-[198px] px-4 text-right text-xs leading-4 font-semibold tracking-[0.2px] text-ink-muted"
                    >
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <>
                      <tr className="sr-only">
                        <td colSpan={4}>Loading accounts…</td>
                      </tr>
                      {Array.from({ length: 5 }).map((_, index) => (
                        <tr
                          key={index}
                          className="border-b border-line last:border-b-0"
                        >
                          <td className="px-4 py-4">
                            <div className="flex flex-col gap-1.5">
                              <span className="h-4 w-40 animate-pulse rounded bg-surface" />
                              <span className="h-3 w-52 animate-pulse rounded bg-surface" />
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <span className="block h-5 w-20 animate-pulse rounded-full bg-surface" />
                          </td>
                          <td className="px-4 py-4">
                            <span className="block h-5 w-16 animate-pulse rounded-full bg-surface" />
                          </td>
                          <td className="px-4 py-4">
                            <span className="ml-auto block h-6 w-20 animate-pulse rounded-md bg-surface" />
                          </td>
                        </tr>
                      ))}
                    </>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={4}>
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
                      const rolePill = ROLE_PILL[account.role]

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
                          className="h-[71px] border-b border-line transition-colors last:border-b-0 hover:bg-surface/40"
                        >
                          <td className="px-4 py-3 align-middle">
                            <p className="flex items-center gap-1.5 text-base leading-6 font-medium text-ink">
                              <span className="max-w-[260px] truncate">
                                {account.name}
                              </span>
                              {self ? (
                                <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-[10px] leading-3 font-semibold text-ink-muted">
                                  You
                                </span>
                              ) : null}
                            </p>
                            <p className="max-w-[300px] truncate text-xs leading-[18px] tracking-[0.1px] text-ink-muted">
                              {account.email}
                            </p>
                          </td>
                          <td className="px-4 py-3 align-middle">
                            <div className="relative inline-flex items-center">
                              <label
                                className="sr-only"
                                htmlFor={`role-${account._id}`}
                              >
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
                                  "h-[20px] cursor-pointer appearance-none rounded-full border-0 py-0 pr-5 pl-[10px] text-[11px] leading-4 font-semibold tracking-[0.3px] outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed",
                                  rolePill
                                )}
                              >
                                {ROLE_OPTIONS.map((role) => (
                                  <option key={role} value={role}>
                                    {ROLE_LABEL[role]}
                                  </option>
                                ))}
                              </select>
                              {!self ? (
                                <ChevronDown
                                  className="pointer-events-none absolute right-1.5 size-3 text-current opacity-70"
                                  aria-hidden="true"
                                />
                              ) : null}
                              {rolePending ? (
                                <LoaderCircle
                                  className="pointer-events-none absolute -right-4 size-3 animate-spin text-ink-muted"
                                  aria-hidden="true"
                                />
                              ) : null}
                            </div>
                          </td>
                          <td className="px-4 py-3 align-middle">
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
                              className="h-[18px] px-[10px]"
                            />
                          </td>
                          <td className="px-4 py-3 text-right align-middle">
                            {self ? (
                              <span className="text-[11px] leading-4 font-medium text-ink-muted">
                                Current account
                              </span>
                            ) : (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {account.status === "ACTIVE" ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActionTarget({
                                        type: "suspend",
                                        account,
                                      })
                                    }
                                    disabled={rolePending}
                                    aria-label={`Suspend ${account.name}`}
                                    className={buttonClass(
                                      "outline",
                                      "sm",
                                      "h-6 px-3 text-[11px] tracking-[0.3px]"
                                    )}
                                  >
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
                                    className={buttonClass(
                                      "outline",
                                      "sm",
                                      "h-6 gap-1 px-3 text-[11px] tracking-[0.3px]"
                                    )}
                                  >
                                    <RotateCcw
                                      className="size-3"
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
                                    "size-6 hover:bg-[#fef2f2] hover:text-[#ba1a1a]"
                                  )}
                                >
                                  <Trash2
                                    className="size-3.5"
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

            <div className="flex flex-col gap-1.5 border-t border-line px-4 py-3 text-xs leading-[18px] text-ink-muted sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-1.5">
                <ShieldCheck
                  className="mt-0.5 size-3.5 shrink-0 text-[#15803d]"
                  aria-hidden="true"
                />
                Changes save straight to the backend users API. You can&apos;t
                change your own role or suspend your own account.
              </p>
              <p className="text-[11px] whitespace-nowrap text-ink-muted" role="status">
                {loading
                  ? "Loading accounts…"
                  : `Showing ${filtered.length} of ${total} ${total === 1 ? "account" : "accounts"}`}
              </p>
            </div>
          </section>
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

      <Modal
        open={departmentOpen}
        onClose={() => setDepartmentOpen(false)}
        title="Add Department"
        description="Create a new medical category for specialists and appointments."
        size="sm"
      >
        <form
          id="add-department-form"
          onSubmit={handleAddDepartment}
          noValidate
          className="flex flex-col gap-3"
        >
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="new-department-name"
              className="text-xs leading-4 font-semibold tracking-[0.2px] text-ink"
            >
              Department name
            </label>
            <input
              id="new-department-name"
              value={departmentName}
              onChange={(event) => {
                setDepartmentName(event.target.value)
                setDepartmentError(null)
              }}
              placeholder="e.g. Ophthalmology"
              autoComplete="off"
              maxLength={40}
              aria-invalid={departmentError ? true : undefined}
              aria-describedby={
                departmentError ? "new-department-name-error" : undefined
              }
              className={inputClass}
            />
            {departmentError ? (
              <FieldError id="new-department-name-error">
                {departmentError}
              </FieldError>
            ) : null}
          </div>
        </form>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => setDepartmentOpen(false)}
            className={buttonClass("outline", "md")}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="add-department-form"
            className={buttonClass("primary", "md")}
          >
            <Plus className="size-4" aria-hidden="true" />
            Add Department
          </button>
        </div>
      </Modal>
    </div>
  )
}
