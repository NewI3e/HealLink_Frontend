"use client"

import * as React from "react"
import { Eye, EyeOff } from "lucide-react"

import { TextField } from "@/components/auth/text-field"

type PasswordFieldProps = Omit<
  React.ComponentProps<typeof TextField>,
  "type" | "endAdornment"
>

export function PasswordField(props: PasswordFieldProps) {
  const [visible, setVisible] = React.useState(false)

  return (
    <TextField
      {...props}
      type={visible ? "text" : "password"}
      endAdornment={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface hover:text-ink focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
        >
          {visible ? (
            <EyeOff className="size-[18px]" aria-hidden="true" />
          ) : (
            <Eye className="size-[18px]" aria-hidden="true" />
          )}
        </button>
      }
    />
  )
}
