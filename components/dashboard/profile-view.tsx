"use client"

import * as React from "react"
import {
  AlertCircle,
  Check,
  CheckCircle2,
  LoaderCircle,
  Mail,
  Phone,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserRound,
  UserRoundCog,
} from "lucide-react"
import { toast } from "sonner"

import { ImageUploadField } from "@/components/auth/image-upload-field"
import { TextField } from "@/components/auth/text-field"
import { normalizeAuthUser, useAuth } from "@/components/auth-provider"
import {
  FieldError,
  InitialsAvatar,
  PageHeader,
  Panel,
  Reveal,
  RoleBadge,
  buttonClass,
  textareaClass,
} from "@/components/dashboard/ui"
import {
  ApiError,
  uploadApi,
  userApi,
  type UpdateUserPayload,
} from "@/lib/api"
import { cn } from "@/lib/utils"

type ProfileErrors = {
  name?: string
  phone?: string
  bio?: string
  form?: string
}

const BIO_MAX = 500

const PROFILE_TIPS = [
  "Use your real name so specialists can match you to your bookings.",
  "Keep a phone number on file so the care desk can reach you about schedule changes.",
  "Add a short bio so specialists know your context before a consultation.",
]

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
      <PageHeader
        eyebrow="Account"
        title="Profile Settings"
        description="Manage the name, photo, phone number and bio shown across your HealLink dashboard. Your email stays fixed because it is how you sign in."
      />

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,330px)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Reveal delay={0.05}>
            <Panel className="overflow-hidden" contentClassName="p-5 sm:p-6">
              <div className="flex flex-col items-center text-center">
                <div className="relative">
                  <InitialsAvatar
                    name={displayName}
                    image={displayedAvatar}
                    className={cn(
                      "size-24 text-xl ring-4 ring-brand-soft/50",
                      avatarUploading && "opacity-70"
                    )}
                    textClassName="text-2xl"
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
                      className="absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-full border-2 border-white bg-emerald-600 text-white"
                      title="New photo ready — remember to save"
                    >
                      <Check className="size-3.5" aria-hidden="true" />
                      <span className="sr-only">New photo ready to save</span>
                    </span>
                  ) : null}
                </div>

                <h2 className="mt-4 font-display text-xl leading-7 font-semibold tracking-[-0.4px] text-ink">
                  {displayName}
                </h2>
                <p className="mt-0.5 max-w-full text-[13px] leading-5 break-all text-ink-muted">
                  {user?.email ?? "No email on file"}
                </p>

                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <RoleBadge role={user?.role ?? "Patient"} />
                  {avatarPreview ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] leading-4 font-semibold text-emerald-700">
                      <CheckCircle2 className="size-3" aria-hidden="true" />
                      New photo pending save
                    </span>
                  ) : null}
                </div>
              </div>

              <dl className="mt-5 flex flex-col gap-3 border-t border-line/60 pt-4">
                <div className="flex items-start justify-between gap-4">
                  <dt className="shrink-0 text-[11px] leading-4 font-semibold tracking-[0.08em] text-ink-muted/80 uppercase">
                    Phone
                  </dt>
                  <dd className="min-w-0 text-right text-[13px] leading-5 font-medium break-words text-ink">
                    {phone.trim() || (
                      <span className="font-normal text-ink-muted/60">
                        Not added
                      </span>
                    )}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="shrink-0 text-[11px] leading-4 font-semibold tracking-[0.08em] text-ink-muted/80 uppercase">
                    Bio
                  </dt>
                  <dd className="min-w-0 text-right text-[13px] leading-5 break-words text-ink">
                    {bio.trim() || (
                      <span className="text-ink-muted/60">Not added yet</span>
                    )}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="shrink-0 text-[11px] leading-4 font-semibold tracking-[0.08em] text-ink-muted/80 uppercase">
                    Account
                  </dt>
                  <dd className="min-w-0 text-right text-[13px] leading-5 font-medium text-ink">
                    {user?.role === "Doctor"
                      ? "Specialist workspace"
                      : `${user?.role ?? "Patient"} workspace`}
                  </dd>
                </div>
              </dl>
            </Panel>
          </Reveal>

          <Reveal delay={0.12}>
            <section className="rounded-2xl border border-[#ecd3c4] bg-[#fbf5f0] p-5">
              <h2 className="flex items-center gap-2 font-display text-[15px] leading-5 font-semibold tracking-[-0.2px] text-ink">
                <Sparkles
                  className="size-4 shrink-0 text-terracotta"
                  aria-hidden="true"
                />
                Profile checklist
              </h2>
              <ul className="mt-3 flex flex-col gap-2.5">
                {PROFILE_TIPS.map((tip) => (
                  <li
                    key={tip}
                    className="flex items-start gap-2.5 text-[13px] leading-5 text-ink-muted"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2 size-1.5 shrink-0 rounded-full bg-terracotta/80"
                    />
                    {tip}
                  </li>
                ))}
              </ul>
            </section>
          </Reveal>
        </div>

        <Reveal delay={0.1} className="min-w-0">
          <Panel
            title="Personal information"
            description="This is how you appear across HealLink."
            icon={UserRoundCog}
          >
            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex flex-col gap-5"
            >
              {errors.form ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-[13px] leading-5 text-red-700"
                >
                  <AlertCircle
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{errors.form}</span>
                </div>
              ) : null}

              <ImageUploadField
                id="profile-avatar"
                file={avatarFile}
                onChange={(file) => void handleAvatarChange(file)}
                error={avatarError}
                disabled={saving}
                uploading={avatarUploading}
                hint="JPG, PNG, WebP or GIF. Your photo uploads first — then save changes to apply it."
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  id="profile-name"
                  name="name"
                  label="Full name"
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
                  icon={UserRound}
                  error={errors.name}
                  disabled={saving}
                />

                <TextField
                  id="profile-phone"
                  name="phone"
                  label="Phone number"
                  type="tel"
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
                  inputMode="tel"
                  maxLength={20}
                  icon={Phone}
                  error={errors.phone}
                  hint="Optional — used for booking updates and care-desk calls."
                  disabled={saving}
                />
              </div>

              <TextField
                id="profile-email"
                name="email"
                type="email"
                label="Email address"
                value={user?.email ?? ""}
                readOnly
                disabled
                icon={Mail}
                placeholder="No email on file"
                hint="Your email is used to sign in and can't be changed here."
              />

              <div className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <label
                    htmlFor="profile-bio"
                    className="text-[13px] leading-4 font-semibold tracking-[0.1px] text-ink"
                  >
                    Short bio{" "}
                    <span className="font-normal text-ink-muted">
                      (optional)
                    </span>
                  </label>
                  <span
                    className={cn(
                      "text-[11px] leading-4 tabular-nums",
                      bio.length > BIO_MAX - 20
                        ? "font-semibold text-terracotta"
                        : "text-ink-muted/75"
                    )}
                  >
                    {bio.length}/{BIO_MAX}
                  </span>
                </div>
                <textarea
                  id="profile-bio"
                  name="bio"
                  rows={4}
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
                  placeholder="A sentence or two about you — for example, what you'd like your specialists to know before a visit."
                  aria-invalid={errors.bio ? true : undefined}
                  aria-describedby={
                    errors.bio ? "profile-bio-error" : "profile-bio-hint"
                  }
                  disabled={saving}
                  className={textareaClass}
                />
                {errors.bio ? (
                  <FieldError id="profile-bio-error">{errors.bio}</FieldError>
                ) : null}
                <p
                  id="profile-bio-hint"
                  className="text-xs leading-4 text-ink-muted"
                >
                  Optional. Shown on your profile to help specialists
                  understand your context before a consultation.
                </p>
              </div>

              <div className="flex flex-col gap-3 border-t border-line/60 pt-5 lg:flex-row lg:items-center lg:justify-between">
                <p className="flex items-start gap-1.5 text-[11px] leading-4 text-ink-muted">
                  <ShieldCheck
                    className="mt-px size-3.5 shrink-0 text-success"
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

                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={!dirty || saving || avatarUploading}
                    className={buttonClass("outline")}
                  >
                    <RotateCcw className="size-4" aria-hidden="true" />
                    Discard changes
                  </button>
                  <button
                    type="submit"
                    disabled={saving || avatarUploading}
                    className={buttonClass("primary")}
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
                        : "Save changes"}
                  </button>
                </div>
              </div>
            </form>
          </Panel>
        </Reveal>
      </div>
    </div>
  )
}
