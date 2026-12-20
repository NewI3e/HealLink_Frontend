"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import {
  CalendarClock,
  HeartOff,
  MapPin,
  Search,
  Star,
  Stethoscope,
} from "lucide-react"
import { toast } from "sonner"

import { useDashboardStore } from "@/components/dashboard/dashboard-store"
import {
  DASH_EASE,
  EmptyState,
  PageHeader,
  buttonClass,
} from "@/components/dashboard/ui"
import {
  DOCTOR_BY_SLUG,
  formatMoney,
  type Doctor,
} from "@/lib/dashboard-data"

export function PatientSavedView() {
  const { savedSlugs, setDoctorSaved } = useDashboardStore()

  const savedDoctors = savedSlugs
    .map((slug) => DOCTOR_BY_SLUG[slug])
    .filter((doctor): doctor is Doctor => Boolean(doctor))

  function handleRemove(doctor: Doctor) {
    setDoctorSaved(doctor.slug, false)
    toast.success("Removed from saved specialists", {
      description: `${doctor.name} is no longer in your wishlist.`,
      action: {
        label: "Undo",
        onClick: () => setDoctorSaved(doctor.slug, true),
      },
    })
  }

  return (
    <div>
      <PageHeader
        eyebrow="Wishlist"
        title="Saved Specialists"
        description="Your bookmarked specialists for quick follow-ups and future bookings. Remove anyone you no longer need — you can always save them again."
        actions={
          <Link href="/" className={buttonClass("primary")}>
            <Stethoscope className="size-4" aria-hidden="true" />
            Explore specialists
          </Link>
        }
      />

      {savedDoctors.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-line/70 bg-white">
          <EmptyState
            icon={HeartOff}
            title="Your wishlist is empty"
            description="Save specialists you trust while browsing. They'll appear here so you can book follow-ups faster."
            action={
              <Link href="/" className={buttonClass("primary", "sm")}>
                <Search className="size-3.5" aria-hidden="true" />
                Find a specialist
              </Link>
            }
            className="py-14"
          />
        </div>
      ) : (
        <>
          <p
            className="mt-6 text-xs leading-4 text-ink-muted"
            role="status"
          >
            {savedDoctors.length} saved{" "}
            {savedDoctors.length === 1 ? "specialist" : "specialists"}
          </p>

          <ul className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence mode="popLayout" initial={false}>
              {savedDoctors.map((doctor) => (
                <motion.li
                  key={doctor.slug}
                  layout
                  initial={{ opacity: 0, y: 14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.3, ease: DASH_EASE }}
                  className="flex"
                >
                  <article className="flex w-full flex-col rounded-2xl border border-line/70 bg-white p-5 shadow-[0_1px_2px_rgba(24,28,29,0.04)]">
                    <div className="flex items-start gap-3.5">
                      <Image
                        src={doctor.image}
                        alt={doctor.name}
                        width={64}
                        height={64}
                        className="size-16 shrink-0 rounded-2xl object-cover ring-1 ring-line/60"
                      />
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate font-display text-[15px] leading-5 font-semibold tracking-[-0.2px] text-ink">
                          {doctor.name}
                        </h2>
                        <p className="mt-0.5 text-xs leading-4 text-ink-muted">
                          {doctor.specialty}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-brand-soft/50 px-2 py-0.5 text-[11px] leading-4 font-semibold text-brand">
                            {doctor.department}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] leading-4 font-semibold text-rating">
                            <Star
                              className="size-3 fill-current"
                              aria-hidden="true"
                            />
                            {doctor.rating.toFixed(2)}
                            <span className="font-normal text-ink-muted">
                              ({doctor.reviews})
                            </span>
                            <span className="sr-only"> out of 5</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <dl className="mt-4 grid grid-cols-2 gap-2">
                      <div className="rounded-xl bg-surface/70 px-3 py-2.5">
                        <dt className="text-[10.5px] leading-3.5 font-semibold tracking-[0.08em] text-ink-muted/80 uppercase">
                          Consultation
                        </dt>
                        <dd className="mt-1 font-display text-base leading-5 font-semibold text-ink">
                          {formatMoney(doctor.fee)}
                        </dd>
                      </div>
                      <div className="rounded-xl bg-surface/70 px-3 py-2.5">
                        <dt className="text-[10.5px] leading-3.5 font-semibold tracking-[0.08em] text-ink-muted/80 uppercase">
                          Experience
                        </dt>
                        <dd className="mt-1 font-display text-base leading-5 font-semibold text-ink">
                          {doctor.experienceYears} years
                        </dd>
                      </div>
                    </dl>

                    <p className="mt-3.5 flex items-start gap-1.5 text-xs leading-4 text-ink-muted">
                      <MapPin
                        className="mt-px size-3.5 shrink-0 text-brand"
                        aria-hidden="true"
                      />
                      {doctor.hospital}, {doctor.city}
                    </p>
                    <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-4 text-ink-muted">
                      <CalendarClock
                        className="mt-px size-3.5 shrink-0 text-brand"
                        aria-hidden="true"
                      />
                      <span>
                        Next available:{" "}
                        <span className="font-medium text-ink">
                          {doctor.nextAvailable}
                        </span>
                      </span>
                    </p>

                    <div className="mt-auto flex items-center gap-2 pt-4">
                      <button
                        type="button"
                        onClick={() => handleRemove(doctor)}
                        aria-label={`Remove ${doctor.name} from saved specialists`}
                        className={buttonClass("dangerSoft", "sm", "flex-1")}
                      >
                        <HeartOff
                          className="size-3.5"
                          aria-hidden="true"
                        />
                        Remove
                      </button>
                      <Link
                        href="/"
                        aria-label={`Find availability for ${doctor.name}`}
                        className={buttonClass("outline", "sm", "flex-1")}
                      >
                        Book visit
                      </Link>
                    </div>
                  </article>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </>
      )}
    </div>
  )
}
