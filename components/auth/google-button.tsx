"use client"

import * as React from "react"
import { LoaderCircle } from "lucide-react"
import { toast } from "sonner"

import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

function GoogleIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-[18px] shrink-0"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.86c2.26-2.09 3.56-5.17 3.56-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29A7.19 7.19 0 0 1 4.9 12c0-.8.14-1.57.37-2.29V6.62H1.29A11.97 11.97 0 0 0 0 12c0 1.94.47 3.77 1.29 5.38l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A11.99 11.99 0 0 0 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  )
}

export const PENDING_OAUTH_ROLE_KEY = "heallink_pending_oauth_role"

export function GoogleAuthButton({
  disabled = false,
  label = "Continue with Google",
  role,
  className,
}: {
  disabled?: boolean
  label?: string
  role?: "USER" | "OPERATOR"
  className?: string
}) {
  const [loading, setLoading] = React.useState(false)
  const busy = disabled || loading

  async function handleGoogleSignIn() {
    if (busy) return

    setLoading(true)

    try {
      if (typeof window !== "undefined") {
        if (role) {
          window.sessionStorage.setItem(PENDING_OAUTH_ROLE_KEY, role)
        } else {
          window.sessionStorage.removeItem(PENDING_OAUTH_ROLE_KEY)
        }
      }

      // On success Better Auth returns the Google URL and redirects the browser.
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
      })

      if (result.error) {
        toast.error("Google sign-in unavailable", {
          description:
            result.error.message ||
            "Please try again in a moment, or continue with email instead.",
        })
        setLoading(false)
      }
      // If there is no error, the page is navigating to Google — keep the spinner.
    } catch {
      toast.error("Google sign-in unavailable", {
        description:
          "Couldn't start Google sign-in. Check your connection and try again.",
      })
      setLoading(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleGoogleSignIn}
      disabled={busy}
      aria-busy={loading ? true : undefined}
      className={cn(
        "inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-line bg-white px-5 text-sm leading-5 font-semibold tracking-[0.1px] text-ink shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:border-ink-muted/40 hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-70",
        className
      )}
    >
      {loading ? (
        <>
          <LoaderCircle
            className="size-4 animate-spin text-ink-muted"
            aria-hidden="true"
          />
          Redirecting to Google...
        </>
      ) : (
        <>
          <GoogleIcon />
          {label}
        </>
      )}
    </button>
  )
}

export function AuthDivider({
  label = "or continue with email",
}: {
  label?: string
}) {
  return (
    <div
      className="flex items-center gap-3"
      role="separator"
      aria-label={label}
    >
      <span className="h-px flex-1 bg-line" aria-hidden="true" />
      <span className="text-[11px] leading-4 font-semibold tracking-[0.4px] text-ink-muted uppercase">
        {label}
      </span>
      <span className="h-px flex-1 bg-line" aria-hidden="true" />
    </div>
  )
}
