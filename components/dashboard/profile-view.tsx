"use client"

import * as React from "react"
import {
  AlertCircle,
  Check,
  CheckCircle2,
  LoaderCircle,
  RotateCcw,
  ShieldCheck,
} from "lucide-react"
import { toast } from "sonner"

import { normalizeAuthUser, useAuth } from "@/components/auth-provider"
import {
  FieldError,
  InitialsAvatar,
  RoleBadge,
  buttonClass,
  inputClass,
  labelClass,
  textareaClass,
} from "@/components/dashboard/ui"
import {
  ApiError,
  uploadApi,
  userApi,
  type UpdateUserPayload,
} from "@/lib/api"
import { PROFILE_IMAGE_ACCEPT, getProfileImageError } from "@/lib/auth-validation"
import { cn } from "@/lib/utils"

type ProfileErrors = {
  name?: string
  phone?: string
  bio?: string
  form?: string
}

const BIO_MAX = 500

function validateProfile(values: { name: string; phone: string; bio: string }) {
  const errors: ProfileErrors = {}
  const name = values.name.trim()
  const phone = values.phone.trim()
  const bio = values.bio.trim()

  if (!name) {
    errors.name = "Name is required."
  } else if (name.length < 2) {
    errors.name = "Name must be at least 2 characters."
  } else if (name.length > 80) {
    errors.name = "Name cannot exceed 80 characters."
  }

  if (phone) {
    if (phone.length > 20) {
      errors.phone = "Phone cannot exceed 20 characters."
    } else if (!/^[+\d][\d\s\-()]*$/.test(phone)) {
      errors.phone = "Use digits, spaces and +, -, ( ) only."
    } else if (phone.replace(/\D/g, "").length < 6) {
      errors.phone = "Enter a valid phone number with at least 6 digits."
    }
  }

  if (bio.length > BIO_MAX) {
    errors.bio = `Bio cannot exceed ${BIO_MAX} characters.`
  }

  return { errors, values: { name, phone, bio } }
}

function getErrorMessage(cause: unknown, fallback: string) {
  return cause instanceof ApiError ? cause.message : fallback
}

export function ProfileView() {
  const { user, setUser } = useAuth()
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const [name, setName] = React.useState(user?.name ?? "")
  const [phone, setPhone] = React.useState(user?.phone ?? "")
  const [bio, setBio] = React.useState(user?.bio ?? "")
  const [errors, setErrors] = React.useState<ProfileErrors>({})

  const [avatarFile, setAvatarFile] = React.useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(null)
  const [avatarError, setAvatarError] = React.useState<string | undefined>(
    undefined
  )
  const [avatarUploading, setAvatarUploading] = React.useState(false)

  const [saving, setSaving] = React.useState(false)

  const displayedAvatar = avatarPreview ?? user?.image ?? null
  const displayName = name.trim() || user?.name || "Your profile"
  const dirty =
    avatarPreview !== null ||
    avatarFile !== null ||
    name !== (user?.name ?? "") ||
    phone !== (user?.phone ?? "") ||
    bio !== (user?.bio ?? "")

  async function handleAvatarChange(file: File | null) {
    setAvatarError(undefined)

    if (!file) {
      setAvatarFile(null)
      setAvatarPreview(null)
      return
    }

    setAvatarFile(file)
    setAvatarUploading(true)

    try {
      const uploaded = await uploadApi.image(file)
      setAvatarPreview(uploaded.url)
      toast.success("Photo uploaded", {
        description: "Save changes to update your profile photo.",
      })
    } catch (cause) {
      const message = getErrorMessage(
        cause,
        "We couldn't upload your photo. Please try again."
      )
      setAvatarFile(null)
      setAvatarPreview(null)
      setAvatarError(message)
      toast.error("Photo upload failed", { description: message })
    } finally {
      setAvatarUploading(false)
    }
  }

  function handleFileSelection(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0]
    // Reset so picking the same file again still fires `change`.
    event.target.value = ""

    if (!selected) return

    const validationError = getProfileImageError(selected)

    if (validationError) {
      setAvatarError(validationError)
      return
    }

    void handleAvatarChange(selected)
  }

  function openFilePicker() {
    if (saving || avatarUploading) return
    fileInputRef.current?.click()
  }

  function handleReset() {
    setName(user?.name ?? "")
    setPhone(user?.phone ?? "")
    setBio(user?.bio ?? "")
    setAvatarFile(null)
    setAvatarPreview(null)
    setAvatarError(undefined)
    setErrors({})
  }

  async function resolveAccountId() {
    if (!user) return null
    if (user.id) return user.id
    if (!user.email) return null

    try {
      const list = await userApi.list()
      const match = list.find(
        (item) => item.email.toLowerCase() === user.email?.toLowerCase()
      )
      return match?._id ?? null
    } catch {
      return null
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!user) return

    if (avatarUploading) {
      toast.info("Photo still uploading", {
        description: "Give it a second, then save your changes again.",
      })
      return
    }

    const result = validateProfile({ name, phone, bio })

    if (Object.keys(result.errors).length > 0) {
      setErrors(result.errors)
      return
    }

    setErrors({})
    setSaving(true)

    const { values } = result

    const saveLocally = (description: string) => {
      setUser({
        ...user,
        name: values.name,
        phone: values.phone,
        bio: values.bio,
        image: displayedAvatar,
      })
      setAvatarFile(null)
      setAvatarPreview(null)
      toast.success("Profile updated", { description })
    }

    try {
      const accountId = await resolveAccountId()

      if (!accountId) {
        saveLocally(
          "This session isn't linked to a server account, so your changes are saved in this browser."
        )
        return
      }

      const payload: UpdateUserPayload = {
        name: values.name,
        phone: values.phone,
        bio: values.bio,
      }

      if (avatarPreview) payload.image = avatarPreview

      const updated = await userApi.update(accountId, payload)
      const normalized = normalizeAuthUser(updated)

      setUser(
        normalized ?? {
          ...user,
          name: updated.name,
          phone: updated.phone,
          bio: updated.bio,
          image: updated.image || displayedAvatar,
        }
      )
      setAvatarFile(null)
      setAvatarPreview(null)
      toast.success("Profile updated", {
        description: "Your changes are saved to your HealLink account.",
      })
    } catch (cause) {
      const message = getErrorMessage(
        cause,
        "We couldn't save your profile. Please check the connection and try again."
      )
      setErrors({ form: message })
      toast.error("Profile not saved", { description: message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-[28px] leading-[34px] font-bold tracking-[-0.4px] text-ink sm:text-[32px] sm:leading-[38px]">
          My Profile &amp; Settings
        </h1>
        <p className="max-w-[720px] text-sm leading-[21px] tracking-[0.1px] text-ink-muted">
          Update your personal information, avatar via ImgBB integration, and
          notification preferences.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-6 flex flex-col gap-5 rounded-lg border border-line bg-card p-5 sm:p-6"
      >
        {errors.form ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-[#ba1a1a]/30 bg-[#fef2f2] px-3.5 py-3 text-[13px] leading-5 text-[#ba1a1a] dark:bg-red-950/30"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{errors.form}</span>
          </div>
        ) : null}

        {/* Avatar upload row */}
        <div className="flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-center sm:gap-5">
          <div className="relative shrink-0">
            <InitialsAvatar
              name={displayName}
              image={displayedAvatar}
              className={cn(
                "size-20 border border-line text-lg ring-0",
                avatarUploading && "opacity-70"
              )}
              textClassName="text-xl"
            />
            {avatarUploading ? (
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-ink/45 text-white">
                <LoaderCircle
                  className="size-6 animate-spin"
                  aria-hidden="true"
                />
              </span>
            ) : avatarPreview ? (
              <span
                className="absolute -right-0.5 -bottom-0.5 flex size-6 items-center justify-center rounded-full border-2 border-white bg-[#15803d] text-white"
                title="New photo ready — remember to save"
              >
                <Check className="size-3" aria-hidden="true" />
                <span className="sr-only">New photo ready to save</span>
              </span>
            ) : null}
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h2 className="truncate font-display text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink">
              {displayName}
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                id="profile-avatar"
                name="image"
                type="file"
                accept={PROFILE_IMAGE_ACCEPT}
                onChange={handleFileSelection}
                disabled={saving || avatarUploading}
                className="sr-only"
                aria-invalid={avatarError ? true : undefined}
                aria-describedby={avatarError ? "profile-avatar-error" : undefined}
              />
              <button
                type="button"
                onClick={openFilePicker}
                disabled={saving || avatarUploading}
                className="inline-flex h-8 cursor-pointer items-center justify-center rounded-md border border-line bg-page px-3.5 text-[11px] leading-4 font-semibold tracking-[0.3px] whitespace-nowrap text-ink transition-colors outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand/45 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {avatarUploading ? (
                  <>
                    <LoaderCircle
                      className="mr-1.5 size-3.5 animate-spin"
                      aria-hidden="true"
                    />
                    Uploading photo…
                  </>
                ) : (
                  "Upload New Photo (ImgBB)"
                )}
              </button>

              <RoleBadge role={user?.role ?? "Patient"} />

              {avatarPreview ? (
                <span className="inline-flex h-[22px] items-center gap-1 rounded-full border border-[#86efac] bg-[#dcfce7] px-2.5 text-[11px] leading-4 font-semibold tracking-[0.2px] text-[#14532d] dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
                  <CheckCircle2 className="size-3" aria-hidden="true" />
                  New photo pending save
                </span>
              ) : null}

              {avatarFile && avatarPreview ? (
                <button
                  type="button"
                  onClick={() => void handleAvatarChange(null)}
                  disabled={saving || avatarUploading}
                  className="text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink-muted underline-offset-2 hover:text-ink hover:underline disabled:opacity-60"
                >
                  Remove photo
                </button>
              ) : null}
            </div>

            {avatarError ? (
              <FieldError id="profile-avatar-error">{avatarError}</FieldError>
            ) : (
              <p className="text-xs leading-[18px] text-ink-muted">
                JPG, PNG, WebP or GIF, up to 5MB. Your photo uploads to ImgBB
                first — then save changes to apply it.
              </p>
            )}
          </div>
        </div>

        {/* Name & phone */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor="profile-name" className={labelClass}>
              Full Name
            </label>
            <input
              id="profile-name"
              name="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                if (errors.name || errors.form) {
                  setErrors((prev) => ({
                    ...prev,
                    name: undefined,
                    form: undefined,
                  }))
                }
              }}
              placeholder="e.g. Ayesha Rahman"
              autoComplete="name"
              maxLength={80}
              disabled={saving}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "profile-name-error" : undefined}
              className={inputClass}
            />
            {errors.name ? (
              <FieldError id="profile-name-error">{errors.name}</FieldError>
            ) : null}
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor="profile-phone" className={labelClass}>
              Phone Number
            </label>
            <input
              id="profile-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value)
                if (errors.phone || errors.form) {
                  setErrors((prev) => ({
                    ...prev,
                    phone: undefined,
                    form: undefined,
                  }))
                }
              }}
              placeholder="+880 1712-345678"
              autoComplete="tel"
              maxLength={20}
              disabled={saving}
              aria-invalid={errors.phone ? true : undefined}
              aria-describedby={
                errors.phone ? "profile-phone-error" : undefined
              }
              className={inputClass}
            />
            {errors.phone ? (
              <FieldError id="profile-phone-error">{errors.phone}</FieldError>
            ) : null}
          </div>
        </div>

        {/* Bio */}
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="profile-bio" className={labelClass}>
              Medical Bio / Allergies Note
            </label>
            <span
              className={cn(
                "text-[11px] leading-4 tabular-nums",
                bio.length > BIO_MAX - 20
                  ? "font-semibold text-terracotta"
                  : "text-ink-muted"
              )}
            >
              {bio.length}/{BIO_MAX}
            </span>
          </div>
          <textarea
            id="profile-bio"
            name="bio"
            rows={3}
            maxLength={BIO_MAX}
            value={bio}
            onChange={(event) => {
              setBio(event.target.value)
              if (errors.bio || errors.form) {
                setErrors((prev) => ({
                  ...prev,
                  bio: undefined,
                  form: undefined,
                }))
              }
            }}
            placeholder="e.g. No known drug allergies. Managing mild seasonal asthma."
            aria-invalid={errors.bio ? true : undefined}
            aria-describedby={
              errors.bio ? "profile-bio-error" : "profile-bio-hint"
            }
            disabled={saving}
            className={cn(textareaClass, "min-h-[81px]")}
          />
          {errors.bio ? (
            <FieldError id="profile-bio-error">{errors.bio}</FieldError>
          ) : null}
          <p id="profile-bio-hint" className="text-xs leading-[18px] text-ink-muted">
            Optional. Allergies, ongoing conditions, or context specialists
            should know before a consultation.
          </p>
        </div>

        {/* Footer */}
        <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-1.5 text-[11px] leading-4 text-ink-muted">
            <ShieldCheck
              className="mt-px size-3.5 shrink-0 text-[#15803d]"
              aria-hidden="true"
            />
            <span>
              Saved to your HealLink account through the users API.
              {dirty ? (
                <span className="font-semibold text-terracotta">
                  {" "}
                  You have unsaved changes.
                </span>
              ) : null}
            </span>
          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={handleReset}
              disabled={!dirty || saving || avatarUploading}
              className={buttonClass("outline", "md", "h-9 gap-1.5 px-3.5")}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Discard changes
            </button>
            <button
              type="submit"
              disabled={saving || avatarUploading}
              className={buttonClass(
                "primary",
                "md",
                "h-9 gap-1.5 px-4 text-xs tracking-[0.2px]"
              )}
            >
              {saving || avatarUploading ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Check className="size-4" aria-hidden="true" />
              )}
              {saving
                ? "Saving..."
                : avatarUploading
                  ? "Uploading photo..."
                  : "Save Profile Changes"}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
