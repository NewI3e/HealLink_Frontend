"use client"

import * as React from "react"
import type { LucideIcon } from "lucide-react"
import { AlertCircle } from "lucide-react"

import { cn } from "@/lib/utils"

type TextFieldProps = Omit<React.ComponentProps<"input">, "id"> & {
  id: string
  label: string
  error?: string
  hint?: React.ReactNode
  icon?: LucideIcon
  endAdornment?: React.ReactNode
}

export function TextField({
  id,
  label,
  error,
  hint,
  icon: Icon,
  endAdornment,
  className,
  ...props
}: TextFieldProps) {
  const describedBy =
    [error ? `${id}-error` : null, hint ? `${id}-hint` : null]
      .filter(Boolean)
      .join(" ") || undefined

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-[13px] leading-4 font-semibold tracking-[0.1px] text-ink"
      >
        {label}
      </label>
      <div className="relative">
        {Icon ? (
          <Icon
            className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-ink-muted/75"
            aria-hidden="true"
          />
        ) : null}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "h-11 w-full rounded-lg border bg-white px-3.5 text-base leading-5 text-ink transition-[border-color,box-shadow] duration-200 outline-none placeholder:text-ink-muted/55 focus:ring-2 disabled:cursor-not-allowed disabled:bg-surface disabled:opacity-70 sm:text-sm",
            Icon ? "pl-10" : undefined,
            endAdornment ? "pr-11" : undefined,
            error
              ? "border-red-500 focus:border-red-500 focus:ring-red-500/15"
              : "border-line hover:border-ink-muted/40 focus:border-brand focus:ring-brand/15",
            className
          )}
          {...props}
        />
        {endAdornment ? (
          <div className="absolute inset-y-0 right-2 flex items-center">
            {endAdornment}
          </div>
        ) : null}
      </div>
      {error ? (
        <p
          id={`${id}-error`}
          className="flex items-start gap-1.5 text-xs leading-4 text-red-600"
        >
          <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
      {hint ? (
        <div id={`${id}-hint`} className="text-xs leading-4 text-ink-muted">
          {hint}
        </div>
      ) : null}
    </div>
  )
}
