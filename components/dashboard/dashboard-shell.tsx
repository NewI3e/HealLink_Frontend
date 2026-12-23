"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import { useTheme } from "next-themes"
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CalendarDays,
  Clock,
  CreditCard,
  Heart,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  UserRoundCog,
  UsersRound,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import {
  getDashboardPath,
  useAuth,
  type UserRole,
} from "@/components/auth-provider"
import { useDashboardStore } from "@/components/dashboard/dashboard-store"
import { useOperatorDoctorProfile } from "@/components/dashboard/operator/use-doctor-profile"
import {
  useDashboardHeaderState,
} from "@/components/dashboard/header-context"
import {
  DASH_EASE,
  InitialsAvatar,
  RoleBadge,
} from "@/components/dashboard/ui"
import { cn } from "@/lib/utils"

/* -------------------------------------------------------------------------- */
/*  Workspace configuration                                                    */
/* -------------------------------------------------------------------------- */

type Area = "patient" | "operator" | "admin"
type BadgeKey = "verifications"

const AREA_BY_ROLE: Record<UserRole, Area> = {
  Patient: "patient",
  Doctor: "operator",
  Admin: "admin",
}

type NavItem = {
  label: string
  href?: string
  icon: LucideIcon
  badge?: BadgeKey
  /** Extra pathnames where this item should read as the active page. */
  activeOn?: (pathname: string) => boolean
  soon?: boolean
}

const NAV: Record<Area, NavItem[]> = {
  patient: [
    {
      label: "My Appointments",
      href: "/dashboard/patient",
      icon: CalendarDays,
      activeOn: (pathname) =>
        pathname === "/dashboard/patient" ||
        pathname.startsWith("/dashboard/patient/appointments"),
    },
    {
      label: "Payment History",
      href: "/dashboard/patient/payments",
      icon: CreditCard,
    },
    {
      label: "Saved Specialists",
      href: "/dashboard/patient/saved",
      icon: Heart,
    },
    {
      label: "AI Health Assistant",
      href: "/ai-assistant",
      icon: Sparkles,
      activeOn: (pathname) => pathname === "/ai-assistant",
    },
    {
      label: "Profile Settings",
      href: "/profile",
      icon: UserRoundCog,
    },
  ],
  operator: [
    {
      label: "Patient Queue",
      href: "/dashboard/operator/patients",
      icon: UsersRound,
      activeOn: (pathname) =>
        pathname === "/dashboard/operator" ||
        pathname.startsWith("/dashboard/operator/patients"),
    },
    {
      label: "Schedule & Slots",
      href: "/dashboard/operator/schedule",
      icon: CalendarClock,
    },
    {
      label: "Analytics & Earnings",
      href: "/dashboard/operator",
      icon: LayoutDashboard,
      activeOn: (pathname) =>
        pathname.startsWith("/dashboard/operator/analytics"),
    },
    {
      label: "Clinic Profile",
      href: "/dashboard/operator/clinic-profile",
      icon: UserRoundCog,
    },
  ],
  admin: [
    {
      label: "Platform Overview",
      href: "/dashboard/admin",
      icon: LayoutDashboard,
      activeOn: (pathname) => pathname === "/dashboard/admin",
    },
    {
      label: "Doctor Verification",
      href: "/dashboard/admin/verification",
      icon: ShieldCheck,
      badge: "verifications",
    },
    {
      label: "Transaction Audit",
      href: "/dashboard/admin/transactions",
      icon: Wallet,
    },
    {
      label: "Departments & Users",
      href: "/dashboard/admin/users",
      icon: UsersRound,
    },
  ],
}

function getAreaFromPath(pathname: string | null): Area | null {
  if (!pathname) return null

  for (const area of ["patient", "operator", "admin"] as const) {
    if (
      pathname === `/dashboard/${area}` ||
      pathname.startsWith(`/dashboard/${area}/`)
    ) {
      return area
    }
  }

  return null
}

function isNavActive(pathname: string | null, item: NavItem) {
  if (!pathname || !item.href) return false
  if (item.activeOn) return item.activeOn(pathname)
  return pathname === item.href || pathname.startsWith(`${item.href}/`)
}

const PAGE_TITLES: Array<{ match: string; title: string }> = [
  { match: "/dashboard/patient/payments", title: "Payment History & Invoices" },
  { match: "/dashboard/patient/saved", title: "Saved Specialists" },
  { match: "/dashboard/patient", title: "Patient Dashboard" },
  { match: "/dashboard/operator/clinic-profile", title: "Clinic & Specialty Profile" },
  { match: "/dashboard/operator/schedule", title: "Schedule & Slot Manager" },
  { match: "/dashboard/operator/patients", title: "Patient Queue" },
  { match: "/dashboard/operator", title: "Specialist Console" },
  { match: "/dashboard/admin/verification", title: "Doctor Verification" },
  { match: "/dashboard/admin/users", title: "Departments & User Roles" },
  { match: "/dashboard/admin/transactions", title: "Transaction Audit" },
  { match: "/dashboard/admin", title: "Admin Control Center" },
]

function getPageTitle(pathname: string | null) {
  if (!pathname) return "Dashboard"
  return (
    PAGE_TITLES.find(
      (entry) =>
        pathname === entry.match || pathname.startsWith(`${entry.match}/`)
    )?.title ?? "Dashboard"
  )
}

/* -------------------------------------------------------------------------- */
/*  Loading / redirect screen                                                  */
/* -------------------------------------------------------------------------- */

function GuardScreen({ state }: { state: "loading" | "guest" | "role" }) {
  const copy =
    state === "loading"
      ? {
          title: "Opening your workspace",
          detail: "Checking your HealLink session…",
        }
      : state === "guest"
        ? {
            title: "Sign in to continue",
            detail: "Redirecting you to the login page…",
          }
        : {
            title: "Taking you to your dashboard",
            detail: "This workspace is for a different account role.",
          }

  return (
    <div className="grid min-h-svh place-items-center bg-page px-6 text-ink">
      <div className="flex w-full max-w-sm flex-col items-center text-center">
        <motion.span
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          className="flex size-14 items-center justify-center rounded-lg bg-brand text-white shadow-[0_18px_40px_-18px_rgba(0,89,92,0.8)] dark:text-[#04201f]"
        >
          <HeartPulse className="size-7" aria-hidden="true" />
        </motion.span>
        <p className="mt-5 font-display text-lg leading-6 font-semibold tracking-[-0.2px] text-ink">
          {copy.title}
        </p>
        <p className="mt-1 text-sm leading-5 text-ink-muted" role="status">
          {copy.detail}
        </p>
        <span
          aria-hidden="true"
          className="mt-5 h-1 w-36 overflow-hidden rounded-full bg-brand-soft"
        >
          <motion.span
            animate={{ x: ["-110%", "230%"] }}
            transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
            className="block h-full w-1/2 rounded-full bg-brand"
          />
        </span>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Sidebar                                                                    */
/* -------------------------------------------------------------------------- */

function SidebarContent({
  nav,
  pathname,
  badges,
  onNavigate,
  onClose,
  closeButtonRef,
  onLogout,
}: {
  nav: NavItem[]
  pathname: string | null
  badges: Record<BadgeKey, number>
  onNavigate?: () => void
  onClose?: () => void
  closeButtonRef?: React.RefObject<HTMLButtonElement | null>
  onLogout: () => void
}) {
  return (
    <>
      <div className="flex h-8 w-full shrink-0 items-center justify-between gap-2 px-5 pt-5">
        <Link
          href="/"
          onClick={onNavigate}
          aria-label="HealthLink — Home"
          className="flex items-center gap-[18px] rounded-md outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <span className="flex size-8 items-center justify-center rounded-md bg-brand text-white dark:text-[#04201f]">
            <HeartPulse className="size-[18px]" aria-hidden="true" />
          </span>
          <span className="font-display text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink">
            HealthLink
          </span>
        </Link>
        {onClose ? (
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors outline-none hover:bg-surface hover:text-ink focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            <X className="size-[18px]" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <nav
        aria-label="Dashboard"
        className="mt-6 flex flex-1 flex-col gap-1 overflow-y-auto px-5"
      >
        {nav.map((item) => {
          const active = isNavActive(pathname, item)
          const count = item.badge ? badges[item.badge] : 0
          const Icon = item.icon
          const sharedClass = cn(
            "group flex h-10 w-full items-center gap-3 rounded-md pl-3 pr-2.5 text-left text-sm leading-5 font-semibold tracking-[0.1px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
            active
              ? "bg-brand-soft text-brand"
              : "text-ink-muted hover:bg-surface hover:text-ink"
          )

          return (
            <div key={item.label}>
              {item.soon ? (
                <button
                  type="button"
                  onClick={() => {
                    toast.info("AI Health Assistant is coming soon", {
                      description:
                        "Symptom triage guidance will live here in a future update.",
                    })
                    onNavigate?.()
                  }}
                  className={cn(sharedClass, "cursor-pointer")}
                >
                  <Icon
                    className="size-5 shrink-0 text-ink-muted/80 transition-colors group-hover:text-brand"
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                  <span className="ml-auto rounded-full bg-surface px-2 py-0.5 text-[10px] leading-3 font-semibold tracking-[0.2px] text-ink-muted">
                    Soon
                  </span>
                </button>
              ) : (
                <Link
                  href={item.href ?? "/"}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={sharedClass}
                >
                  <Icon
                    className={cn(
                      "size-5 shrink-0 transition-colors",
                      active
                        ? "text-brand"
                        : "text-ink-muted/80 group-hover:text-brand"
                    )}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                  {item.badge && count > 0 ? (
                    <span className="ml-auto inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-brand text-[11px] leading-none font-semibold text-white dark:text-[#04201f]">
                      {count}
                      <span className="sr-only"> pending items</span>
                    </span>
                  ) : null}
                </Link>
              )}
            </div>
          )
        })}
      </nav>

      <div className="mt-4 shrink-0 border-t border-line px-5 pt-4 pb-5">
        <button
          type="button"
          onClick={onLogout}
          aria-label="Log out"
          className="flex h-[34px] w-full cursor-pointer items-center gap-3 rounded-md px-3 text-xs leading-4 font-semibold tracking-[0.2px] text-[#ba1a1a] transition-colors outline-none hover:bg-[#fef2f2] focus-visible:ring-2 focus-visible:ring-red-500/40 dark:hover:bg-red-950/30"
        >
          <LogOut className="size-[18px] shrink-0" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </>
  )
}

/* -------------------------------------------------------------------------- */
/*  Profile header theme toggle                                                */
/* -------------------------------------------------------------------------- */

function useMounted() {
  return React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
}

function ThemeToggleButton() {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()

  const isDark = mounted && resolvedTheme === "dark"

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      aria-pressed={isDark}
      className="inline-flex h-[30px] w-[128px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-line bg-card text-[11px] leading-4 font-semibold tracking-[0.3px] text-ink transition-colors outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand/40"
    >
      {isDark ? (
        <Sun className="size-4" aria-hidden="true" />
      ) : (
        <Moon className="size-4" aria-hidden="true" />
      )}
      Theme Toggle
    </button>
  )
}

/* -------------------------------------------------------------------------- */
/*  Header right-hand clusters                                                 */
/* -------------------------------------------------------------------------- */

function HeaderAccount({
  name,
  image,
  sub,
}: {
  name: string
  image?: string | null
  sub: React.ReactNode
}) {
  return (
    <Link
      href="/profile"
      aria-label={`Open profile settings for ${name}`}
      className="flex items-center gap-2.5 rounded-md p-0.5 transition-colors outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand/40"
    >
      <InitialsAvatar
        name={name}
        image={image}
        className="size-9 border border-line text-[11px] ring-0"
        textClassName="text-[11px]"
      />
      <span className="hidden min-w-0 flex-col sm:flex">
        <span className="max-w-[150px] truncate text-xs leading-[15px] font-semibold tracking-[0.2px] text-ink">
          {name}
        </span>
        {sub}
      </span>
    </Link>
  )
}

function OperatorHeaderBadge({
  showClinicName,
  doctor,
  loading,
}: {
  showClinicName: boolean
  doctor: ReturnType<typeof useOperatorDoctorProfile>["doctor"]
  loading: boolean
}) {
  if (loading) return null

  if (!doctor) {
    return (
      <span className="hidden h-[22px] shrink-0 items-center gap-1.5 rounded-full bg-surface px-2.5 text-[11px] leading-4 font-semibold tracking-[0.2px] text-ink-muted sm:inline-flex">
        <Clock className="size-[13px]" aria-hidden="true" />
        Profile Incomplete
      </span>
    )
  }

  if (doctor.isSuspended) {
    return (
      <span className="hidden h-[22px] shrink-0 items-center gap-1.5 rounded-full bg-[#fee2e2] px-2.5 text-[11px] leading-4 font-semibold tracking-[0.2px] text-[#991b1b] sm:inline-flex dark:bg-red-950/60 dark:text-red-200">
        <ShieldAlert className="size-[13px]" aria-hidden="true" />
        Suspended
      </span>
    )
  }

  if (doctor.verificationStatus === "REJECTED") {
    return (
      <span className="hidden h-[22px] shrink-0 items-center gap-1.5 rounded-full bg-[#fee2e2] px-2.5 text-[11px] leading-4 font-semibold tracking-[0.2px] text-[#991b1b] sm:inline-flex dark:bg-red-950/60 dark:text-red-200">
        <ShieldAlert className="size-[13px]" aria-hidden="true" />
        Action Required
      </span>
    )
  }

  if (doctor.isVerified || doctor.verificationStatus === "APPROVED") {
    const label =
      showClinicName && doctor.clinic?.name
        ? `Verified · ${doctor.clinic.name}`
        : "Verified Specialist"

    return (
      <span className="hidden h-[22px] shrink-0 items-center gap-1.5 rounded-full bg-[#dcfce7] px-2.5 text-[11px] leading-4 font-semibold tracking-[0.2px] text-[#14532d] sm:inline-flex dark:bg-emerald-950/60 dark:text-emerald-200">
        <BadgeCheck className="size-[14px]" aria-hidden="true" />
        {label}
      </span>
    )
  }

  return (
    <span className="hidden h-[22px] shrink-0 items-center gap-1.5 rounded-full bg-[#fef3c7] px-2.5 text-[11px] leading-4 font-semibold tracking-[0.2px] text-[#78350f] sm:inline-flex dark:bg-amber-950/60 dark:text-amber-200">
      <Clock className="size-[13px]" aria-hidden="true" />
      Pending Review
    </span>
  )
}

function HeaderRight({
  area,
  pathname,
  user,
  overrideMeta,
}: {
  area: Area
  pathname: string | null
  user: { name: string; role: UserRole; email?: string; image?: string | null }
  overrideMeta?: string
}) {
  const { doctor: operatorDoctor, loading: operatorDoctorLoading } =
    useOperatorDoctorProfile(area === "operator")

  if (area === "patient") {
    return (
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <Link
          href="/specialists"
          className="inline-flex h-[34px] shrink-0 items-center justify-center gap-1.5 rounded-md bg-brand px-2.5 text-xs leading-4 font-semibold tracking-[0.2px] text-white transition-colors outline-none hover:bg-brand-strong focus-visible:ring-2 focus-visible:ring-brand/45 focus-visible:ring-offset-2 sm:px-3.5 dark:text-[#04201f]"
        >
          <span className="sm:hidden">Book</span>
          <span className="hidden sm:inline">Book Consultation</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
        <span
          aria-hidden="true"
          className="hidden h-8 w-px shrink-0 bg-line sm:block"
        />
        <Link
          href="/profile"
          aria-label={`Open profile settings for ${user.name}`}
          className="flex items-center gap-2.5 rounded-md p-0.5 transition-colors outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <InitialsAvatar
            name={user.name}
            image={user.image}
            className="size-9 border border-line text-[11px] ring-0"
            textClassName="text-[11px]"
          />
          <span className="hidden min-w-0 flex-col items-start gap-0.5 sm:flex">
            <span className="max-w-[140px] truncate text-xs leading-[15px] font-semibold tracking-[0.2px] text-ink">
              {user.name}
            </span>
            <span className="inline-flex h-[18px] items-center rounded-full bg-brand-soft px-[9px] text-[11px] leading-4 font-semibold tracking-[0.2px] text-brand">
              Patient
            </span>
          </span>
        </Link>
      </div>
    )
  }

  if (area === "operator") {
    const isSchedule = pathname?.startsWith("/dashboard/operator/schedule")
    const isQueue = pathname?.startsWith("/dashboard/operator/patients")
    const isClinicProfile = pathname?.startsWith(
      "/dashboard/operator/clinic-profile"
    )

    if (isQueue && overrideMeta) {
      return (
        <p className="hidden font-mono text-[11px] leading-4 whitespace-nowrap text-ink-muted sm:block">
          {overrideMeta}
        </p>
      )
    }

    const specialtyLabel =
      operatorDoctor?.departmentName || operatorDoctor?.specialty || "Setup specialty"

    return (
      <div className="flex min-w-0 items-center gap-3 sm:gap-5">
        {!isSchedule && !isQueue ? (
          <OperatorHeaderBadge
            showClinicName={!isClinicProfile}
            doctor={operatorDoctor}
            loading={operatorDoctorLoading}
          />
        ) : null}
        <HeaderAccount
          name={user.name}
          image={user.image}
          sub={
            <span className="max-w-[160px] truncate text-xs leading-4 font-normal text-ink-muted">
              Operator · {specialtyLabel}
            </span>
          }
        />
      </div>
    )
  }

  // Admin
  const isOverview = pathname === "/dashboard/admin"

  if (isOverview) {
    return (
      <div className="flex min-w-0 items-center gap-3">
        <div className="hidden min-w-0 flex-col items-end sm:flex">
          <span className="text-xs leading-[15px] font-semibold tracking-[0.2px] text-ink">
            System Admin
          </span>
          <span className="font-mono text-[11px] leading-4 text-ink-muted">
            {user.email ?? "admin@caresync.com"}
          </span>
        </div>
        <RoleBadge role="Admin" />
      </div>
    )
  }

  return <RoleBadge role="Admin" />
}

/* -------------------------------------------------------------------------- */
/*  Shell                                                                      */
/* -------------------------------------------------------------------------- */

const DRAWER_BACKDROP = { hidden: { opacity: 0 }, visible: { opacity: 1 } }
const DRAWER_PANEL = { hidden: { x: "-100%" }, visible: { x: 0 } }

function ShellHeader({
  area,
  pathname,
  user,
  onOpenMenu,
  mobileOpen,
}: {
  area: Area
  pathname: string | null
  user: { name: string; role: UserRole; email?: string; image?: string | null }
  onOpenMenu: () => void
  mobileOpen: boolean
}) {
  const routeTitle = getPageTitle(pathname)
  const override = useDashboardHeaderState()

  return (
    <>
      <header className="sticky top-0 z-30 flex min-h-16 shrink-0 items-center justify-between gap-2.5 border-b border-line bg-card px-3 py-2 sm:h-16 sm:gap-3 sm:px-6 sm:py-0">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open dashboard navigation"
            aria-expanded={mobileOpen}
            aria-controls="dashboard-mobile-navigation"
            className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-line bg-card text-ink transition-colors outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand/40 sm:size-10 lg:hidden"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
          <h1 className="line-clamp-2 font-display text-[15px] leading-5 font-bold tracking-[-0.2px] text-ink sm:truncate sm:text-[22px] sm:leading-[30px] lg:text-[24px]">
            {override?.title ?? routeTitle}
          </h1>
        </div>

        <div className="flex min-w-0 shrink-0 items-center">
          <HeaderRight
            area={area}
            pathname={pathname}
            user={user}
            overrideMeta={override?.meta}
          />
        </div>
      </header>
    </>
  )
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isReady, logout } = useAuth()
  const store = useDashboardStore()

  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [prevPathname, setPrevPathname] = React.useState(pathname)
  const redirectedRef = React.useRef(false)
  const closeButtonRef = React.useRef<HTMLButtonElement>(null)

  // Close the mobile drawer whenever the route changes.
  if (prevPathname !== pathname) {
    setPrevPathname(pathname)
    setMobileOpen(false)
  }

  const routeArea = getAreaFromPath(pathname)
  const roleArea = user ? AREA_BY_ROLE[user.role] : null
  const area: Area = routeArea ?? roleArea ?? "patient"
  const wrongArea =
    isReady && !!user && !!routeArea && routeArea !== roleArea
  const guest = isReady && !user
  const blocked = !isReady || guest || wrongArea
  const isProfilePage = pathname === "/profile" || pathname === "/profile/"

  // Role guard: send guests to login (returning afterwards) and keep each
  // role inside its own workspace.
  React.useEffect(() => {
    if (!isReady) return

    if (!user) {
      if (redirectedRef.current) return
      redirectedRef.current = true
      const next =
        pathname &&
        (pathname.startsWith("/dashboard") || pathname.startsWith("/profile"))
          ? `?next=${encodeURIComponent(pathname)}`
          : ""
      toast.message("Please sign in to open your dashboard", {
        description: "You'll return to this page right after logging in.",
      })
      router.replace(`/login${next}`)
      return
    }

    if (routeArea && routeArea !== AREA_BY_ROLE[user.role]) {
      if (redirectedRef.current) return
      redirectedRef.current = true
      toast.info("That workspace belongs to a different role", {
        description: "Taking you to your own dashboard instead.",
      })
      router.replace(getDashboardPath(user.role))
    }
  }, [isReady, user, routeArea, pathname, router])

  // Mobile drawer: lock page scroll, close on Escape, manage focus.
  React.useEffect(() => {
    if (!mobileOpen) return

    const previouslyFocused = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    closeButtonRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileOpen(false)
    }

    document.addEventListener("keydown", handleKeyDown)

    return () => {
      document.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [mobileOpen])

  const handleLogout = React.useCallback(() => {
    // Stop the role guard from bouncing to /login while the route changes.
    redirectedRef.current = true
    setMobileOpen(false)
    logout()
    toast.success("Logged out successfully", {
      description: "Your session has been cleared. See you soon!",
    })
    router.push("/")
  }, [logout, router])

  if (blocked || !user) {
    return (
      <GuardScreen
        state={!isReady ? "loading" : !user ? "guest" : "role"}
      />
    )
  }

  const badges: Record<BadgeKey, number> = {
    verifications: store.pendingVerifications,
  }
  const closeMobileMenu = () => setMobileOpen(false)

  if (isProfilePage) {
    return (
      <div className="min-h-svh bg-page text-ink">
        <a
          href="#dashboard-main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>
        <header className="flex h-[65px] items-center border-b border-line bg-card">
          <div className="mx-auto flex h-full w-full max-w-[896px] items-center justify-between gap-3 px-4 sm:px-6">
            <Link
              href={getDashboardPath(user.role)}
              className="inline-flex items-center gap-2 rounded-md text-sm leading-5 font-semibold tracking-[0.1px] text-ink-muted transition-colors outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <ArrowLeft className="size-5" aria-hidden="true" />
              Back to Dashboard
            </Link>
            <ThemeToggleButton />
          </div>
        </header>
        <main
          id="dashboard-main"
          className="mx-auto w-full max-w-[896px] px-4 py-6 sm:px-6"
        >
          {children}
        </main>
      </div>
    )
  }

  const nav = NAV[area]

  return (
    <div className="min-h-svh bg-page text-ink">
        <a
          href="#dashboard-main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>

        {/* Desktop sidebar */}
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-[256px] flex-col border-r border-line bg-card lg:flex">
          <SidebarContent
            nav={nav}
            pathname={pathname}
            badges={badges}
            onLogout={handleLogout}
          />
        </aside>

        {/* Mobile drawer */}
        <AnimatePresence>
          {mobileOpen ? (
            <motion.div
              key="dashboard-drawer"
              id="dashboard-mobile-navigation"
              initial="hidden"
              animate="visible"
              exit="hidden"
              transition={{ duration: 0.3, ease: DASH_EASE }}
              className="fixed inset-0 z-50 lg:hidden"
            >
              <motion.button
                type="button"
                tabIndex={-1}
                aria-label="Close navigation"
                variants={DRAWER_BACKDROP}
                onClick={closeMobileMenu}
                className="absolute inset-0 cursor-default bg-ink/40 backdrop-blur-[2px]"
              />
              <motion.aside
                role="dialog"
                aria-modal="true"
                aria-label="Dashboard navigation"
                variants={DRAWER_PANEL}
                className="absolute inset-y-0 left-0 flex w-[272px] max-w-[86vw] flex-col bg-card shadow-[0_24px_60px_-12px_rgba(24,28,29,0.5)]"
              >
                <SidebarContent
                  nav={nav}
                  pathname={pathname}
                  badges={badges}
                  onNavigate={closeMobileMenu}
                  onClose={closeMobileMenu}
                  closeButtonRef={closeButtonRef}
                  onLogout={handleLogout}
                />
              </motion.aside>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Workspace */}
        <div className="flex min-h-svh flex-col lg:pl-[256px]">
          <ShellHeader
            area={area}
            pathname={pathname}
            user={user}
            onOpenMenu={() => setMobileOpen(true)}
            mobileOpen={mobileOpen}
          />

          <main id="dashboard-main" className="flex-1 px-4 py-6 sm:px-6">
            <div className="mx-auto w-full max-w-[976px]">{children}</div>
          </main>
        </div>
      </div>
  )
}
