"use client"

import * as React from "react"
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
import type { BackendDoctor } from "@/lib/api"
import { formatMoney } from "@/lib/dashboard-data"

function getDoctorName(doctor: BackendDoctor): string {
  if (typeof doctor.userId === "object" && doctor.userId?.name) {
    return doctor.userId.name
  }
  return doctor.clinic?.name || "Medical Specialist"
}

function getDoctorImage(doctor: BackendDoctor): string | null {
  if (typeof doctor.userId === "object" && doctor.userId?.image) {
    return doctor.userId.image
  }
  return null
}

function getInitials(name: string): string {
  return name
    .replace(/^(dr|prof|mr|mrs|ms|md)\.?\s+/i, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

export function PatientSavedView() {
  const { savedDoctors, toggleSavedDoctor } = useDashboardStore()

  async function handleRemove(doctor: BackendDoctor) {
    const name = getDoctorName(doctor)
    try {
      await toggleSavedDoctor(doctor._id, false)
      toast.success("Removed from saved specialists", {
        description: `${name} is no longer in your wishlist.`,
        action: {
          label: "Undo",
          onClick: () => {
            void toggleSavedDoctor(doctor._id, true)
          },
        },
      })
    } catch {
      toast.error("Could not update saved specialists")
    }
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
              <Link href="/specialists" className={buttonClass("primary", "sm")}>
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
            {savedDoctors.map((doctor) => {
              const name = getDoctorName(doctor)
              const image = getDoctorImage(doctor)
              const specialty = doctor.departmentName || doctor.specialty
              const clinicLine = [doctor.clinic?.name, doctor.clinic?.city]
                .filter(Boolean)
                .join(" · ")

              return (
                <motion.li
                  key={doctor._id}
                  layout
                  initial={{ opacity: 0, y: 14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.3, ease: DASH_EASE }}
                  className="flex"
                >
                  <article className="flex min-h-[160px] w-full flex-col rounded-lg border border-line bg-card p-5">
                    <div className="flex items-start gap-3">
                      <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-brand-soft text-sm font-semibold text-brand">
                        {image ? (
                          // eslint-disable-next-line @next/next/no-img-element -- doctor avatars may come from ImgBB or external OAuth URLs
                          <img
                            src={image}
                            alt={name}
                            className="size-full object-cover"
                          />
                        ) : (
                          <span aria-hidden="true">
                            {getInitials(name) || "DR"}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate font-display text-[18px] leading-6 font-semibold tracking-[-0.1px] text-ink">
                          {name}
                        </h2>
                        <p className="mt-0.5 truncate text-xs leading-[18px] font-medium tracking-[0.1px] text-brand">
                          {specialty} · {formatMoney(doctor.baseFee)} / visit
                        </p>
                        <p className="truncate text-xs leading-[18px] tracking-[0.1px] text-ink-muted">
                          {clinicLine || "Online consultation available"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-auto flex items-center gap-2 pt-4">
                      <Link
                        href={`/specialists/${doctor._id}`}
                        aria-label={`Book again with ${name}`}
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
                        aria-label={`Remove ${name} from saved specialists`}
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
              )
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  )
}
