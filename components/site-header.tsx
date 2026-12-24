"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { AnimatePresence, motion } from "motion/react"
import {
  CalendarDays,
  Check,
  ChevronDown,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  UserRoundCog,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { getDashboardPath, useAuth } from "@/components/auth-provider"
import { cn } from "@/lib/utils"

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Find Specialists", href: "/specialists" },
  { label: "Clinics & Departments", href: "/clinics" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "AI Health Assistant", href: "/ai-assistant", ai: true },
] as const

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

function isActivePath(pathname: string | null, href: string) {
  if (!pathname) return false
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

function useMounted() {
  return React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
}

const THEME_OPTIONS = [
  { value: "light", label: "Light Theme", icon: Sun },
  { value: "dark", label: "Dark Theme", icon: Moon },
] as const

function ThemeMenu() {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()
  const currentTheme = mounted ? resolvedTheme : undefined
  const isDark = currentTheme === "dark"
  const CurrentIcon = isDark ? Moon : Sun

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Change color theme"
        className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-line bg-white px-2 text-ink transition-colors outline-none hover:bg-brand-soft/50 focus-visible:ring-2 focus-visible:ring-brand/40 data-[popup-open]:bg-brand-soft/50 sm:px-2.5"
      >
        <CurrentIcon
          className="size-4 text-brand sm:size-[18px]"
          aria-hidden="true"
        />
        <span className="hidden text-xs leading-4 font-semibold tracking-[0.2px] sm:inline">
          {isDark ? "Dark" : "Light"}
        </span>
        <ChevronDown
          className="hidden size-4 text-ink-muted sm:block"
          aria-hidden="true"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-48 rounded-lg border border-line bg-card p-1.5 text-ink shadow-lg ring-0"
      >
        <div className="px-2.5 py-1.5 text-[11px] leading-4 font-semibold tracking-[0.4px] text-ink-muted uppercase">
          Appearance
        </div>
        {THEME_OPTIONS.map((option) => {
          const Icon = option.icon
          const active = currentTheme === option.value

          return (
            <DropdownMenuItem
              key={option.value}
              onClick={() => setTheme(option.value)}
              className="cursor-pointer gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium text-ink focus:bg-brand-soft/70 focus:text-brand"
            >
              <Icon className="size-4 text-brand" aria-hidden="true" />
              <span className="flex-1">{option.label}</span>
              {active ? (
                <Check className="size-4 text-brand" aria-hidden="true" />
              ) : null}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function SiteHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isReady, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = React.useState(false)

  function closeMobileMenu() {
    setMobileOpen(false)
  }

  function handleLogout() {
    closeMobileMenu()
    logout()
    toast.success("Logged out successfully", {
      description: "Your session has been cleared. See you soon!",
    })
    router.push("/")
  }

  const secondaryItem =
    user?.role === "Doctor"
      ? {
          label: "Schedule Queue",
          href: "/dashboard/operator/schedule",
          icon: CalendarDays,
        }
      : user?.role === "Admin"
        ? {
            label: "Verification Queue",
            href: "/dashboard/admin/verification",
            icon: ShieldCheck,
          }
        : {
            label: "My Appointments",
            href: "/dashboard/patient/appointments",
            icon: CalendarDays,
          }

  return (
    <header className="sticky top-0 z-40 w-full max-w-full border-b border-line bg-white">
      <div className="mx-auto flex h-16 min-w-0 max-w-[1280px] items-center justify-between gap-2 px-3 sm:gap-6 sm:px-6">
        {/* Brand */}
        <Link
          href="/"
          onClick={closeMobileMenu}
          aria-label="HealLink — Home"
          className="flex min-w-0 items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 sm:gap-2.5"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-brand text-white sm:size-9">
            <HeartPulse className="size-[18px] sm:size-5" aria-hidden="true" />
          </span>
          <span className="truncate font-display text-base leading-6 font-semibold tracking-[-0.45px] text-ink sm:text-[18px]">
            HealthLink
          </span>
        </Link>

        {/* Primary navigation */}
        <nav
          aria-label="Primary"
          className="hidden h-full items-center gap-7 lg:flex"
        >
          {NAV_LINKS.map((link) => {
            const active = isActivePath(pathname, link.href)

            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-full items-center gap-1.5 text-sm leading-5 font-semibold tracking-[0.1px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                  active ? "text-brand" : "text-ink-muted hover:text-brand"
                )}
              >
                {"ai" in link && link.ai ? (
                  <Sparkles
                    className="size-[18px] shrink-0 text-terracotta"
                    aria-hidden="true"
                  />
                ) : null}
                {link.label}
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-brand"
                  />
                ) : null}
              </Link>
            )
          })}
        </nav>

        {/* Account actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          {!isReady ? (
            <div className="flex items-center gap-2" aria-hidden="true">
              <span className="hidden h-[34px] w-[65px] animate-pulse rounded-md bg-brand-soft/70 sm:block" />
              <span className="h-9 w-16 animate-pulse rounded-md bg-brand-soft/70 sm:h-[34px] sm:w-[81px]" />
            </div>
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={`Open account menu for ${user.name}`}
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md border border-line bg-surface px-1.5 py-1 transition-colors outline-none hover:bg-brand-soft/60 focus-visible:ring-2 focus-visible:ring-brand/40 data-[popup-open]:bg-brand-soft/60 sm:h-[46px] sm:gap-2.5 sm:px-2.5 sm:py-1.5"
              >
                <Avatar className="size-7 border border-line after:border-line sm:size-8">
                  {user.image ? (
                    <AvatarImage src={user.image} alt={user.name} />
                  ) : null}
                  <AvatarFallback className="bg-brand text-[11px] font-semibold text-white">
                    {getInitials(user.name)}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden min-w-0 flex-col items-start text-left sm:flex">
                  <span className="max-w-[120px] truncate text-xs leading-[15px] font-semibold tracking-[0.2px] text-ink">
                    {user.name}
                  </span>
                  <span className="text-[11px] leading-[13.75px] font-semibold tracking-[0.3px] text-brand">
                    {user.role}
                  </span>
                </span>
                <ChevronDown
                  className="hidden size-[18px] text-ink-muted sm:block"
                  aria-hidden="true"
                />
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-64 rounded-lg border border-line bg-white p-1.5 text-ink shadow-lg ring-0"
              >
                <div className="flex flex-col gap-0.5 px-2.5 py-2">
                  <p className="truncate text-sm font-semibold text-ink">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-ink-muted">
                    {user.email ?? `${user.role} account`}
                  </p>
                </div>
                <DropdownMenuSeparator className="bg-line" />
                <DropdownMenuItem
                  onClick={() => router.push(getDashboardPath(user.role))}
                  className="cursor-pointer gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium text-ink focus:bg-brand-soft/70 focus:text-brand"
                >
                  <LayoutDashboard
                    className="size-4 text-brand"
                    aria-hidden="true"
                  />
                  Dashboard
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => router.push(secondaryItem.href)}
                  className="cursor-pointer gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium text-ink focus:bg-brand-soft/70 focus:text-brand"
                >
                  <secondaryItem.icon
                    className="size-4 text-brand"
                    aria-hidden="true"
                  />
                  {secondaryItem.label}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => router.push("/profile")}
                  className="cursor-pointer gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium text-ink focus:bg-brand-soft/70 focus:text-brand"
                >
                  <UserRoundCog
                    className="size-4 text-brand"
                    aria-hidden="true"
                  />
                  Profile Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-line" />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={handleLogout}
                  className="cursor-pointer gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium focus:bg-red-50"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden h-[34px] items-center justify-center rounded-md border border-line bg-white px-4 text-xs leading-4 font-semibold tracking-[0.2px] text-ink transition-colors hover:bg-brand-soft/50 focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none sm:inline-flex"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="inline-flex h-9 shrink-0 items-center justify-center rounded-md bg-brand px-3 text-xs leading-4 font-semibold tracking-[0.2px] text-white transition-colors hover:bg-brand-strong focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 focus-visible:outline-none sm:h-[34px] sm:px-4"
              >
                Register
              </Link>
            </>
          )}

          <ThemeMenu />

          <button
            type="button"
            aria-label={
              mobileOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMobileOpen((open) => !open)}
            className="inline-flex size-9 items-center justify-center rounded-md border border-line bg-white text-ink transition-colors hover:bg-brand-soft/50 focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none lg:hidden"
          >
            {mobileOpen ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation panel */}
      <AnimatePresence initial={false}>
        {mobileOpen ? (
          <motion.div
            id="mobile-navigation"
            key="mobile-navigation"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-line bg-white lg:hidden"
          >
            <nav
              aria-label="Mobile"
              className="mx-auto flex max-w-[1280px] flex-col px-4 py-3 sm:px-6"
            >
              {NAV_LINKS.map((link) => {
                const active = isActivePath(pathname, link.href)

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={closeMobileMenu}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-11 items-center gap-2 text-sm font-semibold tracking-[0.1px] transition-colors",
                      active ? "text-brand" : "text-ink-muted hover:text-brand"
                    )}
                  >
                    {"ai" in link && link.ai ? (
                      <Sparkles
                        className="size-[18px] text-terracotta"
                        aria-hidden="true"
                      />
                    ) : null}
                    {link.label}
                    {active ? (
                      <span
                        aria-hidden="true"
                        className="ml-auto h-1.5 w-1.5 rounded-full bg-brand"
                      />
                    ) : null}
                  </Link>
                )
              })}

              {isReady && !user ? (
                <div className="mt-2 flex flex-col gap-2 border-t border-line pt-3">
                  <Link
                    href="/login"
                    onClick={closeMobileMenu}
                    className="inline-flex h-10 items-center justify-center rounded-md border border-line bg-white text-sm font-semibold tracking-[0.2px] text-ink transition-colors hover:bg-brand-soft/50"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={closeMobileMenu}
                    className="inline-flex h-10 items-center justify-center rounded-md bg-brand text-sm font-semibold tracking-[0.2px] text-white transition-colors hover:bg-brand-strong"
                  >
                    Register
                  </Link>
                </div>
              ) : null}

              {isReady && user ? (
                <div className="mt-2 flex flex-col gap-2 border-t border-line pt-3">
                  <Link
                    href={getDashboardPath(user.role)}
                    onClick={closeMobileMenu}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand text-sm font-semibold tracking-[0.2px] text-white transition-colors hover:bg-brand-strong"
                  >
                    <LayoutDashboard className="size-4" aria-hidden="true" />
                    Dashboard
                  </Link>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/profile"
                      onClick={closeMobileMenu}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-line bg-white text-sm font-semibold tracking-[0.2px] text-ink transition-colors hover:bg-brand-soft/50"
                    >
                      <UserRoundCog className="size-4" aria-hidden="true" />
                      Profile
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-line bg-white text-sm font-semibold tracking-[0.2px] text-red-600 transition-colors hover:bg-red-50"
                    >
                      <LogOut className="size-4" aria-hidden="true" />
                      Logout
                    </button>
                  </div>
                </div>
              ) : null}
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  )
}
