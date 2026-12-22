"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  ArrowRight,
  LoaderCircle,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react"
import { toast } from "sonner"

import { normalizeAuthUser, useAuth } from "@/components/auth-provider"
import { AuthDivider, GoogleAuthButton } from "@/components/auth/google-button"
import { PasswordField } from "@/components/auth/password-field"
import { TextField } from "@/components/auth/text-field"
import { ApiError, authApi } from "@/lib/api"
import { EMAIL_REGEX } from "@/lib/auth-validation"

type LoginErrors = {
  email?: string
  password?: string
  form?: string
}

/**
 * Reads a safe `?next=` destination (for example `/dashboard/patient`) so
 * guests bounced here by the dashboard role guard return after signing in.
 * Only same-site absolute paths are accepted.
 */
function getNextPath(): string {
  if (typeof window === "undefined") return "/"

  const next = new URLSearchParams(window.location.search).get("next")

  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.includes("\\")
  ) {
    return "/"
  }

  const lower = next.toLowerCase()

  // Never bounce back into the auth screens or API routes.
  if (
    /^\/(login|register|api)(\/|\?|$)/.test(lower)
  ) {
    return "/"
  }

  return next
}

export function LoginForm() {
  const router = useRouter()
  const { user, isReady, setUser } = useAuth()
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [errors, setErrors] = React.useState<LoginErrors>({})
  const [submitting, setSubmitting] = React.useState(false)

  // Already signed-in visitors continue to their destination.
  React.useEffect(() => {
    if (isReady && user) {
      router.replace(getNextPath())
    }
  }, [isReady, user, router])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors: LoginErrors = {}
    const trimmedEmail = email.trim()

    if (!trimmedEmail) {
      nextErrors.email = "Email is required"
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid email address"
    }

    if (!password) {
      nextErrors.password = "Password is required"
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)

    try {
      const backendUser = await authApi.login({
        email: trimmedEmail,
        password,
      })
      const authUser = normalizeAuthUser(backendUser)

      if (!authUser) {
        throw new ApiError(
          "We couldn't read your account details from the server.",
          500
        )
      }

      setUser(authUser)
      const firstName = authUser.name.trim().split(/\s+/)[0] || authUser.name
      toast.success(`Welcome back, ${firstName}!`, {
        description: "You're signed in to your HealLink account.",
      })
      router.replace(getNextPath())
    } catch (error) {
      setErrors({
        form:
          error instanceof ApiError
            ? error.message
            : "Something went wrong while signing in. Please try again.",
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="w-full rounded-2xl border border-line bg-white p-6 shadow-[0_24px_60px_-36px_rgba(0,89,92,0.35)] sm:p-8">
      <div className="flex flex-col gap-2">
        <p className="text-[11px] leading-4 font-semibold tracking-[0.55px] text-brand uppercase">
          Patient &amp; Specialist Portal
        </p>
        <h1 className="font-display text-[28px] leading-[34px] font-bold tracking-[-0.5px] text-ink sm:text-[32px] sm:leading-[38px]">
          Welcome back
        </h1>
        <p className="text-sm leading-6 text-ink-muted">
          Sign in with your email and password to access your HealLink account.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-6 flex flex-col gap-4"
      >
        {errors.form ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-[13px] leading-5 text-red-700"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p>{errors.form}</p>
          </div>
        ) : null}

        <GoogleAuthButton disabled={submitting} />
        <AuthDivider />

        <TextField
          id="login-email"
          name="email"
          type="email"
          label="Email address"
          placeholder="you@example.com"
          autoComplete="email"
          inputMode="email"
          icon={Mail}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            if (errors.email || errors.form) {
              setErrors((prev) => ({
                ...prev,
                email: undefined,
                form: undefined,
              }))
            }
          }}
          error={errors.email}
          disabled={submitting}
        />

        <PasswordField
          id="login-password"
          name="password"
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          icon={Lock}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            if (errors.password || errors.form) {
              setErrors((prev) => ({
                ...prev,
                password: undefined,
                form: undefined,
              }))
            }
          }}
          error={errors.password}
          disabled={submitting}
        />

        <button
          type="submit"
          disabled={submitting}
          className="mt-1 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand px-5 text-sm leading-5 font-semibold tracking-[0.1px] text-white transition-colors hover:bg-brand-strong focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-70"
        >
          {submitting ? (
            <>
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
              Signing in...
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 border-t border-line pt-5 text-center text-sm leading-5 text-ink-muted">
        New to HealLink?{" "}
        <Link
          href="/register"
          onClick={(event) => {
            // Keep a `?next=` booking destination when switching to sign-up.
            const next = new URLSearchParams(window.location.search).get("next")
            if (!next) return
            event.preventDefault()
            router.push(`/register?next=${encodeURIComponent(next)}`)
          }}
          className="rounded-sm font-semibold text-brand underline-offset-4 transition-colors hover:text-brand-strong hover:underline focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
        >
          Create an account
        </Link>
      </p>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] leading-4 text-ink-muted">
        <ShieldCheck className="size-3.5 text-success" aria-hidden="true" />
        Your password is encrypted and never shared.
      </p>
    </div>
  )
}
