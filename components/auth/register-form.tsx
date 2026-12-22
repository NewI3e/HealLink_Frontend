"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Circle,
  LoaderCircle,
  Lock,
  Mail,
  Phone,
  UserRound,
} from "lucide-react"
import { toast } from "sonner"

import { normalizeAuthUser, useAuth } from "@/components/auth-provider"
import { ImageUploadField } from "@/components/auth/image-upload-field"
import { AuthDivider, GoogleAuthButton } from "@/components/auth/google-button"
import { PasswordField } from "@/components/auth/password-field"
import {
  RoleSelector,
  type RegisterRoleValue,
} from "@/components/auth/role-selector"
import { TextField } from "@/components/auth/text-field"
import { ApiError, authApi, uploadApi } from "@/lib/api"
import {
  EMAIL_REGEX,
  PHONE_REGEX,
  getPasswordChecks,
  getPasswordError,
} from "@/lib/auth-validation"
import { cn } from "@/lib/utils"

type RegisterErrors = {
  name?: string
  email?: string
  phone?: string
  role?: string
  password?: string
  confirmPassword?: string
  image?: string
  form?: string
}

/**
 * Reads a safe `?next=` destination (for example `/specialists/123`) so
 * visitors who came from a booking button return there after signing up.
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

  if (/^\/(login|register|api)(\/|\?|$)/.test(lower)) {
    return "/"
  }

  return next
}

function PasswordChecklist({ password }: { password: string }) {
  const checks = getPasswordChecks(password)

  const items = [
    { label: "6+ characters", met: checks.length },
    { label: "One uppercase", met: checks.uppercase },
    { label: "One lowercase", met: checks.lowercase },
  ]

  return (
    <ul
      aria-label="Password requirements"
      className="mt-0.5 flex flex-wrap gap-x-3 gap-y-1"
    >
      {items.map((item) => (
        <li
          key={item.label}
          className={cn(
            "inline-flex items-center gap-1 text-[11px] leading-4 transition-colors",
            item.met ? "text-success" : "text-ink-muted/80"
          )}
        >
          {item.met ? (
            <CheckCircle2 className="size-3.5" aria-hidden="true" />
          ) : (
            <Circle className="size-3.5" aria-hidden="true" />
          )}
          <span>{item.label}</span>
          <span className="sr-only">{item.met ? "(met)" : "(not met)"}</span>
        </li>
      ))}
    </ul>
  )
}

export function RegisterForm() {
  const router = useRouter()
  const { user, isReady, setUser } = useAuth()
  const [name, setName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [phone, setPhone] = React.useState("")
  const [role, setRole] = React.useState<RegisterRoleValue>("USER")
  const [password, setPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [imageFile, setImageFile] = React.useState<File | null>(null)
  const [errors, setErrors] = React.useState<RegisterErrors>({})
  const [submitting, setSubmitting] = React.useState(false)

  // Already signed-in visitors continue to their destination.
  React.useEffect(() => {
    if (isReady && user) {
      router.replace(getNextPath())
    }
  }, [isReady, user, router])

  function clearError(field: keyof RegisterErrors) {
    setErrors((prev) => {
      if (!prev[field] && !prev.form) return prev
      return { ...prev, [field]: undefined, form: undefined }
    })
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors: RegisterErrors = {}
    const trimmedName = name.trim()
    const trimmedEmail = email.trim()
    const trimmedPhone = phone.trim()

    if (!trimmedName) {
      nextErrors.name = "Full name is required"
    } else if (trimmedName.length < 2) {
      nextErrors.name = "Name must be at least 2 characters"
    } else if (trimmedName.length > 80) {
      nextErrors.name = "Name cannot exceed 80 characters"
    }

    if (!trimmedEmail) {
      nextErrors.email = "Email is required"
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid email address"
    }

    if (trimmedPhone && !PHONE_REGEX.test(trimmedPhone)) {
      nextErrors.phone = "Enter a valid phone number or leave it empty"
    }

    if (role !== "USER" && role !== "OPERATOR") {
      nextErrors.role = "Choose how you'd like to join HealLink"
    }

    const passwordError = getPasswordError(password)
    if (passwordError) {
      nextErrors.password = passwordError
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = "Please confirm your password"
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = "Passwords do not match"
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)

    try {
      // 1. Upload the chosen profile photo to ImgBB (through the backend) first.
      let imageUrl: string | undefined

      if (imageFile) {
        try {
          const uploaded = await uploadApi.image(imageFile)
          imageUrl = uploaded.url
        } catch (error) {
          setErrors({
            image:
              error instanceof ApiError
                ? error.message
                : "Couldn't upload your profile photo. Please try again.",
          })
          return
        }
      }

      // 2. Create the account with the hosted image URL saved on the user.
      const backendUser = await authApi.register({
        name: trimmedName,
        email: trimmedEmail,
        password,
        role,
        ...(trimmedPhone ? { phone: trimmedPhone } : {}),
        ...(imageUrl ? { image: imageUrl } : {}),
      })
      const authUser = normalizeAuthUser(backendUser)

      if (!authUser) {
        throw new ApiError(
          "We couldn't read your new account details from the server.",
          500
        )
      }

      setUser(authUser)
      const firstName = authUser.name.trim().split(/\s+/)[0] || authUser.name
      toast.success("Account created successfully", {
        description: `Welcome to HealLink, ${firstName}! Your account is ready.`,
      })
      router.replace(getNextPath())
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 409) {
          setErrors({ email: error.message })
        } else {
          setErrors({ form: error.message })
        }
      } else {
        setErrors({
          form: "Something went wrong while creating your account. Please try again.",
        })
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="w-full rounded-2xl border border-line bg-white p-6 shadow-[0_24px_60px_-36px_rgba(0,89,92,0.35)] sm:p-8">
      <div className="flex flex-col gap-2">
        <p className="text-[11px] leading-4 font-semibold tracking-[0.55px] text-brand uppercase">
          Join HealLink
        </p>
        <h1 className="font-display text-[28px] leading-[34px] font-bold tracking-[-0.5px] text-ink sm:text-[32px] sm:leading-[38px]">
          Create your account
        </h1>
        <p className="text-sm leading-6 text-ink-muted">
          Join as a patient or a specialist. It takes less than a minute.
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

        <RoleSelector
          value={role}
          onChange={(nextRole) => {
            setRole(nextRole)
            clearError("role")
          }}
          disabled={submitting}
          error={errors.role}
        />

        <GoogleAuthButton
          disabled={submitting}
          role={role}
          label={
            role === "OPERATOR"
              ? "Continue with Google as Doctor"
              : "Continue with Google as Patient"
          }
        />
        <AuthDivider />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            id="register-name"
            name="name"
            label="Full name"
            placeholder="e.g. Sarah Ali"
            autoComplete="name"
            icon={UserRound}
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              clearError("name")
            }}
            error={errors.name}
            disabled={submitting}
          />
          <TextField
            id="register-phone"
            name="phone"
            type="tel"
            label="Phone number (optional)"
            placeholder="+880 1700-000000"
            autoComplete="tel"
            inputMode="tel"
            icon={Phone}
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value)
              clearError("phone")
            }}
            error={errors.phone}
            disabled={submitting}
          />
        </div>

        <TextField
          id="register-email"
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
            clearError("email")
          }}
          error={errors.email}
          disabled={submitting}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <PasswordField
            id="register-password"
            name="password"
            label="Password"
            placeholder="Create a password"
            autoComplete="new-password"
            icon={Lock}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              clearError("password")
              if (errors.confirmPassword) clearError("confirmPassword")
            }}
            error={errors.password}
            hint={<PasswordChecklist password={password} />}
            disabled={submitting}
          />
          <PasswordField
            id="register-confirm-password"
            name="confirmPassword"
            label="Confirm password"
            placeholder="Repeat your password"
            autoComplete="new-password"
            icon={Lock}
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value)
              clearError("confirmPassword")
            }}
            error={errors.confirmPassword}
            disabled={submitting}
          />
        </div>

        <ImageUploadField
          id="register-image"
          file={imageFile}
          onChange={(file) => {
            setImageFile(file)
            clearError("image")
          }}
          error={errors.image}
          disabled={submitting}
          hint="Saved to your HealLink account as your profile photo."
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
              Creating account...
            </>
          ) : (
            <>
              Create account
              <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </button>

        <p className="text-center text-[11px] leading-4 text-ink-muted">
          By creating an account you agree to HealLink&apos;s clinical privacy
          standards and terms of care.
        </p>
      </form>

      <p className="mt-5 border-t border-line pt-5 text-center text-sm leading-5 text-ink-muted">
        Already have an account?{" "}
        <Link
          href="/login"
          className="rounded-sm font-semibold text-brand underline-offset-4 transition-colors hover:text-brand-strong hover:underline focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
        >
          Sign in
        </Link>
      </p>
    </div>
  )
}
