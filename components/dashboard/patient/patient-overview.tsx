"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Clock,
  Heart,
  MapPin,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  UserRoundCog,
  Video,
  Wallet,
  type LucideIcon,
} from "lucide-react"

import { useAuth } from "@/components/auth-provider"
import { useDashboardStore } from "@/components/dashboard/dashboard-store"
import {
  DetailTile,
  EmptyState,
  Panel,
  PageHeader,
  Reveal,
  StatCard,
  StatusBadge,
  buttonClass,
} from "@/components/dashboard/ui"
import {
  DOCTOR_BY_SLUG,
  formatDate,
  formatMoney,
  getDoctor,
  type PatientAppointment,
} from "@/lib/dashboard-data"

function sortByDateTime(a: PatientAppointment, b: PatientAppointment) {
  return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
}

const QUICK_ACTIONS: Array<{
  href: string
  label: string
  detail: string
  icon: LucideIcon
}> = [
  {
    href: "/dashboard/patient/payments",
    label: "Payments & receipts",
    detail: "Download invoices in one tap",
    icon: ReceiptText,
  },
  {
    href: "/profile",
    label: "Profile settings",
    detail: "Update phone, bio & photo",
    icon: UserRoundCog,
  },
  {
    href: "/dashboard/patient/saved",
    label: "Saved specialists",
    detail: "Your bookmarked care team",
    icon: Heart,
  },
]

export function PatientOverview() {
  const { user } = useAuth()
  const { appointments, payments, savedSlugs } = useDashboardStore()

  const firstName = user?.name.trim().split(/\s+/)[0] || "there"

  const upcoming = appointments
    .filter(
      (appointment) =>
        appointment.status === "Pending" || appointment.status === "Confirmed"
    )
    .sort(sortByDateTime)
  const next = upcoming[0] ?? null
  const nextDoctor = next ? getDoctor(next.doctorSlug) : null

  const completedCount = appointments.filter(
    (appointment) => appointment.status === "Completed"
  ).length
  const paidPayments = payments.filter((payment) => payment.status === "Paid")
  const totalPaid = paidPayments.reduce(
    (sum, payment) => sum + payment.amount,
    0
  )
  const savedDoctors = savedSlugs
    .map((slug) => DOCTOR_BY_SLUG[slug])
    .filter(Boolean)

  const otherAppointments = appointments
    .filter((appointment) => appointment.id !== next?.id)
    .sort((a, b) => sortByDateTime(b, a))
    .slice(0, 4)

  const nextModeIcon = next?.mode === "Online" ? Video : MapPin

  return (
    <div>
      <PageHeader
        eyebrow="Patient dashboard"
        title={`Welcome back, ${firstName}`}
        description="Here's what's coming up in your care journey. Track visits, review payments and keep your saved specialists close."
        actions={
          <Link href="/" className={buttonClass("primary")}>
            <Stethoscope className="size-4" aria-hidden="true" />
            Find a specialist
          </Link>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-3.5 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Upcoming visits"
          value={upcoming.length}
          hint={
            next
              ? `Next: ${formatDate(next.date, { weekday: true, year: false })}`
              : "Nothing booked yet"
          }
          icon={CalendarDays}
          tone="brand"
          delay={0.05}
        />
        <StatCard
          label="Completed consultations"
          value={completedCount}
          hint="Notes saved to your history"
          icon={CheckCircle2}
          tone="emerald"
          delay={0.1}
        />
        <StatCard
          label="Saved specialists"
          value={savedDoctors.length}
          hint="Ready when you need them"
          icon={Heart}
          tone="terracotta"
          delay={0.15}
        />
        <StatCard
          label="Total paid"
          value={formatMoney(totalPaid)}
          hint={`${paidPayments.length} paid ${paidPayments.length === 1 ? "receipt" : "receipts"} in your history`}
          icon={Wallet}
          tone="sky"
          delay={0.2}
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Reveal delay={0.18}>
            {next && nextDoctor ? (
              <Panel
                className="overflow-hidden"
                contentClassName="p-0"
                title={undefined}
              >
                <div className="relative flex flex-wrap items-center justify-between gap-2 overflow-hidden bg-brand px-5 py-3.5 text-white sm:px-6">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-12 -right-8 size-36 rounded-full bg-white/10 blur-2xl"
                  />
                  <p className="relative flex items-center gap-2 text-[11px] leading-4 font-semibold tracking-[0.14em] uppercase">
                    <CalendarClock className="size-4" aria-hidden="true" />
                    Next appointment
                  </p>
                  <StatusBadge
                    status={next.status}
                    className="relative border-transparent bg-white/95 text-ink shadow-sm"
                  />
                </div>

                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-start gap-4">
                    <Image
                      src={nextDoctor.image}
                      alt={nextDoctor.name}
                      width={72}
                      height={72}
                      className="size-16 rounded-2xl object-cover ring-1 ring-line/60 sm:size-[72px]"
                    />
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-lg leading-6 font-semibold tracking-[-0.3px] text-ink">
                        {nextDoctor.name}
                      </h2>
                      <p className="mt-0.5 text-[13px] leading-5 text-ink-muted">
                        {nextDoctor.specialty} · {nextDoctor.department}
                      </p>
                      <p className="mt-1 flex items-start gap-1.5 text-xs leading-4 text-ink-muted">
                        <MapPin
                          className="mt-px size-3.5 shrink-0 text-brand"
                          aria-hidden="true"
                        />
                        <span>{next.location}</span>
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="font-display text-2xl leading-7 font-semibold tracking-[-0.5px] text-ink">
                        {formatMoney(next.fee)}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-4 text-ink-muted">
                        Consultation fee
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
                    <DetailTile
                      icon={CalendarDays}
                      label="Date"
                      value={formatDate(next.date, { weekday: true })}
                    />
                    <DetailTile icon={Clock} label="Time" value={next.time} />
                    <DetailTile
                      icon={nextModeIcon}
                      label="Visit mode"
                      value={
                        next.mode === "Online"
                          ? "Online video"
                          : "In-person visit"
                      }
                    />
                  </div>

                  {next.notes ? (
                    <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-line/70 bg-surface/70 px-4 py-3">
                      <Sparkles
                        className="mt-0.5 size-4 shrink-0 text-terracotta"
                        aria-hidden="true"
                      />
                      <p className="text-[13px] leading-5 text-ink-muted">
                        {next.notes}
                      </p>
                    </div>
                  ) : null}

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs leading-4 text-ink-muted">
                      Booking ref{" "}
                      <span className="font-semibold text-ink">{next.id}</span>{" "}
                      · {next.reason}
                    </p>
                    <Link
                      href="/dashboard/patient/appointments"
                      className={buttonClass("outline", "sm")}
                    >
                      Manage appointment
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </Panel>
            ) : (
              <Panel className="overflow-hidden" contentClassName="p-0">
                <EmptyState
                  icon={CalendarPlus}
                  title="No upcoming appointments"
                  description="When you book a specialist, your next visit will appear here with directions, timing and preparation notes."
                  action={
                    <Link href="/" className={buttonClass("primary", "sm")}>
                      <Stethoscope
                        className="size-3.5"
                        aria-hidden="true"
                      />
                      Find a specialist
                    </Link>
                  }
                  className="py-10"
                />
              </Panel>
            )}
          </Reveal>

          <Reveal delay={0.24}>
            <Panel
              title="Your appointments"
              description="Upcoming bookings, recent visits and past cancellations"
              icon={CalendarDays}
              contentClassName="px-5 py-2 sm:px-6 sm:py-2"
              action={
                <Link
                  href="/dashboard/patient/appointments"
                  className="inline-flex items-center gap-1 rounded text-xs font-semibold text-brand underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
                >
                  View all
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            >
              {otherAppointments.length === 0 ? (
                <EmptyState
                  icon={CalendarDays}
                  title="No other appointments yet"
                  description="Your booking history will build up here after your first consultation."
                  className="py-8"
                />
              ) : (
                <ul className="flex flex-col divide-y divide-line/60">
                  {otherAppointments.map((appointment) => {
                    const doctor = getDoctor(appointment.doctorSlug)

                    return (
                      <li key={appointment.id}>
                        <Link
                          href="/dashboard/patient/appointments"
                          className="group flex items-center gap-3 rounded-lg py-3.5 outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                        >
                          <Image
                            src={doctor.image}
                            alt=""
                            width={40}
                            height={40}
                            className="size-10 shrink-0 rounded-full object-cover ring-1 ring-line/60"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] leading-5 font-semibold text-ink transition-colors group-hover:text-brand">
                              {doctor.name}
                            </p>
                            <p className="truncate text-xs leading-4 text-ink-muted">
                              {formatDate(appointment.date, {
                                weekday: true,
                                year: false,
                              })}{" "}
                              · {appointment.time} · {appointment.mode}
                            </p>
                          </div>
                          <StatusBadge
                            status={appointment.status}
                            className="hidden sm:inline-flex"
                          />
                          <StatusBadge
                            status={appointment.status}
                            dot={false}
                            className="px-2 sm:hidden"
                          />
                          <ChevronRight
                            className="size-4 shrink-0 text-ink-muted/50 transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Panel>
          </Reveal>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Reveal delay={0.22}>
            <Panel
              title="Saved specialists"
              description="Bookmarked for quick follow-ups"
              icon={Heart}
              action={
                <Link
                  href="/dashboard/patient/saved"
                  className="inline-flex items-center gap-1 rounded text-xs font-semibold text-brand underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none"
                >
                  Manage
                </Link>
              }
            >
              {savedDoctors.length === 0 ? (
                <EmptyState
                  icon={Heart}
                  title="No saved specialists yet"
                  description="Bookmark specialists you trust and they'll show up here."
                  action={
                    <Link href="/" className={buttonClass("outline", "sm")}>
                      Browse specialists
                    </Link>
                  }
                  className="py-6"
                />
              ) : (
                <ul className="flex flex-col gap-4">
                  {savedDoctors.slice(0, 3).map((doctor) => (
                    <li key={doctor.slug} className="flex items-center gap-3">
                      <Image
                        src={doctor.image}
                        alt=""
                        width={44}
                        height={44}
                        className="size-11 shrink-0 rounded-xl object-cover ring-1 ring-line/60"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] leading-5 font-semibold text-ink">
                          {doctor.name}
                        </p>
                        <p className="truncate text-xs leading-4 text-ink-muted">
                          {doctor.department} · {formatMoney(doctor.fee)}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-rating">
                        <Star
                          className="size-3.5 fill-current"
                          aria-hidden="true"
                        />
                        {doctor.rating.toFixed(2)}
                        <span className="sr-only"> out of 5</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </Reveal>

          <Reveal delay={0.28}>
            <Panel
              title="Quick actions"
              icon={Sparkles}
              contentClassName="p-2.5 sm:p-3"
            >
              <ul className="flex flex-col">
                {QUICK_ACTIONS.map((action) => {
                  const Icon = action.icon

                  return (
                    <li key={action.href}>
                      <Link
                        href={action.href}
                        className="group flex items-center gap-3 rounded-xl px-2.5 py-2.5 outline-none transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand/40"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft/50 text-brand">
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] leading-5 font-semibold text-ink">
                            {action.label}
                          </span>
                          <span className="block truncate text-xs leading-4 text-ink-muted">
                            {action.detail}
                          </span>
                        </span>
                        <ChevronRight
                          className="size-4 shrink-0 text-ink-muted/50 transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </Panel>
          </Reveal>

          <Reveal delay={0.34}>
            <section className="rounded-2xl border border-[#ecd3c4] bg-[#fbf5f0] p-5">
              <h2 className="flex items-center gap-2 font-display text-[15px] leading-5 font-semibold tracking-[-0.2px] text-ink">
                <Sparkles
                  className="size-4 shrink-0 text-terracotta"
                  aria-hidden="true"
                />
                Before your visit
              </h2>
              <p className="mt-2 text-[13px] leading-5 text-ink-muted">
                Bring an updated medication list, your latest test reports and
                any questions you want to cover. For online visits, join five
                minutes early from a quiet, well-lit room.
              </p>
              <p className="mt-3 flex items-center gap-1.5 text-[11px] leading-4 font-semibold text-terracotta">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                Your records stay private and encrypted.
              </p>
            </section>
          </Reveal>
        </div>
      </div>
    </div>
  )
}
