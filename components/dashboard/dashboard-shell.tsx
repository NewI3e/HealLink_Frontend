"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Heart,
  HeartPulse,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Mail,
  Menu,
  ShieldCheck,
  Sparkles,
  Stethoscope,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useDashboardStore } from "@/components/dashboard/dashboard-store"
import { DASH_EASE, InitialsAvatar } from "@/components/dashboard/ui"
import {
  NOTIFICATIONS,
  type DashboardNotification,
} from "@/lib/dashboard-data"
import { cn } from "@/lib/utils"

/* -------------------------------------------------------------------------- */
/*  Workspace configuration                                                    */
/* -------------------------------------------------------------------------- */

type Area = "patient" | "operator" | "admin"
type BadgeKey = "upcoming" | "saved" | "queue" | "verifications"

const AREA_BY_ROLE: Record<UserRole, Area> = {
  Patient: "patient",
  Doctor: "operator",
  Admin: "admin",
}

const AREA_META: Record<
  Area,
  { workspace: string; tagline: string; icon: LucideIcon }
> = {
  patient: {
    workspace: "Patient workspace",
    tagline: "Visits, payments & saved care",
    icon: HeartPulse,
  },
  operator: {
    workspace: "Specialist workspace",
    tagline: "Schedule, patients & earnings",
    icon: Stethoscope,
  },
  admin: {
    workspace: "Admin console",
    tagline: "Verification, people & revenue",
    icon: ShieldCheck,
  },
}

type NavItem = {
  label: string
  href: string
  icon: LucideIcon
  badge?: BadgeKey
  exact?: boolean
}

type NavSection = { title: string; items: NavItem[] }

const NAV: Record<Area, NavSection[]> = {
  patient: [
    {
      title: "My care",
      items: [
        {
          label: "Overview",
          href: "/dashboard/patient",
          icon: LayoutDashboard,
          exact: true,
        },
        {
          label: "My Appointments",
          href: "/dashboard/patient/appointments",
          icon: CalendarDays,
          badge: "upcoming",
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
          badge: "saved",
        },
      ],
    },
    {
      title: "Account",
      items: [{ label: "Profile Settings", href: "/profile", icon: UserRoundCog }],
    },
  ],
  operator: [
    {
      title: "Practice",
      items: [
        {
          label: "Overview",
          href: "/dashboard/operator",
          icon: LayoutDashboard,
          exact: true,
        },
        {
          label: "Schedule & Slots",
          href: "/dashboard/operator/schedule",
          icon: CalendarClock,
        },
        {
          label: "Patient Queue",
          href: "/dashboard/operator/patients",
          icon: UsersRound,
          badge: "queue",
        },
      ],
    },
    {
      title: "Account",
      items: [{ label: "Profile Settings", href: "/profile", icon: UserRoundCog }],
    },
  ],
  admin: [
    {
      title: "Operations",
      items: [
        {
          label: "Overview",
          href: "/dashboard/admin",
          icon: LayoutDashboard,
          exact: true,
        },
        {
          label: "Doctor Verification",
          href: "/dashboard/admin/verification",
          icon: ShieldCheck,
          badge: "verifications",
        },
        {
          label: "User Management",
          href: "/dashboard/admin/users",
          icon: UsersRound,
        },
        {
          label: "Transactions",
          href: "/dashboard/admin/transactions",
          icon: Wallet,
        },
      ],
    },
    {
      title: "Account",
      items: [{ label: "Profile Settings", href: "/profile", icon: UserRoundCog }],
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

function isNavActive(
  pathname: string | null,
  item: Pick<NavItem, "href" | "exact">
) {
  if (!pathname) return false
  if (item.exact) return pathname === item.href
  return pathname === item.href || pathname.startsWith(`${item.href}/`)
}

function getPageTitle(nav: NavSection[], pathname: string | null) {
  const items = nav.flatMap((section) => section.items)
  return (
    items.find((item) => isNavActive(pathname, item))?.label ?? "Dashboard"
  )
}

const NOTIFICATION_STYLE: Record<
  DashboardNotification["tone"],
  { icon: LucideIcon; className: string }
> = {
  brand: { icon: CalendarClock, className: "bg-brand-soft/60 text-brand" },
  emerald: {
    icon: CheckCircle2,
    className: "bg-emerald-50 text-emerald-700",
  },
  amber: { icon: AlertCircle, className: "bg-amber-50 text-amber-700" },
  terracotta: {
    icon: Sparkles,
    className: "bg-[#f6e7dd] text-terracotta",
  },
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
          className="flex size-14 items-center justify-center rounded-2xl bg-brand text-white shadow-[0_18px_40px_-18px_rgba(0,89,92,0.8)]"
        >
          <HeartPulse className="size-7" aria-hidden="true" />
        </motion.span>
        <p className="mt-5 font-display text-lg leading-6 font-semibold tracking-[-0.3px] text-ink">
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
  area,
  nav,
  pathname,
  badges,
  onNavigate,
  onClose,
  closeButtonRef,
}: {
  area: Area
  nav: NavSection[]
  pathname: string | null
  badges: Record<BadgeKey, number>
  onNavigate?: () => void
  onClose?: () => void
  closeButtonRef?: React.RefObject<HTMLButtonElement | null>
}) {
  const meta = AREA_META[area]
  const WorkspaceIcon = meta.icon

  return (
    <>
      <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-line/70 px-5">
        <Link
          href="/"
          onClick={onNavigate}
          aria-label="HealLink — Home"
          className="flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-brand text-white">
            <HeartPulse className="size-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="font-display text-[18px] leading-5 font-semibold tracking-[-0.45px] text-ink">
              HealLink
            </span>
            <span className="text-[10px] leading-3.5 font-semibold tracking-[0.16em] text-ink-muted/75 uppercase">
              Care dashboard
            </span>
          </span>
        </Link>
        {onClose ? (
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors outline-none hover:bg-surface hover:text-ink focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-5">
        <div className="rounded-xl border border-line/70 bg-surface/70 p-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
              <WorkspaceIcon className="size-[18px]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] leading-4 font-semibold text-ink">
                {meta.workspace}
              </p>
              <p className="mt-0.5 truncate text-[11px] leading-4 text-ink-muted">
                {meta.tagline}
              </p>
            </div>
          </div>
        </div>

        <nav aria-label="Dashboard" className="mt-6 flex flex-col gap-6">
          {nav.map((section) => (
            <div key={section.title}>
              <p className="px-2.5 text-[10.5px] leading-4 font-semibold tracking-[0.16em] text-ink-muted/75 uppercase">
                {section.title}
              </p>
              <ul className="mt-2 flex flex-col gap-1">
                {section.items.map((item) => {
                  const active = isNavActive(pathname, item)
                  const count = item.badge ? badges[item.badge] : 0
                  const Icon = item.icon

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group flex h-10 items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] leading-5 font-semibold tracking-[0.05px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                          active
                            ? "bg-brand text-white shadow-[0_10px_24px_-14px_rgba(0,89,92,0.95)]"
                            : "text-ink-muted hover:bg-surface hover:text-ink"
                        )}
                      >
                        <Icon
                          className={cn(
                            "size-[18px] shrink-0 transition-colors",
                            active
                              ? "text-white"
                              : "text-ink-muted/80 group-hover:text-brand"
                          )}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                        {item.badge && count > 0 ? (
                          <span
                            className={cn(
                              "ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] leading-none font-semibold",
                              active
                                ? "bg-white/20 text-white"
                                : "bg-brand-soft/70 text-brand"
                            )}
                          >
                            {count}
                            <span className="sr-only"> pending items</span>
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="shrink-0 border-t border-line/70 p-4">
        <div className="rounded-xl border border-line/70 bg-surface/70 p-3.5">
          <p className="flex items-center gap-2 text-xs leading-4 font-semibold text-ink">
            <LifeBuoy className="size-4 shrink-0 text-brand" aria-hidden="true" />
            Here whenever you need us
          </p>
          <p className="mt-1 text-[11.5px] leading-4 text-ink-muted">
            Care coordination runs 24/7. For emergencies in Bangladesh, call
            16263.
          </p>
          <a
            href="mailto:support@heallink.health"
            className="mt-2.5 inline-flex items-center gap-1.5 rounded text-[11.5px] leading-4 font-semibold text-brand underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
          >
            <Mail className="size-3.5" aria-hidden="true" />
            support@heallink.health
          </a>
        </div>
      </div>
    </>
  )
}

/* -------------------------------------------------------------------------- */
/*  Notifications                                                              */
/* -------------------------------------------------------------------------- */

function NotificationsMenu({ items }: { items: DashboardNotification[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Notifications, ${items.length} unread`}
        className="relative inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line bg-white text-ink-muted transition-colors outline-none hover:bg-surface hover:text-ink focus-visible:ring-2 focus-visible:ring-brand/40 data-[popup-open]:bg-surface"
      >
        <Bell className="size-4" aria-hidden="true" />
        <span
          aria-hidden="true"
          className="absolute top-2 right-2.5 size-2 rounded-full bg-terracotta ring-2 ring-white"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        style={{ width: "min(340px, calc(100vw - 2rem))" }}
        className="rounded-xl border border-line/70 bg-white p-0 text-ink shadow-[0_24px_60px_-24px_rgba(24,28,29,0.35)] ring-0"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line/60 px-4 py-3">
          <p className="font-display text-sm leading-5 font-semibold text-ink">
            Notifications
          </p>
          <span className="rounded-full bg-brand-soft/60 px-2 py-0.5 text-[10.5px] leading-4 font-semibold text-brand">
            {items.length} new
          </span>
        </div>
        <div className="max-h-[330px] overflow-y-auto p-1.5">
          {items.map((item) => {
            const tone = NOTIFICATION_STYLE[item.tone]
            const ToneIcon = tone.icon

            return (
              <div key={item.id} className="flex gap-3 rounded-lg px-2.5 py-2.5">
                <span
                  className={cn(
                    "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                    tone.className
                  )}
                >
                  <ToneIcon className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] leading-4 font-semibold text-ink">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs leading-4 text-ink-muted">
                    {item.detail}
                  </p>
                  <p className="mt-1 text-[11px] leading-4 text-ink-muted/75">
                    {item.time}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/* -------------------------------------------------------------------------- */
/*  Shell                                                                      */
/* -------------------------------------------------------------------------- */

const DRAWER_BACKDROP = { hidden: { opacity: 0 }, visible: { opacity: 1 } }
const DRAWER_PANEL = { hidden: { x: "-100%" }, visible: { x: 0 } }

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

  const nav = NAV[area]
  const pageTitle = getPageTitle(nav, pathname)
  const badges: Record<BadgeKey, number> = {
    upcoming: store.appointments.filter(
      (appointment) =>
        appointment.status === "Pending" ||
        appointment.status === "Confirmed"
    ).length,
    saved: store.savedSlugs.length,
    queue: store.queue.filter((patient) => patient.status !== "Completed")
      .length,
    verifications: store.verifications.filter(
      (request) => request.status === "Pending"
    ).length,
  }
  const notifications = NOTIFICATIONS[area]
  const closeMobileMenu = () => setMobileOpen(false)

  return (
    <div className="min-h-svh bg-page text-ink">
      <a
        href="#dashboard-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[272px] flex-col border-r border-line/70 bg-white lg:flex">
        <SidebarContent
          area={area}
          nav={nav}
          pathname={pathname}
          badges={badges}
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
              className="absolute inset-y-0 left-0 flex w-[290px] max-w-[86vw] flex-col bg-white shadow-[0_24px_60px_-12px_rgba(24,28,29,0.5)]"
            >
              <SidebarContent
                area={area}
                nav={nav}
                pathname={pathname}
                badges={badges}
                onNavigate={closeMobileMenu}
                onClose={closeMobileMenu}
                closeButtonRef={closeButtonRef}
              />
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Workspace */}
      <div className="flex min-h-svh flex-col lg:pl-[272px]">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line/70 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open dashboard navigation"
              aria-expanded={mobileOpen}
              aria-controls="dashboard-mobile-navigation"
              className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line bg-white text-ink transition-colors outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand/40 lg:hidden"
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="text-[10.5px] leading-3 font-semibold tracking-[0.14em] text-ink-muted/75 uppercase">
                Dashboard
              </p>
              <p className="mt-0.5 truncate font-display text-[15px] leading-5 font-semibold tracking-[-0.2px] text-ink">
                {pageTitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <Link
              href="/"
              className="hidden h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs leading-4 font-semibold text-ink transition-colors outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand/40 md:inline-flex"
            >
              <ArrowLeft className="size-3.5 text-brand" aria-hidden="true" />
              Back to website
            </Link>

            <NotificationsMenu items={notifications} />

            <span
              aria-hidden="true"
              className="hidden h-6 w-px bg-line/70 sm:block"
            />

            <Link
              href="/profile"
              aria-label={`Open profile settings for ${user.name}`}
              className="flex items-center gap-2.5 rounded-lg p-0.5 transition-colors outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand/40 sm:p-1 sm:pr-2"
            >
              <InitialsAvatar
                name={user.name}
                image={user.image}
                className="size-9"
                textClassName="text-[11px]"
              />
              <span className="hidden min-w-0 flex-col sm:flex">
                <span className="max-w-[128px] truncate text-xs leading-4 font-semibold text-ink">
                  {user.name}
                </span>
                <span className="text-[11px] leading-3.5 font-semibold text-brand">
                  {user.role}
                </span>
              </span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
              className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line bg-white text-ink-muted transition-colors outline-none hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <LogOut className="size-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        <main
          id="dashboard-main"
          className="flex-1 px-4 pt-6 pb-12 sm:px-6 lg:px-8 lg:pt-8"
        >
          <div className="mx-auto w-full max-w-[1160px]">{children}</div>
        </main>
      </div>
    </div>
  )
}
