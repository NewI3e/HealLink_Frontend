"use client"

import * as React from "react"
import Link from "next/link"
import {
  AlertCircle,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  ChevronDown,
  Clock,
  ExternalLink,
  FileText,
  LoaderCircle,
  Plus,
  RefreshCw,
  ShieldAlert,
  Stethoscope,
  Upload,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { useAuth } from "@/components/auth-provider"
import { emitDoctorProfileChange } from "@/components/dashboard/operator/use-doctor-profile"
import {
  FieldError,
  Reveal,
  buttonClass,
  inputClass,
  labelClass,
  textareaClass,
} from "@/components/dashboard/ui"
import {
  ApiError,
  departmentApi,
  doctorApi,
  uploadApi,
  type BackendDepartment,
  type BackendDoctor,
  type DoctorProfilePayload,
} from "@/lib/api"
import { cn } from "@/lib/utils"

const BMDC_REGEX = /^BMDC-(?:[A-Z]-)?\d{4,7}$/
const MAX_SUB_SPECIALTIES = 30
const MAX_SUB_SPECIALTY_LENGTH = 60
const MAX_PDF_BYTES = 10 * 1024 * 1024
const ABOUT_MAX = 2000

type FormErrors = {
  departmentId?: string
  specialty?: string
  qualifications?: string
  subSpecialty?: string
  clinicName?: string
  clinicCity?: string
  baseFee?: string
  registrationNo?: string
  experienceYears?: string
  about?: string
  licenseDoc?: string
  form?: string
}

function getIdString(value: string | { _id: string } | undefined): string {
  if (!value) return ""
  return typeof value === "string" ? value : value._id
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback
}

function extractFileNameFromUrl(url: string): string {
  if (!url) return ""

  try {
    const pathname = new URL(url).pathname
    const raw = pathname.split("/").pop() ?? ""
    return decodeURIComponent(raw)
  } catch {
    return url.split("/").pop() ?? "license.pdf"
  }
}

function VerificationNotice({ doctor }: { doctor: BackendDoctor | null }) {
  if (!doctor) {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-line bg-surface px-4 py-3 text-[13px] leading-5 text-ink-muted">
        <Clock className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
        <p>
          Complete your primary department, qualifications, BMDC registration
          number, and license certificate below to submit your specialist
          profile for verification.
        </p>
      </div>
    )
  }

  if (doctor.isSuspended) {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13px] leading-5 text-[#991b1b] dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
        <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          This specialist profile is currently <strong>suspended</strong>. You
          can keep your details updated here while an administrator reviews your
          account.
        </p>
      </div>
    )
  }

  if (doctor.verificationStatus === "REJECTED") {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13px] leading-5 text-[#991b1b] dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          Your previous verification request was <strong>rejected</strong>.
          Update your BMDC registration number or upload a clearer license PDF,
          then save to resubmit for review.
        </p>
      </div>
    )
  }

  if (doctor.isVerified || doctor.verificationStatus === "APPROVED") {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3 text-[13px] leading-5 text-[#14532d] dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
        <BadgeCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          Your profile is <strong>verified</strong>. Updating your specialty
          tags, fee, or clinic details keeps your public listing current.
        </p>
      </div>
    )
  }

  return (
    <div className="flex items-start gap-3 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-4 py-3 text-[13px] leading-5 text-[#78350f] dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
      <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p>
        Your specialist profile is <strong>pending review</strong> by a HealLink
        administrator. Make sure your BMDC number and license PDF are attached.
      </p>
    </div>
  )
}

function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading clinic profile">
      <div className="h-[238px] animate-pulse rounded-lg border border-line bg-card p-6">
        <div className="h-5 w-64 rounded bg-surface" />
        <div className="mt-2 h-4 w-96 max-w-full rounded bg-surface" />
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="h-10 rounded bg-surface" />
          <div className="h-10 rounded bg-surface" />
        </div>
        <div className="mt-5 h-7 w-72 max-w-full rounded-full bg-surface" />
      </div>
      <div className="h-[280px] animate-pulse rounded-lg border border-line bg-card p-6">
        <div className="h-5 w-72 rounded bg-surface" />
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="h-10 rounded bg-surface" />
          <div className="h-10 rounded bg-surface" />
          <div className="h-10 rounded bg-surface" />
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="h-10 rounded bg-surface" />
          <div className="h-12 rounded bg-surface" />
        </div>
      </div>
    </div>
  )
}

export function ClinicProfileView() {
  const { user } = useAuth()
  const pdfInputRef = React.useRef<HTMLInputElement>(null)

  const [departments, setDepartments] = React.useState<BackendDepartment[]>([])
  const [doctor, setDoctor] = React.useState<BackendDoctor | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = React.useState(0)

  const [departmentId, setDepartmentId] = React.useState("")
  const [specialty, setSpecialty] = React.useState("")
  const [qualifications, setQualifications] = React.useState("")
  const [subSpecialties, setSubSpecialties] = React.useState<string[]>([])
  const [tagInput, setTagInput] = React.useState("")

  const [clinicName, setClinicName] = React.useState("")
  const [clinicCity, setClinicCity] = React.useState("")
  const [clinicAddress, setClinicAddress] = React.useState("")
  const [clinicPhone, setClinicPhone] = React.useState("")
  const [baseFee, setBaseFee] = React.useState("")
  const [registrationNo, setRegistrationNo] = React.useState("")
  const [experienceYears, setExperienceYears] = React.useState("")
  const [about, setAbout] = React.useState("")

  const [licenseDocUrl, setLicenseDocUrl] = React.useState("")
  const [licenseDocName, setLicenseDocName] = React.useState("")
  const [uploadingPdf, setUploadingPdf] = React.useState(false)

  const [errors, setErrors] = React.useState<FormErrors>({})
  const [saving, setSaving] = React.useState(false)

  const hydrateFromDoctor = React.useCallback((doc: BackendDoctor | null) => {
    setDoctor(doc)
    if (!doc) return

    setDepartmentId(getIdString(doc.departmentId))
    setSpecialty(doc.specialty ?? "")
    setQualifications(doc.qualifications ?? "")
    setSubSpecialties(Array.isArray(doc.subSpecialties) ? doc.subSpecialties : [])
    setClinicName(doc.clinic?.name ?? "")
    setClinicCity(doc.clinic?.city ?? "")
    setClinicAddress(doc.clinic?.address ?? "")
    setClinicPhone(doc.clinic?.phone ?? "")
    setBaseFee(
      typeof doc.baseFee === "number" && Number.isFinite(doc.baseFee) && doc.baseFee > 0
        ? String(doc.baseFee)
        : doc.baseFee === 0
          ? "0"
          : ""
    )
    setRegistrationNo(doc.registrationNo ?? "")
    setExperienceYears(
      typeof doc.experienceYears === "number" && Number.isFinite(doc.experienceYears)
        ? String(doc.experienceYears)
        : ""
    )
    setAbout(doc.about ?? "")
    setLicenseDocUrl(doc.licenseDocUrl ?? "")
    setLicenseDocName(
      doc.licenseDocUrl ? extractFileNameFromUrl(doc.licenseDocUrl) : ""
    )
  }, [])

  React.useEffect(() => {
    const userId = user?.id
    if (!userId) return

    let active = true

    Promise.all([departmentApi.list(), doctorApi.me(userId)])
      .then(([deptList, existingDoctor]) => {
        if (!active) return
        const activeDepts = deptList.filter((dept) => dept.isActive !== false)
        setDepartments(activeDepts)

        if (existingDoctor) {
          hydrateFromDoctor(existingDoctor)
          emitDoctorProfileChange(existingDoctor)
        } else if (activeDepts.length > 0) {
          setDepartmentId((prev) => prev || activeDepts[0]._id)
        }
        setLoadError(null)
      })
      .catch((error) => {
        if (!active) return
        setLoadError(
          getErrorMessage(
            error,
            "Unable to load your clinic profile. Make sure the backend server is running."
          )
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [user?.id, reloadNonce, hydrateFromDoctor])

  const selectedDepartment = React.useMemo(
    () => departments.find((dept) => dept._id === departmentId) ?? null,
    [departments, departmentId]
  )

  function clearError(field: keyof FormErrors) {
    setErrors((prev) => {
      if (!prev[field] && !prev.form) return prev
      return { ...prev, [field]: undefined, form: undefined }
    })
  }

  function handleAddTag() {
    const trimmed = tagInput.trim()

    if (!trimmed) {
      setErrors((prev) => ({
        ...prev,
        subSpecialty: "Enter a sub-specialty or condition before adding.",
      }))
      return
    }

    if (trimmed.length > MAX_SUB_SPECIALTY_LENGTH) {
      setErrors((prev) => ({
        ...prev,
        subSpecialty: `Keep each tag under ${MAX_SUB_SPECIALTY_LENGTH} characters.`,
      }))
      return
    }

    if (subSpecialties.length >= MAX_SUB_SPECIALTIES) {
      setErrors((prev) => ({
        ...prev,
        subSpecialty: `You can add at most ${MAX_SUB_SPECIALTIES} sub-specialties.`,
      }))
      return
    }

    const exists = subSpecialties.some(
      (item) => item.toLowerCase() === trimmed.toLowerCase()
    )

    if (exists) {
      setErrors((prev) => ({
        ...prev,
        subSpecialty: `"${trimmed}" is already added.`,
      }))
      return
    }

    setSubSpecialties((prev) => [...prev, trimmed])
    setTagInput("")
    clearError("subSpecialty")
  }

  function handleRemoveTag(target: string) {
    setSubSpecialties((prev) => prev.filter((item) => item !== target))
    clearError("subSpecialty")
  }

  async function handlePdfSelection(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0]
    event.target.value = ""

    if (!file) return

    clearError("licenseDoc")

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf")

    if (!isPdf) {
      setErrors((prev) => ({
        ...prev,
        licenseDoc: "Please choose a valid PDF file.",
      }))
      return
    }

    if (file.size > MAX_PDF_BYTES) {
      setErrors((prev) => ({
        ...prev,
        licenseDoc: "PDF file is too large. Maximum size is 10MB.",
      }))
      return
    }

    setUploadingPdf(true)

    try {
      const uploaded = await uploadApi.document(file)
      setLicenseDocUrl(uploaded.url)
      setLicenseDocName(uploaded.name || file.name)
      toast.success("License PDF uploaded", {
        description: "Click Save Specialty & Clinic Profile to attach it.",
      })
    } catch (error) {
      const message = getErrorMessage(
        error,
        "Couldn't upload your PDF certificate. Please try again."
      )
      setErrors((prev) => ({ ...prev, licenseDoc: message }))
      toast.error("PDF upload failed", { description: message })
    } finally {
      setUploadingPdf(false)
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!user?.id) {
      setErrors({
        form: "Missing user session ID. Please sign out and sign in again.",
      })
      return
    }

    const nextErrors: FormErrors = {}

    if (!departmentId) {
      nextErrors.departmentId = "Select your primary department."
    }

    const trimmedReg = registrationNo.trim().toUpperCase()
    if (trimmedReg && !BMDC_REGEX.test(trimmedReg)) {
      nextErrors.registrationNo =
        "Use a valid BMDC format, e.g. BMDC-12345 or BMDC-A-34102."
    }

    const parsedFee = baseFee.trim() === "" ? 0 : Number(baseFee)
    if (!Number.isFinite(parsedFee) || parsedFee < 0 || parsedFee > 100000) {
      nextErrors.baseFee = "Enter a valid fee between 0 and 100,000."
    }

    const parsedExp =
      experienceYears.trim() === "" ? 0 : Number(experienceYears)
    if (
      !Number.isFinite(parsedExp) ||
      !Number.isInteger(parsedExp) ||
      parsedExp < 0 ||
      parsedExp > 80
    ) {
      nextErrors.experienceYears = "Enter a whole number between 0 and 80."
    }

    if (qualifications.trim().length > 300) {
      nextErrors.qualifications = "Qualifications cannot exceed 300 characters."
    }

    if (specialty.trim().length > 120) {
      nextErrors.specialty = "Specialty cannot exceed 120 characters."
    }

    if (clinicName.trim().length > 120) {
      nextErrors.clinicName = "Clinic name cannot exceed 120 characters."
    }

    if (clinicCity.trim().length > 80) {
      nextErrors.clinicCity = "City cannot exceed 80 characters."
    }

    if (about.trim().length > ABOUT_MAX) {
      nextErrors.about = `About cannot exceed ${ABOUT_MAX} characters.`
    }

    // If the user typed a tag and forgot to click "Add Tag", fold it in cleanly.
    let nextSubSpecialties = subSpecialties
    const pendingTag = tagInput.trim()

    if (pendingTag) {
      if (pendingTag.length > MAX_SUB_SPECIALTY_LENGTH) {
        nextErrors.subSpecialty = `Keep each tag under ${MAX_SUB_SPECIALTY_LENGTH} characters.`
      } else {
        const alreadyAdded = subSpecialties.some(
          (item) => item.toLowerCase() === pendingTag.toLowerCase()
        )
        if (!alreadyAdded) {
          if (subSpecialties.length >= MAX_SUB_SPECIALTIES) {
            nextErrors.subSpecialty = `You can add at most ${MAX_SUB_SPECIALTIES} sub-specialties.`
          } else {
            nextSubSpecialties = [...subSpecialties, pendingTag]
          }
        }
      }
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const payload: DoctorProfilePayload = {
      userId: user.id,
      departmentId,
      specialty: specialty.trim() || selectedDepartment?.name || "",
      subSpecialties: nextSubSpecialties,
      qualifications: qualifications.trim(),
      registrationNo: trimmedReg,
      baseFee: Math.round(parsedFee * 100) / 100,
      experienceYears: parsedExp,
      about: about.trim(),
      licenseDocUrl: licenseDocUrl.trim(),
      clinic: {
        name: clinicName.trim(),
        city: clinicCity.trim(),
        address: clinicAddress.trim(),
        phone: clinicPhone.trim(),
      },
    }

    setSaving(true)

    try {
      const saved = await doctorApi.save(payload)
      hydrateFromDoctor(saved)
      setTagInput("")
      emitDoctorProfileChange(saved)
      toast.success("Specialty & clinic profile saved", {
        description: `Primary department: ${saved.departmentName}${
          saved.subSpecialties?.length
            ? ` · ${saved.subSpecialties.length} sub-specialt${
                saved.subSpecialties.length === 1 ? "y" : "ies"
              }`
            : ""
        }`,
      })
    } catch (error) {
      const message = getErrorMessage(
        error,
        "Couldn't save your clinic profile. Please try again."
      )
      setErrors({ form: message })
      toast.error("Save failed", { description: message })
    } finally {
      setSaving(false)
    }
  }

  const effectiveLoadError = !user?.id
    ? "We couldn't find your account ID in this session. Please log out and sign in again."
    : loadError
  const effectiveLoading = Boolean(user?.id && loading)

  if (effectiveLoading) {
    return <ProfileSkeleton />
  }

  if (effectiveLoadError) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-lg border border-[#fecaca] bg-[#fef2f2] p-6 text-[#991b1b] dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-200">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-display text-base font-semibold">
              Couldn&apos;t load your clinic profile
            </h2>
            <p className="mt-1 text-sm leading-5 opacity-90">
              {effectiveLoadError}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setLoading(true)
            setLoadError(null)
            setReloadNonce((n) => n + 1)
          }}
          className={buttonClass("outline", "sm")}
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Try again
        </button>
      </div>
    )
  }

  const busy = saving || uploadingPdf

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <Reveal delay={0.02}>
        <VerificationNotice doctor={doctor} />
      </Reveal>

      {errors.form ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13px] leading-5 text-[#991b1b] dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-200"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{errors.form}</p>
        </div>
      ) : null}

      {/* Card 1: Medical Specialties & Clinical Focus */}
      <Reveal delay={0.06}>
        <section className="rounded-lg border border-line bg-card p-5 sm:p-6">
          <div className="flex flex-col gap-1">
            <h2 className="flex items-center gap-2 font-display text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink">
              <Stethoscope
                className="size-[18px] shrink-0 text-brand"
                aria-hidden="true"
              />
              Medical Specialties &amp; Clinical Focus
            </h2>
            <p className="text-[13px] leading-5 text-ink-muted">
              Select your primary department and add sub-specialties so patients
              and the AI Health Assistant can match with you.
            </p>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="clinic-department" className={labelClass}>
                Primary Department / Specialty
              </label>
              <div className="relative">
                <select
                  id="clinic-department"
                  value={departmentId}
                  onChange={(event) => {
                    const nextId = event.target.value
                    setDepartmentId(nextId)
                    clearError("departmentId")
                  }}
                  disabled={busy || departments.length === 0}
                  aria-invalid={errors.departmentId ? true : undefined}
                  aria-describedby={
                    errors.departmentId ? "clinic-department-error" : undefined
                  }
                  className={cn(
                    inputClass,
                    "cursor-pointer appearance-none pr-9"
                  )}
                >
                  <option value="">Select a department</option>
                  {departments.map((dept) => (
                    <option key={dept._id} value={dept._id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
              </div>
              {errors.departmentId ? (
                <FieldError id="clinic-department-error">
                  {errors.departmentId}
                </FieldError>
              ) : null}
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="clinic-qualifications" className={labelClass}>
                Degrees &amp; Qualifications
              </label>
              <input
                id="clinic-qualifications"
                type="text"
                value={qualifications}
                maxLength={300}
                onChange={(event) => {
                  setQualifications(event.target.value)
                  clearError("qualifications")
                }}
                placeholder="MBBS, MD (Cardiology), FCPS"
                disabled={busy}
                aria-invalid={errors.qualifications ? true : undefined}
                className={inputClass}
              />
              {errors.qualifications ? (
                <FieldError>{errors.qualifications}</FieldError>
              ) : null}
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="clinic-sub-specialty" className={labelClass}>
                Sub-Specialties &amp; Conditions Treated
              </label>
              <span className="text-[11px] leading-4 text-ink-muted">
                {subSpecialties.length}/{MAX_SUB_SPECIALTIES} tags
              </span>
            </div>

            {subSpecialties.length > 0 ? (
              <ul
                aria-label="Added sub-specialties"
                className="flex flex-wrap gap-2"
              >
                {subSpecialties.map((tag) => (
                  <li
                    key={tag}
                    className="inline-flex h-7 items-center gap-1.5 rounded-full border border-brand/20 bg-brand-soft px-3 text-xs leading-4 font-semibold text-brand"
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      disabled={busy}
                      aria-label={`Remove ${tag}`}
                      className="-mr-1 inline-flex size-4 cursor-pointer items-center justify-center rounded-full text-brand/75 transition-colors outline-none hover:bg-brand/15 hover:text-brand focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed"
                    >
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs leading-4 text-ink-muted/80">
                No sub-specialties added yet. Add conditions you treat, like
                Hypertension, Echocardiography, or Arrhythmia.
              </p>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                id="clinic-sub-specialty"
                type="text"
                value={tagInput}
                maxLength={MAX_SUB_SPECIALTY_LENGTH}
                onChange={(event) => {
                  setTagInput(event.target.value)
                  if (errors.subSpecialty) clearError("subSpecialty")
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault()
                    handleAddTag()
                  }
                }}
                placeholder="Add sub-specialty (e.g. Heart Failure)..."
                disabled={busy}
                aria-invalid={errors.subSpecialty ? true : undefined}
                className={cn(inputClass, "sm:max-w-[360px]")}
              />
              <button
                type="button"
                onClick={handleAddTag}
                disabled={busy}
                className={buttonClass(
                  "outline",
                  "md",
                  "h-[39px] px-4 sm:w-auto"
                )}
              >
                <Plus className="size-4" aria-hidden="true" />
                Add Tag
              </button>
            </div>
            {errors.subSpecialty ? (
              <FieldError>{errors.subSpecialty}</FieldError>
            ) : null}
          </div>
        </section>
      </Reveal>

      {/* Card 2: Clinic Affiliation & License Verification */}
      <Reveal delay={0.12}>
        <section className="rounded-lg border border-line bg-card p-5 sm:p-6">
          <div className="flex flex-col gap-1">
            <h2 className="flex items-center gap-2 font-display text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink">
              <Building2
                className="size-[18px] shrink-0 text-brand"
                aria-hidden="true"
              />
              Clinic Affiliation &amp; License Verification
            </h2>
            <p className="text-[13px] leading-5 text-ink-muted">
              Your clinic location, default fee, and BMDC license appear on
              invoices and help admins verify your specialist badge.
            </p>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="clinic-name" className={labelClass}>
                Clinic / Hospital Name
              </label>
              <input
                id="clinic-name"
                type="text"
                value={clinicName}
                maxLength={120}
                onChange={(event) => {
                  setClinicName(event.target.value)
                  clearError("clinicName")
                }}
                placeholder="HeartCare Institute"
                disabled={busy}
                className={inputClass}
              />
              {errors.clinicName ? (
                <FieldError>{errors.clinicName}</FieldError>
              ) : null}
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="clinic-city" className={labelClass}>
                City / Location
              </label>
              <input
                id="clinic-city"
                type="text"
                value={clinicCity}
                maxLength={80}
                onChange={(event) => {
                  setClinicCity(event.target.value)
                  clearError("clinicCity")
                }}
                placeholder="Dhaka"
                disabled={busy}
                className={inputClass}
              />
              {errors.clinicCity ? (
                <FieldError>{errors.clinicCity}</FieldError>
              ) : null}
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="clinic-fee" className={labelClass}>
                Default Fee (USD)
              </label>
              <input
                id="clinic-fee"
                type="number"
                inputMode="decimal"
                min={0}
                max={100000}
                step="any"
                value={baseFee}
                onChange={(event) => {
                  setBaseFee(event.target.value)
                  clearError("baseFee")
                }}
                placeholder="65"
                disabled={busy}
                aria-invalid={errors.baseFee ? true : undefined}
                className={inputClass}
              />
              {errors.baseFee ? (
                <FieldError>{errors.baseFee}</FieldError>
              ) : null}
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2 md:items-start">
            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="clinic-registration-no" className={labelClass}>
                Medical License / BMDC Reg #
              </label>
              <input
                id="clinic-registration-no"
                type="text"
                value={registrationNo}
                onChange={(event) => {
                  setRegistrationNo(event.target.value.toUpperCase())
                  clearError("registrationNo")
                }}
                placeholder="BMDC-A-34102"
                disabled={busy}
                aria-invalid={errors.registrationNo ? true : undefined}
                className={cn(inputClass, "font-mono")}
              />
              {errors.registrationNo ? (
                <FieldError>{errors.registrationNo}</FieldError>
              ) : (
                <p className="text-[11px] leading-4 text-ink-muted">
                  Format: BMDC-12345 or BMDC-A-34102 (printed on invoices).
                </p>
              )}
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <span className={labelClass}>License Certificate (PDF)</span>
              <input
                ref={pdfInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={handlePdfSelection}
                className="sr-only"
                aria-label="Upload license certificate PDF"
              />
              <div className="flex min-h-[39px] flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-page px-3 py-1.5">
                <div className="flex min-w-0 items-center gap-2">
                  <FileText
                    className="size-4 shrink-0 text-ink-muted"
                    aria-hidden="true"
                  />
                  {licenseDocUrl ? (
                    <a
                      href={licenseDocUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-w-0 items-center gap-1 text-xs leading-4 font-semibold text-brand underline-offset-4 hover:underline"
                    >
                      <span className="truncate max-w-[180px] sm:max-w-[220px]">
                        {licenseDocName || "View License PDF"}
                      </span>
                      <ExternalLink
                        className="size-3 shrink-0"
                        aria-hidden="true"
                      />
                    </a>
                  ) : (
                    <span className="truncate text-xs leading-4 text-ink-muted">
                      No PDF uploaded yet
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => pdfInputRef.current?.click()}
                  disabled={busy}
                  className={buttonClass("outline", "sm", "h-7 px-3")}
                >
                  {uploadingPdf ? (
                    <>
                      <LoaderCircle
                        className="size-3.5 animate-spin"
                        aria-hidden="true"
                      />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="size-3.5" aria-hidden="true" />
                      {licenseDocUrl ? "Upload New PDF" : "Upload PDF"}
                    </>
                  )}
                </button>
              </div>
              {errors.licenseDoc ? (
                <FieldError>{errors.licenseDoc}</FieldError>
              ) : (
                <p className="text-[11px] leading-4 text-ink-muted">
                  PDF only, up to 10MB.
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 grid gap-4 border-t border-line pt-4 md:grid-cols-3">
            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="clinic-specialty-title" className={labelClass}>
                Specialty Display Title{" "}
                <span className="font-normal text-ink-muted">(optional)</span>
              </label>
              <input
                id="clinic-specialty-title"
                type="text"
                value={specialty}
                maxLength={120}
                onChange={(event) => {
                  setSpecialty(event.target.value)
                  clearError("specialty")
                }}
                placeholder={
                  selectedDepartment?.name
                    ? `e.g. Interventional ${selectedDepartment.name}`
                    : "e.g. Interventional Cardiologist"
                }
                disabled={busy}
                className={inputClass}
              />
              {errors.specialty ? (
                <FieldError>{errors.specialty}</FieldError>
              ) : null}
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="clinic-experience" className={labelClass}>
                Experience (Years)
              </label>
              <input
                id="clinic-experience"
                type="number"
                inputMode="numeric"
                min={0}
                max={80}
                step={1}
                value={experienceYears}
                onChange={(event) => {
                  setExperienceYears(event.target.value)
                  clearError("experienceYears")
                }}
                placeholder="8"
                disabled={busy}
                aria-invalid={errors.experienceYears ? true : undefined}
                className={inputClass}
              />
              {errors.experienceYears ? (
                <FieldError>{errors.experienceYears}</FieldError>
              ) : null}
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="clinic-phone" className={labelClass}>
                Clinic Phone{" "}
                <span className="font-normal text-ink-muted">(optional)</span>
              </label>
              <input
                id="clinic-phone"
                type="tel"
                value={clinicPhone}
                maxLength={20}
                onChange={(event) => setClinicPhone(event.target.value)}
                placeholder="+880 2-5555-0192"
                disabled={busy}
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="clinic-address" className={labelClass}>
                Clinic Street Address{" "}
                <span className="font-normal text-ink-muted">(optional)</span>
              </label>
              <input
                id="clinic-address"
                type="text"
                value={clinicAddress}
                maxLength={200}
                onChange={(event) => setClinicAddress(event.target.value)}
                placeholder="House 14, Road 7, Dhanmondi"
                disabled={busy}
                className={inputClass}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="clinic-about" className={labelClass}>
                  Clinical Summary / About{" "}
                  <span className="font-normal text-ink-muted">(optional)</span>
                </label>
                <span className="text-[11px] leading-4 text-ink-muted">
                  {about.length}/{ABOUT_MAX}
                </span>
              </div>
              <textarea
                id="clinic-about"
                rows={2}
                maxLength={ABOUT_MAX}
                value={about}
                onChange={(event) => {
                  setAbout(event.target.value)
                  clearError("about")
                }}
                placeholder="Briefly describe your clinical focus and patient care approach..."
                disabled={busy}
                className={textareaClass}
              />
              {errors.about ? <FieldError>{errors.about}</FieldError> : null}
            </div>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <Link
              href="/profile"
              className="inline-flex items-center gap-1 rounded text-xs leading-4 font-semibold text-ink-muted transition-colors outline-none hover:text-brand focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              Edit account name, photo &amp; bio
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>

            <button
              type="submit"
              disabled={busy}
              className={buttonClass(
                "primary",
                "md",
                "h-10 w-full px-5 sm:w-auto"
              )}
            >
              {saving ? (
                <>
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                  Saving profile...
                </>
              ) : (
                "Save Specialty & Clinic Profile"
              )}
            </button>
          </div>
        </section>
      </Reveal>
    </form>
  )
}
