"use client"

import { AlertCircle, CheckCircle2, Stethoscope, UserRound } from "lucide-react"

import { cn } from "@/lib/utils"

export type RegisterRoleValue = "USER" | "OPERATOR"

const ROLE_OPTIONS = [
  {
    value: "USER",
    label: "Patient",
    description: "Book consultations & track visits",
    icon: UserRound,
  },
  {
    value: "OPERATOR",
    label: "Doctor / Specialist",
    description: "Manage slots & patient queue",
    icon: Stethoscope,
  },
] as const

export function RoleSelector({
  value,
  onChange,
  disabled,
  error,
}: {
  value: RegisterRoleValue
  onChange: (role: RegisterRoleValue) => void
  disabled?: boolean
  error?: string
}) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-1.5">
      <legend className="mb-1.5 text-[13px] leading-4 font-semibold tracking-[0.1px] text-ink">
        I&apos;m joining as
      </legend>
      <div className="grid grid-cols-1 gap-2.5 min-[430px]:grid-cols-2">
        {ROLE_OPTIONS.map((option) => {
          const selected = value === option.value
          const Icon = option.icon

          return (
            <label
              key={option.value}
              className={cn(
                "relative flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-all duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand/40 has-[:focus-visible]:ring-offset-2",
                selected
                  ? "border-brand bg-brand-soft/45 shadow-[inset_0_0_0_1px_var(--color-brand)]"
                  : "border-line bg-white hover:border-brand/40 hover:bg-brand-soft/20",
                disabled && "cursor-not-allowed opacity-70"
              )}
            >
              <input
                type="radio"
                name="role"
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                disabled={disabled}
                className="sr-only"
              />
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors",
                  selected ? "bg-brand text-white" : "bg-surface text-ink-muted"
                )}
              >
                <Icon className="size-[18px]" aria-hidden="true" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex items-center justify-between gap-2 text-[13px] leading-5 font-semibold text-ink">
                  {option.label}
                  {selected ? (
                    <CheckCircle2
                      className="size-4 shrink-0 text-brand"
                      aria-hidden="true"
                    />
                  ) : null}
                </span>
                <span className="text-xs leading-4 text-ink-muted">
                  {option.description}
                </span>
              </span>
            </label>
          )
        })}
      </div>
      {error ? (
        <p className="flex items-start gap-1.5 text-xs leading-4 text-red-600">
          <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </fieldset>
  )
}
