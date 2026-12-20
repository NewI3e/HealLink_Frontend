"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { HeartOff, Search, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { useDashboardStore } from "@/components/dashboard/dashboard-store"
import {
  DASH_EASE,
  EmptyState,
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
    <div className="flex flex-col gap-6">
      {savedDoctors.length === 0 ? (
        <div className="rounded-lg border border-line bg-card">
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
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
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
                <article className="flex min-h-[160px] w-full flex-col rounded-lg border border-line bg-card p-5">
                  <div className="flex items-start gap-3">
                    <Image
                      src={doctor.image}
                      alt={doctor.name}
                      width={56}
                      height={56}
                      className="size-14 shrink-0 rounded-lg border border-line object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate font-display text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink">
                        {doctor.name}
                      </h2>
                      <p className="mt-0.5 truncate text-xs leading-[18px] font-medium tracking-[0.1px] text-brand">
                        {doctor.department} · {formatMoney(doctor.fee)} / visit
                      </p>
                      <p className="truncate text-xs leading-[18px] tracking-[0.1px] text-ink-muted">
                        Next: {doctor.nextAvailable}
                      </p>
                    </div>
                  </div>

                  <div className="mt-auto flex items-center gap-2 pt-4">
                    <Link
                      href="/"
                      aria-label={`Book again with ${doctor.name}`}
                      className={buttonClass(
                        "primary",
                        "sm",
                        "h-[30px] flex-1 text-[11px] tracking-[0.3px]"
                      )}
                    >
                      Book Again
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleRemove(doctor)}
                      aria-label={`Remove ${doctor.name} from saved specialists`}
                      title="Remove bookmark"
                      className={buttonClass(
                        "outline",
                        "sm",
                        "h-[42px] w-11 px-0 text-[#ba1a1a] focus-visible:ring-red-500/40"
                      )}
                    >
                      <Trash2 className="size-[18px]" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  )
}
