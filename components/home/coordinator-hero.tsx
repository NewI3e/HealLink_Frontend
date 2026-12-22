"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import {
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  HeartPulse,
  LoaderCircle,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
} from "lucide-react"

import { getDashboardPath, type AuthUser } from "@/components/auth-provider"
import {
  BadgeShine,
  HERO_EASE,
  HeroBackdrop,
  LiveDot,
  SplitWords,
} from "@/components/home/hero-motion"
import {
  doctorApi,
  type BackendDoctor,
  type BackendUser,
} from "@/lib/api"
import { formatMoney } from "@/lib/dashboard-data"
import { cn } from "@/lib/utils"

const POPULAR_SPECIALTIES = [
  "Cardiology",
  "Neurology",
  "Pediatrics",
  "Dermatology",
] as const

const POPULAR_CITIES = ["Dhaka", "Chattogram"] as const

function getPopulatedUser(doctor: BackendDoctor): BackendUser | null {
  return typeof doctor.userId === "object" && doctor.userId ? doctor.userId : null
}

function getDoctorName(doctor: BackendDoctor): string {
  return getPopulatedUser(doctor)?.name?.trim() || "Medical Specialist"
}

function getDoctorImage(doctor: BackendDoctor): string | null {
  return getPopulatedUser(doctor)?.image?.trim() || null
}

function getInitials(name: string): string {
  return name
    .replace(/^(dr|prof|mr|mrs|ms|md)\.?\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

function HeroDoctorAvatar({
  name,
  image,
}: {
  name: string
  image: string | null
}) {
  const [failedImage, setFailedImage] = React.useState<string | null>(null)
  const showImage = Boolean(image && failedImage !== image)

  return (
    <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-brand-soft text-xs font-semibold text-brand">
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- specialist photos may come from ImgBB or external OAuth URLs
        <img
          src={image as string}
          alt=""
          loading="lazy"
          onError={() => setFailedImage(image)}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{getInitials(name) || "DR"}</span>
      )}
    </span>
  )
}

const TABS = [
  { id: "doctors", label: "Live Doctors" },
  { id: "triage", label: "Quick AI Triage" },
  { id: "metrics", label: "Trust Metrics" },
] as const

type TabId = (typeof TABS)[number]["id"]

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: HERO_EASE },
  },
}

const PANEL_CLASS: Record<TabId, string> = {
  doctors: "flex flex-col gap-4 rounded-lg border border-line bg-surface p-4",
  triage:
    "flex min-h-[147px] flex-col justify-between gap-4 rounded-lg border border-line bg-surface p-4",
  metrics:
    "flex min-h-[147px] flex-col justify-center gap-3 rounded-lg border border-line bg-surface p-4",
}

export function CoordinatorHero({ user }: { user: AuthUser }) {
  const router = useRouter()
  const [query, setQuery] = React.useState("")
  const [city, setCity] = React.useState("")
  const [activeTab, setActiveTab] = React.useState<TabId>("doctors")
  const [doctorIndex, setDoctorIndex] = React.useState(0)
  const [direction, setDirection] = React.useState(1)

  const [doctors, setDoctors] = React.useState<BackendDoctor[]>([])
  const [totalDoctors, setTotalDoctors] = React.useState(0)
  const [doctorsLoading, setDoctorsLoading] = React.useState(true)
  const [doctorsError, setDoctorsError] = React.useState<string | null>(null)
  const [reloadKey, setReloadKey] = React.useState(0)

  React.useEffect(() => {
    let active = true

    doctorApi
      .listPaginated({
        limit: 6,
        sort: "rating",
        isSuspended: false,
        isVerified: true,
      })
      .then((result) => {
        if (!active) return
        const live = result.doctors.filter(
          (item) =>
            !item.isSuspended &&
            (item.isVerified || item.verificationStatus === "APPROVED")
        )
        setDoctors(live)
        setTotalDoctors(result.meta.total || live.length)
        setDoctorIndex(0)
      })
      .catch(() => {
        if (!active) return
        setDoctors([])
        setTotalDoctors(0)
        setDoctorsError(
          "We couldn't load live specialists from the server right now."
        )
      })
      .finally(() => {
        if (active) setDoctorsLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  const doctorCount = doctors.length
  const doctor = doctorCount > 0 ? doctors[doctorIndex % doctorCount] : null
  const minFee = doctors.reduce(
    (lowest, item) =>
      Number.isFinite(item.baseFee) ? Math.min(lowest, item.baseFee) : lowest,
    Number.POSITIVE_INFINITY
  )
  const firstName =
    user.name
      .trim()
      .split(/\s+/)
      .find((part) => !/^dr\.?$/i.test(part)) || user.name

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const params = new URLSearchParams()
    if (query.trim()) params.set("query", query.trim())
    if (city.trim()) params.set("location", city.trim())

    const search = params.toString()
    router.push(search ? `/specialists?${search}` : "/specialists")
  }

  function retryDoctors() {
    setDoctorsLoading(true)
    setDoctorsError(null)
    setReloadKey((key) => key + 1)
  }

  function showPreviousDoctor() {
    if (doctorCount < 2) return
    setDirection(-1)
    setDoctorIndex((index) => (index - 1 + doctorCount) % doctorCount)
  }

  function showNextDoctor() {
    if (doctorCount < 2) return
    setDirection(1)
    setDoctorIndex((index) => (index + 1) % doctorCount)
  }

  const doctorName = doctor ? getDoctorName(doctor) : ""
  const doctorImage = doctor ? getDoctorImage(doctor) : null
  const doctorSpecialty = doctor
    ? [doctor.departmentName?.trim() || doctor.specialty?.trim(), doctor.clinic?.city?.trim()]
        .filter(Boolean)
        .join(" · ") || "General Medicine · Online Consult"
    : ""
  const doctorRating =
    doctor && Number.isFinite(doctor.ratingAvg) && doctor.ratingAvg > 0
      ? doctor.ratingAvg.toFixed(2)
      : null

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative isolate overflow-hidden border-b border-line bg-surface"
    >
      <HeroBackdrop />

      <div className="relative z-10 mx-auto grid max-w-[1280px] grid-cols-1 gap-8 px-4 py-12 sm:px-6 sm:py-14 xl:grid-cols-12 xl:gap-10 xl:py-14">
        {/* Left column */}
        <motion.div
          initial="hidden"
          animate="show"
          variants={{
            hidden: {},
            show: {
              transition: { staggerChildren: 0.09, delayChildren: 0.05 },
            },
          }}
          className="flex flex-col gap-5 xl:col-span-7"
        >
          <motion.p
            variants={fadeUp}
            className="relative inline-flex w-fit max-w-full items-center justify-center gap-1.5 overflow-hidden rounded-full bg-brand-soft px-3 py-1.5 text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-brand sm:min-h-[23px] sm:py-1"
          >
            <BadgeShine />
            <ShieldCheck
              className="relative size-[15px] shrink-0"
              aria-hidden="true"
            />
            <span className="relative">
              Verified Specialists · Real-Time Guaranteed Slots
            </span>
          </motion.p>

          <SplitWords
            id="hero-heading"
            label="Intelligent Healthcare & Specialist Booking"
            lines={["Intelligent Healthcare &", "Specialist Booking"]}
            className="max-w-[600px] font-display text-[28px] leading-[34px] font-bold tracking-[-0.75px] text-ink min-[400px]:text-[32px] min-[400px]:leading-[38px] sm:text-[38px] sm:leading-[44px] md:text-[44px] md:leading-[50px] lg:text-[48px] lg:leading-[54px]"
          />

          <motion.p
            variants={fadeUp}
            className="max-w-[576px] text-[15px] leading-6 text-ink-muted sm:text-base"
          >
            Explore verified medical specialists, inspect guaranteed In-Person
            or Online video slots, get instant AI triage guidance, and pay
            securely with transparent clinical pricing.
          </motion.p>

          {/* Rounded pill search bar */}
          <motion.form
            variants={fadeUp}
            role="search"
            aria-label="Find a medical specialist"
            onSubmit={handleSubmit}
            className="flex w-full max-w-[702px] flex-col gap-2 rounded-2xl border border-line bg-white p-1.5 shadow-soft transition-[border-color,box-shadow] duration-300 focus-within:border-brand/45 focus-within:shadow-[0_16px_40px_-18px_rgba(0,89,92,0.35)] sm:flex-row sm:items-center sm:gap-0 sm:rounded-full"
          >
            <div className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full px-3 sm:h-[37px]">
              <Search
                className="size-[18px] shrink-0 text-ink-muted"
                aria-hidden="true"
              />
              <label htmlFor="hero-search-query" className="sr-only">
                Search specialty, condition, or doctor
              </label>
              <input
                id="hero-search-query"
                name="query"
                type="text"
                autoComplete="off"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search specialty, condition, or doctor..."
                className="h-full w-full min-w-0 bg-transparent text-base text-ink outline-none placeholder:text-ink-muted sm:text-sm"
              />
            </div>

            <span
              aria-hidden="true"
              className="hidden h-[37px] w-px shrink-0 bg-line sm:block"
            />

            <div className="flex h-11 min-w-0 items-center gap-2.5 rounded-full px-3 sm:h-[37px] sm:w-[224px] sm:shrink-0">
              <MapPin
                className="size-[18px] shrink-0 text-ink-muted"
                aria-hidden="true"
              />
              <label htmlFor="hero-search-city" className="sr-only">
                City
              </label>
              <input
                id="hero-search-city"
                name="location"
                type="text"
                autoComplete="off"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                placeholder="City (e.g. Dhaka)"
                className="h-full w-full min-w-0 bg-transparent text-base text-ink outline-none placeholder:text-ink-muted sm:text-sm"
              />
            </div>

            <motion.button
              type="submit"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 420, damping: 26 }}
              className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-brand px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-white transition-colors hover:bg-brand-strong focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 focus-visible:outline-none sm:h-[37px] sm:min-w-[166px]"
            >
              Find Specialist
              <motion.span
                aria-hidden="true"
                className="inline-flex"
                whileHover={{ x: 2 }}
              >
                <ArrowRight className="size-4" />
              </motion.span>
            </motion.button>
          </motion.form>

          {/* Popular searches */}
          <motion.div
            variants={fadeUp}
            className="flex flex-wrap items-center gap-2"
          >
            <span className="text-xs leading-[18px] tracking-[0.1px] text-ink-muted">
              Popular:
            </span>
            {POPULAR_SPECIALTIES.map((specialty) => (
              <Link
                key={specialty}
                href={`/specialists?department=${encodeURIComponent(specialty)}`}
                className="inline-flex h-8 items-center rounded-md border border-line bg-white px-3 py-1 text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-ink transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:bg-brand-soft/60 focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none sm:h-6 sm:px-2.5"
              >
                {specialty}
              </Link>
            ))}
            {POPULAR_CITIES.map((popularCity) => (
              <Link
                key={popularCity}
                href={`/specialists?location=${encodeURIComponent(popularCity)}`}
                className="inline-flex h-8 items-center gap-1 rounded-md px-2.5 py-1 text-xs leading-[18px] tracking-[0.1px] text-ink-muted transition-colors hover:text-brand focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none sm:h-[26px] sm:px-2"
              >
                <MapPin className="size-3.5" aria-hidden="true" />
                {popularCity}
              </Link>
            ))}
          </motion.div>

          {/* Helper links */}
          <motion.div
            variants={fadeUp}
            className="flex flex-wrap items-center gap-x-4 gap-y-1"
          >
            <Link
              href="/ai-assistant"
              className="inline-flex min-h-8 items-center gap-1.5 py-1 text-xs leading-[18px] tracking-[0.1px] text-brand transition-colors hover:underline focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none sm:min-h-0 sm:py-0"
            >
              <Sparkles className="size-4" aria-hidden="true" />
              Unsure which specialist? Try AI Health Assistant
            </Link>
            <span className="inline-flex min-h-8 items-center gap-1.5 py-1 text-xs leading-[18px] tracking-[0.1px] text-ink-muted sm:min-h-0 sm:py-0">
              <BadgeCheck className="size-4 text-success" aria-hidden="true" />
              SSLCommerz Verified Checkout
            </span>
          </motion.div>
        </motion.div>

        {/* Right column: Instant care coordination card */}
        <motion.div
          initial={{ opacity: 0, y: 28, scale: 0.975 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.22, ease: HERO_EASE }}
          className="flex w-full max-w-[720px] flex-col gap-5 rounded-2xl border border-line bg-white p-5 shadow-soft transition-shadow duration-300 hover:shadow-[0_24px_50px_-30px_rgba(0,89,92,0.4)] sm:p-6 xl:col-span-5 xl:mt-0.5 xl:max-w-none"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <p className="flex items-center gap-1.5 text-[11px] leading-[14px] font-semibold tracking-[0.55px] text-brand">
                <LiveDot />
                LIVE TELEHEALTH ECOSYSTEM
              </p>
              <h2 className="font-display text-lg leading-6 font-semibold tracking-[-0.1px] text-ink">
                Instant Care Coordination
              </h2>
            </div>
            <motion.span
              whileHover={{ rotate: -8, scale: 1.06 }}
              transition={{ type: "spring", stiffness: 320, damping: 18 }}
              className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand"
            >
              <Stethoscope className="size-5" aria-hidden="true" />
            </motion.span>
          </div>

          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Care coordination"
            className="grid grid-cols-3 border-b border-line"
          >
            {TABS.map((tab) => {
              const selected = activeTab === tab.id

              return (
                <button
                  key={tab.id}
                  id={`hero-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`hero-panel-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "relative -mb-px h-10 cursor-pointer text-xs leading-4 font-semibold tracking-[0.2px] transition-colors focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none sm:h-8",
                    selected ? "text-brand" : "text-ink-muted hover:text-ink"
                  )}
                >
                  {tab.label}
                  {selected ? (
                    <motion.span
                      layoutId="hero-tab-indicator"
                      className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-brand"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 34,
                      }}
                    />
                  ) : null}
                </button>
              )
            })}
          </div>

          {/* Tab panels */}
          <div className="min-h-[147px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeTab}
                id={`hero-panel-${activeTab}`}
                role="tabpanel"
                aria-labelledby={`hero-tab-${activeTab}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className={PANEL_CLASS[activeTab]}
              >
                {activeTab === "doctors" ? (
                  doctorsLoading ? (
                    <div className="flex min-h-12 animate-pulse items-center gap-3">
                      <span className="size-12 shrink-0 rounded-lg bg-surface" />
                      <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <span className="h-4 w-36 max-w-full rounded bg-surface" />
                        <span className="h-3 w-48 max-w-full rounded bg-surface" />
                        <span className="h-3 w-20 rounded bg-surface" />
                      </div>
                    </div>
                  ) : doctorsError ? (
                    <div
                      role="alert"
                      className="flex min-h-12 items-center justify-between gap-3"
                    >
                      <p className="text-xs leading-[18px] text-ink-muted">
                        {doctorsError}
                      </p>
                      <button
                        type="button"
                        onClick={retryDoctors}
                        className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-line bg-white px-3 text-[11px] leading-4 font-semibold text-ink transition-colors hover:bg-brand-soft/60 focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
                      >
                        <RefreshCw className="size-3.5" aria-hidden="true" />
                        Retry
                      </button>
                    </div>
                  ) : !doctor ? (
                    <div className="flex min-h-12 items-center">
                      <p className="text-xs leading-[18px] text-ink-muted">
                        No specialists have published a profile yet. Check
                        back soon or explore the full directory.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="flex min-h-12 items-center">
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.div
                            key={doctor._id}
                            initial={{ opacity: 0, x: direction * 24 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: direction * -24 }}
                            transition={{ duration: 0.22, ease: "easeOut" }}
                            className="flex w-full items-center justify-between gap-3"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <HeroDoctorAvatar
                                name={doctorName}
                                image={doctorImage}
                              />
                              <div className="flex min-w-0 flex-col">
                                <h3 className="truncate font-display text-base leading-[22px] font-semibold text-ink">
                                  {doctorName}
                                </h3>
                                <p className="truncate text-xs leading-[18px] tracking-[0.1px] text-ink-muted">
                                  {doctorSpecialty}
                                </p>
                                <p className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-brand">
                                  {formatMoney(doctor.baseFee)} / visit
                                </p>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              {doctorRating ? (
                                <>
                                  <Star
                                    className="size-[15px] fill-current text-rating"
                                    aria-hidden="true"
                                  />
                                  <span className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-ink">
                                    {doctorRating}
                                  </span>
                                </>
                              ) : (
                                <span className="inline-flex h-5 items-center rounded-full bg-brand-soft px-2 text-[11px] leading-4 font-semibold text-brand">
                                  New
                                </span>
                              )}
                            </div>
                          </motion.div>
                        </AnimatePresence>
                      </div>

                      <div className="flex items-center justify-between gap-3 border-t border-line pt-2">
                        <div className="flex items-center gap-1.5">
                          <motion.button
                            type="button"
                            onClick={showPreviousDoctor}
                            disabled={doctorCount < 2}
                            aria-label="Previous specialist"
                            whileTap={{ scale: 0.9 }}
                            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-md border border-line bg-white text-ink transition-colors hover:bg-brand-soft/60 focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45 sm:size-8"
                          >
                            <ChevronLeft className="size-4" aria-hidden="true" />
                          </motion.button>
                          <motion.button
                            type="button"
                            onClick={showNextDoctor}
                            disabled={doctorCount < 2}
                            aria-label="Next specialist"
                            whileTap={{ scale: 0.9 }}
                            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-md border border-line bg-white text-ink transition-colors hover:bg-brand-soft/60 focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45 sm:size-8"
                          >
                            <ChevronRight className="size-4" aria-hidden="true" />
                          </motion.button>
                        </div>
                        <motion.div
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.97 }}
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 26,
                          }}
                        >
                          <Link
                            href={`/specialists/${doctor._id}`}
                            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-4 py-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-white transition-colors hover:bg-brand-strong focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 focus-visible:outline-none sm:h-[31px]"
                          >
                            Book Slot
                            <ArrowRight
                              className="size-[15px]"
                              aria-hidden="true"
                            />
                          </Link>
                        </motion.div>
                      </div>
                    </>
                  )
                ) : null}

                {activeTab === "triage" ? (
                  <>
                    <p className="text-sm leading-[22px] text-ink-muted">
                      Describe your symptoms to get structured department
                      guidance and matched verified specialists in seconds.
                    </p>
                    <motion.div
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 26,
                      }}
                      className="w-fit"
                    >
                      <Link
                        href="/ai-assistant"
                        className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-3.5 text-xs leading-4 font-semibold tracking-[0.2px] text-white transition-colors hover:bg-brand-strong focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 focus-visible:outline-none sm:h-8"
                      >
                        <Sparkles className="size-4" aria-hidden="true" />
                        Open AI Health Assistant
                      </Link>
                    </motion.div>
                  </>
                ) : null}

                {activeTab === "metrics" ? (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-xs leading-[18px] text-ink-muted">
                        <HeartPulse
                          className="size-4 shrink-0 text-brand"
                          aria-hidden="true"
                        />
                        Patient satisfaction score
                      </span>
                      <span className="font-display text-base leading-[22px] font-bold text-ink">
                        98.4%
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-xs leading-[18px] text-ink-muted">
                        <Stethoscope
                          className="size-4 shrink-0 text-brand"
                          aria-hidden="true"
                        />
                        Specialists listed on HealLink
                      </span>
                      <span className="font-display text-base leading-[22px] font-bold text-ink tabular-nums">
                        {doctorsLoading ? (
                          <LoaderCircle
                            className="size-4 animate-spin text-brand"
                            aria-label="Loading specialist count"
                          />
                        ) : (
                          totalDoctors
                        )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-xs leading-[18px] text-ink-muted">
                        <ShieldCheck
                          className="size-4 shrink-0 text-brand"
                          aria-hidden="true"
                        />
                        Slot double-bookings guaranteed
                      </span>
                      <span className="font-display text-base leading-[22px] font-bold text-ink">
                        0
                      </span>
                    </div>
                  </>
                ) : null}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Quick action banner */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.45, ease: HERO_EASE }}
            className="flex flex-col gap-3 rounded-lg border border-line bg-brand-soft/60 p-4 transition-colors duration-300 hover:border-brand/30 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 flex-col">
              <p className="text-xs leading-4 font-semibold tracking-[0.2px] text-ink">
                Welcome back, {firstName}
              </p>
              <p className="text-xs leading-[18px] tracking-[0.1px] text-ink-muted">
                {doctorsLoading
                  ? "Loading live specialist availability…"
                  : doctorsError
                    ? "Live specialist data is temporarily unavailable."
                    : doctorCount > 0 && Number.isFinite(minFee)
                      ? `${totalDoctors} ${totalDoctors === 1 ? "specialist" : "specialists"} listed · consultations from ${formatMoney(minFee)}`
                      : "No specialists published yet — explore the directory soon."}
              </p>
            </div>
            <motion.div
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: "spring", stiffness: 420, damping: 26 }}
              className="shrink-0"
            >
              <Link
                href={getDashboardPath(user.role)}
                className="inline-flex h-9 w-full items-center justify-center rounded-md bg-brand px-3.5 text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-white transition-colors hover:bg-brand-strong focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 focus-visible:outline-none sm:h-[30px] sm:w-auto"
              >
                Dashboard
              </Link>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
