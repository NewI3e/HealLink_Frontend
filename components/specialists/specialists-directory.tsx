"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import {
  AlertCircle,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  ChevronDown,
  LoaderCircle,
  RefreshCw,
  SearchX,
  Star,
} from "lucide-react"
import { toast } from "sonner"

import { useAuth } from "@/components/auth-provider"
import {
  ApiError,
  departmentApi,
  doctorApi,
  userApi,
  type BackendDepartment,
  type BackendDoctor,
  type BackendUser,
  type DoctorListMeta,
  type DoctorListParams,
} from "@/lib/api"
import { cn } from "@/lib/utils"

const PAGE_LIMIT = 12
const DEFAULT_CITIES = ["Dhaka", "Chattogram", "Sylhet", "Rajshahi", "Khulna"]

type SortOption = NonNullable<DoctorListParams["sort"]>

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: "rating", label: "Highest Rated" },
  { value: "fee_asc", label: "Fee: Low to High" },
  { value: "fee_desc", label: "Fee: High to Low" },
  { value: "experience", label: "Most Experienced" },
  { value: "newest", label: "Newest" },
]

function getPopulatedUser(doctor: BackendDoctor): BackendUser | null {
  return typeof doctor.userId === "object" && doctor.userId
    ? doctor.userId
    : null
}

function getDoctorName(doctor: BackendDoctor): string {
  const user = getPopulatedUser(doctor)
  return user?.name?.trim() || "Medical Specialist"
}

function getDoctorImage(doctor: BackendDoctor): string | null {
  const user = getPopulatedUser(doctor)
  return user?.image?.trim() || null
}

function getInitials(name: string): string {
  const parts = name
    .replace(/^(dr|prof|mr|mrs|ms|md)\.?\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

function formatMoney(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe)
}

function buildPageNumbers(current: number, total: number): number[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, index) => index + 1)
  }

  const start = Math.max(1, Math.min(current - 2, total - 4))
  return Array.from({ length: 5 }, (_, index) => start + index)
}

function DoctorAvatar({ name, image }: { name: string; image: string | null }) {
  const [failed, setFailed] = React.useState(false)
  const showImage = Boolean(image && !failed)

  return (
    <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-brand-soft text-sm font-semibold text-brand sm:size-[60px]">
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- doctor avatars may come from ImgBB or external OAuth URLs
        <img
          src={image as string}
          alt={name}
          loading="lazy"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{getInitials(name) || "DR"}</span>
      )}
    </div>
  )
}

function VerificationPill({ doctor }: { doctor: BackendDoctor }) {
  if (doctor.isVerified || doctor.verificationStatus === "APPROVED") {
    return (
      <span className="inline-flex h-[22px] shrink-0 items-center rounded-full bg-[#dcfce7] px-2.5 text-[11px] leading-4 font-semibold tracking-[0.2px] text-[#14532d] dark:bg-emerald-950/70 dark:text-emerald-300">
        Verified
      </span>
    )
  }

  if (doctor.verificationStatus === "REJECTED") {
    return (
      <span className="inline-flex h-[22px] shrink-0 items-center rounded-full bg-[#fee2e2] px-2.5 text-[11px] leading-4 font-semibold tracking-[0.2px] text-[#991b1b] dark:bg-red-950/70 dark:text-red-300">
        Rejected
      </span>
    )
  }

  return (
    <span className="inline-flex h-[22px] shrink-0 items-center rounded-full bg-[#fef3c7] px-2.5 text-[11px] leading-4 font-semibold tracking-[0.2px] text-[#78350f] dark:bg-amber-950/70 dark:text-amber-300">
      Pending
    </span>
  )
}

function DoctorCard({
  doctor,
  saved,
  savingBookmark,
  onToggleSave,
}: {
  doctor: BackendDoctor
  saved: boolean
  savingBookmark: boolean
  onToggleSave: (doctor: BackendDoctor) => void
}) {
  const name = getDoctorName(doctor)
  const image = getDoctorImage(doctor)
  const specialtyLine = [
    doctor.departmentName || doctor.specialty || "General Medicine",
    doctor.qualifications?.trim(),
  ]
    .filter(Boolean)
    .join(" · ")

  const clinicLine = [
    doctor.clinic?.name?.trim(),
    doctor.clinic?.city?.trim(),
    doctor.experienceYears > 0 ? `${doctor.experienceYears} yrs exp` : "",
  ]
    .filter(Boolean)
    .join(" · ")

  const rating = Number.isFinite(doctor.ratingAvg) ? doctor.ratingAvg : 0
  const ratingCount = Number.isFinite(doctor.ratingCount)
    ? doctor.ratingCount
    : 0

  return (
    <article className="flex h-full min-w-0 flex-col rounded-xl border border-line bg-card p-4 transition-colors hover:border-brand/45 sm:p-5">
      <div className="flex min-w-0 items-start gap-3 sm:gap-3.5">
        <DoctorAvatar name={name} image={image} />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-1.5 sm:flex-nowrap sm:gap-2">
            <h2 className="min-w-0 truncate font-display text-base leading-6 font-bold tracking-[-0.2px] text-ink sm:text-[17px]">
              {name}
            </h2>
            <VerificationPill doctor={doctor} />
          </div>
          <p className="mt-0.5 truncate text-[13px] leading-5 font-medium text-brand">
            {specialtyLine}
          </p>
          <p className="mt-0.5 truncate text-xs leading-[18px] text-ink-muted">
            {clinicLine || "Online consultation available"}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-xs leading-4 font-semibold text-ink tabular-nums">
          <Star
            className="size-3.5 fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400"
            aria-hidden="true"
          />
          <span>{rating.toFixed(2)}</span>
          <span className="font-normal text-ink-muted">({ratingCount})</span>
        </p>

        <p className="font-display text-sm leading-5 font-bold text-ink tabular-nums">
          {formatMoney(doctor.baseFee)}
        </p>
      </div>

      <div className="mt-4 flex items-center gap-2 pt-0.5">
        <Link
          href={`/specialists/${doctor._id}`}
          className="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-brand px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-white transition-colors outline-none hover:bg-brand-strong focus-visible:ring-2 focus-visible:ring-brand/45 focus-visible:ring-offset-2 focus-visible:ring-offset-card dark:text-[#04201f]"
        >
          Book Consultation
        </Link>

        <button
          type="button"
          onClick={() => onToggleSave(doctor)}
          disabled={savingBookmark}
          aria-pressed={saved}
          aria-label={
            saved
              ? `Remove ${name} from saved specialists`
              : `Save ${name} to wishlist`
          }
          title={saved ? "Saved" : "Save specialist"}
          className={cn(
            "inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed disabled:opacity-60",
            saved
              ? "border-brand/40 bg-brand-soft text-brand"
              : "border-line bg-page text-ink-muted hover:border-brand/40 hover:text-brand"
          )}
        >
          {savingBookmark ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : saved ? (
            <BookmarkCheck className="size-4" aria-hidden="true" />
          ) : (
            <BookmarkPlus className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </article>
  )
}

function CardSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-line bg-card p-5">
      <div className="flex items-start gap-3.5">
        <div className="size-[60px] shrink-0 rounded-lg bg-surface" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="h-5 w-40 rounded bg-surface" />
            <div className="h-5 w-16 rounded-full bg-surface" />
          </div>
          <div className="mt-2 h-4 w-48 max-w-full rounded bg-surface" />
          <div className="mt-1.5 h-3.5 w-52 max-w-full rounded bg-surface" />
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between">
        <div className="h-4 w-20 rounded bg-surface" />
        <div className="h-4 w-16 rounded bg-surface" />
      </div>
      <div className="mt-4 flex gap-2">
        <div className="h-10 flex-1 rounded-lg bg-surface" />
        <div className="size-10 rounded-lg bg-surface" />
      </div>
    </div>
  )
}

type AppliedFilters = {
  search: string
  departmentId: string
  city: string
  minFee: string
  maxFee: string
  sort: SortOption
  page: number
}

function parseSortParam(value: string | null): SortOption {
  const match = SORT_OPTIONS.find((option) => option.value === value)
  return match ? match.value : "rating"
}

export function SpecialistsDirectory() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user } = useAuth()

  const initialSearch =
    searchParams.get("search") ?? searchParams.get("q") ?? ""
  const initialDepartmentParam =
    searchParams.get("departmentId") ?? searchParams.get("department") ?? ""
  const initialCity =
    searchParams.get("city") ?? searchParams.get("location") ?? ""
  const initialMinFee = searchParams.get("minFee") ?? ""
  const initialMaxFee = searchParams.get("maxFee") ?? ""
  const initialSort = parseSortParam(searchParams.get("sort"))
  const initialPage = Math.max(
    1,
    Number.parseInt(searchParams.get("page") ?? "1", 10) || 1
  )

  const [departments, setDepartments] = React.useState<BackendDepartment[]>([])
  const [departmentsLoaded, setDepartmentsLoaded] = React.useState(false)
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false)

  // Draft values inside the sidebar form (applied when clicking "Apply Filters").
  const [draftSearch, setDraftSearch] = React.useState(initialSearch)
  const [draftDepartmentId, setDraftDepartmentId] = React.useState(
    /^[a-f0-9]{24}$/i.test(initialDepartmentParam) ? initialDepartmentParam : ""
  )
  const [draftCity, setDraftCity] = React.useState(initialCity)
  const [draftMinFee, setDraftMinFee] = React.useState(initialMinFee)
  const [draftMaxFee, setDraftMaxFee] = React.useState(initialMaxFee)

  // Pending department name coming from hero links like `?department=Cardiology`.
  const [pendingDepartmentName, setPendingDepartmentName] = React.useState(
    initialDepartmentParam && !/^[a-f0-9]{24}$/i.test(initialDepartmentParam)
      ? initialDepartmentParam
      : ""
  )

  // Applied filter state driving the live API request.
  const [applied, setApplied] = React.useState<AppliedFilters>({
    search: initialSearch,
    departmentId: /^[a-f0-9]{24}$/i.test(initialDepartmentParam)
      ? initialDepartmentParam
      : "",
    city: initialCity,
    minFee: initialMinFee,
    maxFee: initialMaxFee,
    sort: initialSort,
    page: initialPage,
  })

  const [doctors, setDoctors] = React.useState<BackendDoctor[]>([])
  const [meta, setMeta] = React.useState<DoctorListMeta>({
    page: initialPage,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  })
  const [loadedKey, setLoadedKey] = React.useState<string>("")
  const [error, setError] = React.useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = React.useState(0)

  const [discoveredCities, setDiscoveredCities] = React.useState<string[]>([])
  const [savedDoctorIds, setSavedDoctorIds] = React.useState<string[]>([])
  const [bookmarkBusyId, setBookmarkBusyId] = React.useState<string | null>(
    null
  )

  const initialPendingDepartmentRef = React.useRef(pendingDepartmentName)

  // Load medical departments for the sidebar (and resolve `?department=Name`).
  React.useEffect(() => {
    let active = true

    departmentApi
      .list()
      .then((list) => {
        if (!active) return
        const activeDepts = list.filter((dept) => dept.isActive !== false)
        setDepartments(activeDepts)

        const pendingName = initialPendingDepartmentRef.current
        if (pendingName) {
          initialPendingDepartmentRef.current = ""
          const target = pendingName.trim().toLowerCase()
          const match = activeDepts.find(
            (dept) =>
              dept.name.toLowerCase() === target ||
              dept.slug.toLowerCase() === target
          )

          if (match) {
            setDraftDepartmentId(match._id)
            setApplied((prev) => ({
              ...prev,
              departmentId: match._id,
              page: 1,
            }))
          } else {
            setDraftSearch((prev) => prev || pendingName)
            setApplied((prev) => ({
              ...prev,
              search: prev.search || pendingName,
              page: 1,
            }))
          }
          setPendingDepartmentName("")
        }
      })
      .catch(() => {
        if (!active) return
        if (initialPendingDepartmentRef.current) {
          const pendingName = initialPendingDepartmentRef.current
          initialPendingDepartmentRef.current = ""
          setDraftSearch((prev) => prev || pendingName)
          setApplied((prev) => ({
            ...prev,
            search: prev.search || pendingName,
            page: 1,
          }))
          setPendingDepartmentName("")
        }
      })
      .finally(() => {
        if (active) setDepartmentsLoaded(true)
      })

    return () => {
      active = false
    }
  }, [])

  // Load signed-in user's saved doctor ids from the backend.
  React.useEffect(() => {
    const userId = user?.id
    if (!userId) return

    let active = true

    userApi
      .getById(userId)
      .then((account) => {
        if (!active) return
        setSavedDoctorIds(
          Array.isArray(account.savedDoctors) ? account.savedDoctors : []
        )
      })
      .catch(() => {
        // Ignore if user lookup fails; bookmark toggle will surface any real error.
      })

    return () => {
      active = false
    }
  }, [user?.id])

  const effectiveSavedIds = user?.id ? savedDoctorIds : []

  // Sync applied filters to the URL query string.
  const syncUrl = React.useCallback(
    (next: AppliedFilters) => {
      const params = new URLSearchParams()
      if (next.search.trim()) params.set("search", next.search.trim())
      if (next.departmentId) params.set("departmentId", next.departmentId)
      if (next.city.trim()) params.set("city", next.city.trim())
      if (next.minFee.trim()) params.set("minFee", next.minFee.trim())
      if (next.maxFee.trim()) params.set("maxFee", next.maxFee.trim())
      if (next.sort !== "rating") params.set("sort", next.sort)
      if (next.page > 1) params.set("page", String(next.page))

      const query = params.toString()
      router.replace(query ? `/specialists?${query}` : "/specialists", {
        scroll: false,
      })
    },
    [router]
  )

  const requestKey = `${JSON.stringify(applied)}:${reloadNonce}`
  const loading = Boolean(
    (pendingDepartmentName && !departmentsLoaded) || loadedKey !== requestKey
  )

  // Fetch doctors from GET /api/v1/doctors whenever applied filters change.
  React.useEffect(() => {
    if (pendingDepartmentName && !departmentsLoaded) return

    let active = true

    const minFeeNum =
      applied.minFee.trim() !== "" ? Number(applied.minFee) : undefined
    const maxFeeNum =
      applied.maxFee.trim() !== "" ? Number(applied.maxFee) : undefined

    const params: DoctorListParams = {
      isSuspended: false,
      sort: applied.sort,
      page: applied.page,
      limit: PAGE_LIMIT,
      ...(applied.search.trim() ? { search: applied.search.trim() } : {}),
      ...(applied.departmentId ? { departmentId: applied.departmentId } : {}),
      ...(applied.city.trim() ? { city: applied.city.trim() } : {}),
      ...(minFeeNum !== undefined && Number.isFinite(minFeeNum) && minFeeNum >= 0
        ? { minFee: minFeeNum }
        : {}),
      ...(maxFeeNum !== undefined && Number.isFinite(maxFeeNum) && maxFeeNum >= 0
        ? { maxFee: maxFeeNum }
        : {}),
    }

    doctorApi
      .listPaginated(params)
      .then((result) => {
        if (!active) return
        setDoctors(result.doctors)
        setMeta(result.meta)
        setError(null)

        const citiesFromRows = result.doctors
          .map((doc) => doc.clinic?.city?.trim())
          .filter((city): city is string => Boolean(city))

        if (citiesFromRows.length > 0) {
          setDiscoveredCities((prev) => {
            const seen = new Set(prev.map((c) => c.toLowerCase()))
            const next = [...prev]
            for (const city of citiesFromRows) {
              const key = city.toLowerCase()
              if (!seen.has(key)) {
                seen.add(key)
                next.push(city)
              }
            }
            return next
          })
        }
      })
      .catch((cause) => {
        if (!active) return
        setError(
          cause instanceof ApiError
            ? cause.message
            : "Couldn't load specialists. Make sure the backend server is running."
        )
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey)
      })

    return () => {
      active = false
    }
  }, [applied, pendingDepartmentName, departmentsLoaded, reloadNonce, requestKey])

  const cityOptions = React.useMemo(() => {
    const seen = new Set<string>()
    const combined: string[] = []

    for (const city of [
      ...DEFAULT_CITIES,
      ...discoveredCities,
      applied.city.trim(),
    ]) {
      if (!city) continue
      const key = city.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      combined.push(city)
    }

    return combined
  }, [discoveredCities, applied.city])

  function handleApplyFilters(event?: React.FormEvent<HTMLFormElement>) {
    event?.preventDefault()

    const minNum = draftMinFee.trim() !== "" ? Number(draftMinFee) : undefined
    const maxNum = draftMaxFee.trim() !== "" ? Number(draftMaxFee) : undefined

    if (
      minNum !== undefined &&
      maxNum !== undefined &&
      Number.isFinite(minNum) &&
      Number.isFinite(maxNum) &&
      minNum > maxNum
    ) {
      toast.error("Invalid fee range", {
        description: "Minimum fee cannot be greater than maximum fee.",
      })
      return
    }

    const next: AppliedFilters = {
      search: draftSearch.trim(),
      departmentId: draftDepartmentId,
      city: draftCity.trim(),
      minFee: draftMinFee.trim(),
      maxFee: draftMaxFee.trim(),
      sort: applied.sort,
      page: 1,
    }
    setApplied(next)
    syncUrl(next)
  }

  function handleResetFilters() {
    setDraftSearch("")
    setDraftDepartmentId("")
    setDraftCity("")
    setDraftMinFee("")
    setDraftMaxFee("")
    setPendingDepartmentName("")

    const next: AppliedFilters = {
      search: "",
      departmentId: "",
      city: "",
      minFee: "",
      maxFee: "",
      sort: "rating",
      page: 1,
    }
    setApplied(next)
    syncUrl(next)
  }

  function handleSortChange(nextSort: SortOption) {
    const next: AppliedFilters = { ...applied, sort: nextSort, page: 1 }
    setApplied(next)
    syncUrl(next)
  }

  function handlePageChange(nextPage: number) {
    if (nextPage < 1 || nextPage > meta.totalPages || nextPage === meta.page) {
      return
    }

    const next: AppliedFilters = { ...applied, page: nextPage }
    setApplied(next)
    syncUrl(next)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  async function handleToggleSave(doctor: BackendDoctor) {
    if (!user?.id) {
      toast.message("Sign in to save specialists", {
        description: "Log in to bookmark doctors to your wishlist.",
      })
      return
    }

    const name = getDoctorName(doctor)
    const isSaved = effectiveSavedIds.includes(doctor._id)
    setBookmarkBusyId(doctor._id)

    try {
      const updated = isSaved
        ? await userApi.removeSavedDoctor(user.id, doctor._id)
        : await userApi.addSavedDoctor(user.id, doctor._id)

      setSavedDoctorIds(
        Array.isArray(updated.savedDoctors)
          ? updated.savedDoctors
          : isSaved
            ? effectiveSavedIds.filter((id) => id !== doctor._id)
            : [...effectiveSavedIds, doctor._id]
      )
      toast.success(
        isSaved ? "Removed from wishlist" : "Saved to wishlist",
        {
          description: isSaved
            ? `${name} was removed from your saved specialists.`
            : `${name} is saved to your wishlist.`,
        }
      )
    } catch (cause) {
      toast.error("Couldn't update wishlist", {
        description:
          cause instanceof ApiError
            ? cause.message
            : "Please try again in a moment.",
      })
    } finally {
      setBookmarkBusyId(null)
    }
  }

  const skip = (meta.page - 1) * meta.limit
  const pageNumbers = buildPageNumbers(meta.page, meta.totalPages)
  const hasActiveFilters = Boolean(
    applied.search ||
      applied.departmentId ||
      applied.city ||
      applied.minFee ||
      applied.maxFee
  )

  return (
    <main className="min-h-[calc(100svh-64px)] bg-page py-8 sm:py-10">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Page Heading + Sort */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-[28px] leading-[34px] font-bold tracking-[-0.5px] text-ink sm:text-[34px] sm:leading-[40px]">
              Find Verified Specialists
            </h1>
            <p className="mt-1.5 text-sm leading-5 text-ink-muted">
              {loading
                ? "Loading specialists from HealLink..."
                : `Showing ${doctors.length} of ${meta.total} specialist${
                    meta.total === 1 ? "" : "s"
                  } with compound department, fee, and location filtering.`}
            </p>
          </div>

          <div className="flex w-full shrink-0 items-center justify-between gap-2.5 sm:w-auto sm:justify-start">
            <label
              htmlFor="specialists-sort"
              className="text-xs leading-4 font-medium whitespace-nowrap text-ink-muted"
            >
              Sort by:
            </label>
            <div className="relative flex-1 sm:flex-none">
              <select
                id="specialists-sort"
                value={applied.sort}
                onChange={(event) =>
                  handleSortChange(event.target.value as SortOption)
                }
                className="h-9 w-full cursor-pointer appearance-none rounded-lg border border-line bg-card pr-9 pl-3 text-xs leading-4 font-semibold text-ink transition-colors outline-none hover:border-brand/45 focus:border-brand focus:ring-2 focus:ring-brand/20 sm:min-w-[164px]"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {/* Filters Sidebar + Results Grid */}
        <div className="mt-6 grid items-start gap-5 sm:mt-7 sm:gap-6 lg:grid-cols-[276px_minmax(0,1fr)]">
          <aside
            aria-label="Filter specialists"
            className="min-w-0 rounded-xl border border-line bg-card p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((open) => !open)}
                aria-expanded={mobileFiltersOpen}
                className="flex cursor-pointer items-center gap-2 text-left lg:hidden"
              >
                <h2 className="font-display text-base leading-6 font-bold text-ink">
                  Filters
                </h2>
                <ChevronDown
                  className={cn(
                    "size-4 text-ink-muted transition-transform",
                    mobileFiltersOpen && "rotate-180"
                  )}
                  aria-hidden="true"
                />
              </button>
              <h2 className="hidden font-display text-base leading-6 font-bold text-ink lg:block">
                Filters
              </h2>
              <button
                type="button"
                onClick={handleResetFilters}
                className="cursor-pointer rounded text-xs leading-4 font-semibold text-brand transition-colors outline-none hover:text-brand-strong hover:underline focus-visible:ring-2 focus-visible:ring-brand/40"
              >
                Reset
              </button>
            </div>

            <form
              onSubmit={(event) => {
                handleApplyFilters(event)
                setMobileFiltersOpen(false)
              }}
              className={cn(
                "mt-4 flex-col gap-5 lg:flex",
                mobileFiltersOpen ? "flex" : "hidden"
              )}
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="filter-search"
                  className="text-xs leading-4 font-semibold text-ink"
                >
                  Search Doctor or Condition
                </label>
                <input
                  id="filter-search"
                  type="search"
                  value={draftSearch}
                  onChange={(event) => setDraftSearch(event.target.value)}
                  placeholder="e.g. Cardiology, migraine"
                  className="h-10 w-full rounded-lg border border-line bg-page px-3 text-sm text-ink transition-colors outline-none placeholder:text-ink-muted/60 hover:border-ink-muted/40 focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <fieldset className="flex flex-col gap-2">
                <legend className="text-xs leading-4 font-semibold text-ink">
                  Department
                </legend>
                {departments.length === 0 ? (
                  <p className="text-xs text-ink-muted">
                    {departmentsLoaded
                      ? "No departments found."
                      : "Loading departments..."}
                  </p>
                ) : (
                  <div className="mt-1 flex max-h-[248px] flex-col gap-2 overflow-y-auto pr-1">
                    {departments.map((dept) => {
                      const checked = draftDepartmentId === dept._id

                      return (
                        <button
                          key={dept._id}
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          onClick={() =>
                            setDraftDepartmentId((prev) =>
                              prev === dept._id ? "" : dept._id
                            )
                          }
                          className="group flex w-full cursor-pointer items-center gap-2.5 rounded-md py-0.5 text-left text-[13px] leading-5 text-ink transition-colors outline-none hover:text-brand focus-visible:ring-2 focus-visible:ring-brand/40"
                        >
                          <span
                            className={cn(
                              "flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors",
                              checked
                                ? "border-brand bg-brand text-white dark:text-[#04201f]"
                                : "border-line bg-page group-hover:border-brand/60"
                            )}
                          >
                            {checked ? (
                              <Check className="size-3 stroke-[3]" aria-hidden="true" />
                            ) : null}
                          </span>
                          <span
                            className={cn(
                              "truncate",
                              checked ? "font-semibold text-ink" : "text-ink-muted"
                            )}
                          >
                            {dept.name}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </fieldset>

              <div className="flex flex-col gap-1.5">
                <span className="text-xs leading-4 font-semibold text-ink">
                  Fee Range (USD)
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={100000}
                    value={draftMinFee}
                    onChange={(event) => setDraftMinFee(event.target.value)}
                    placeholder="Min"
                    aria-label="Minimum consultation fee in USD"
                    className="h-10 w-full rounded-lg border border-line bg-page px-3 text-sm text-ink transition-colors outline-none placeholder:text-ink-muted/60 hover:border-ink-muted/40 focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={100000}
                    value={draftMaxFee}
                    onChange={(event) => setDraftMaxFee(event.target.value)}
                    placeholder="Max"
                    aria-label="Maximum consultation fee in USD"
                    className="h-10 w-full rounded-lg border border-line bg-page px-3 text-sm text-ink transition-colors outline-none placeholder:text-ink-muted/60 hover:border-ink-muted/40 focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="filter-location"
                  className="text-xs leading-4 font-semibold text-ink"
                >
                  Location / Mode
                </label>
                <div className="relative">
                  <select
                    id="filter-location"
                    value={draftCity}
                    onChange={(event) => setDraftCity(event.target.value)}
                    className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-line bg-page pr-9 pl-3 text-sm text-ink transition-colors outline-none hover:border-ink-muted/40 focus:border-brand focus:ring-2 focus:ring-brand/20"
                  >
                    <option value="">All Locations &amp; Video</option>
                    {cityOptions.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-lg bg-brand px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-white transition-colors outline-none hover:bg-brand-strong focus-visible:ring-2 focus-visible:ring-brand/45 focus-visible:ring-offset-2 focus-visible:ring-offset-card dark:text-[#04201f]"
              >
                Apply Filters
              </button>
            </form>
          </aside>

          {/* Results area */}
          <div className="flex min-w-0 flex-col gap-6">
            {loading ? (
              <div
                className="grid gap-4 md:grid-cols-2"
                aria-busy="true"
                aria-label="Loading specialists"
              >
                <CardSkeleton />
                <CardSkeleton />
                <CardSkeleton />
                <CardSkeleton />
              </div>
            ) : error ? (
              <div className="flex flex-col items-start gap-4 rounded-xl border border-[#fecaca] bg-[#fef2f2] p-6 text-[#991b1b] dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-200">
                <div className="flex items-start gap-3">
                  <AlertCircle
                    className="mt-0.5 size-5 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="font-display text-base font-semibold">
                      Couldn&apos;t load specialists
                    </h2>
                    <p className="mt-1 text-sm leading-5 opacity-90">{error}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReloadNonce((n) => n + 1)}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-current/25 bg-card px-3.5 text-xs font-semibold text-ink transition-colors hover:bg-surface"
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  Try again
                </button>
              </div>
            ) : doctors.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-line bg-card px-6 py-14 text-center">
                <span className="flex size-12 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <SearchX className="size-6" aria-hidden="true" />
                </span>
                <h2 className="mt-4 font-display text-lg font-semibold text-ink">
                  No matching specialists found
                </h2>
                <p className="mt-1.5 max-w-md text-sm leading-5 text-ink-muted">
                  {hasActiveFilters
                    ? "Try widening your fee range, clearing the city filter, or searching another condition."
                    : "No specialist profiles have been added yet. Specialists can create their clinic profile from the Operator dashboard."}
                </p>
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-5 inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-strong dark:text-[#04201f]"
                  >
                    Reset Filters
                  </button>
                ) : null}
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {doctors.map((doctor) => (
                  <DoctorCard
                    key={doctor._id}
                    doctor={doctor}
                    saved={effectiveSavedIds.includes(doctor._id)}
                    savingBookmark={bookmarkBusyId === doctor._id}
                    onToggleSave={handleToggleSave}
                  />
                ))}
              </div>
            )}

            {/* Pagination bar */}
            {!loading && !error && meta.total > 0 ? (
              <div className="flex flex-col items-center justify-between gap-3 border-t border-line pt-5 sm:flex-row">
                <p className="font-mono text-xs leading-4 text-ink-muted">
                  Page {meta.page} of {meta.totalPages} (skip={skip}, limit=
                  {meta.limit})
                </p>

                <nav
                  aria-label="Pagination"
                  className="flex flex-wrap items-center justify-center gap-1.5"
                >
                  <button
                    type="button"
                    onClick={() => handlePageChange(meta.page - 1)}
                    disabled={meta.page <= 1}
                    className="inline-flex h-8 cursor-pointer items-center justify-center rounded-md border border-line bg-card px-3 text-xs font-semibold text-ink transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Previous
                  </button>

                  {pageNumbers.map((pageNum) => {
                    const active = pageNum === meta.page

                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => handlePageChange(pageNum)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "inline-flex size-8 cursor-pointer items-center justify-center rounded-md border text-xs font-semibold tabular-nums transition-colors",
                          active
                            ? "border-brand bg-brand text-white dark:text-[#04201f]"
                            : "border-line bg-card text-ink-muted hover:bg-surface hover:text-ink"
                        )}
                      >
                        {pageNum}
                      </button>
                    )
                  })}

                  <button
                    type="button"
                    onClick={() => handlePageChange(meta.page + 1)}
                    disabled={meta.page >= meta.totalPages}
                    className="inline-flex h-8 cursor-pointer items-center justify-center rounded-md border border-line bg-card px-3 text-xs font-semibold text-ink transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                </nav>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </main>
  )
}
