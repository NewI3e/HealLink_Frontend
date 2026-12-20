"use client"

import * as React from "react"

import {
  formatDate,
  getSlotValidationError,
  INITIAL_APPOINTMENTS,
  INITIAL_PATIENT_PAYMENTS,
  INITIAL_QUEUE,
  INITIAL_SAVED_SLUGS,
  INITIAL_SLOTS,
  INITIAL_VERIFICATIONS,
  type PatientAppointment,
  type PatientPayment,
  type Prescription,
  type QueuePatient,
  type ScheduleSlot,
  type SlotInput,
  type VerificationRequest,
  type VerificationStatus,
} from "@/lib/dashboard-data"

export type SlotActionResult =
  | { ok: true; slot?: ScheduleSlot }
  | { ok: false; error: string }

type CompleteConsultInput = {
  notes?: string
  prescription: Prescription
}

type DashboardStoreValue = {
  appointments: PatientAppointment[]
  payments: PatientPayment[]
  savedSlugs: string[]
  slots: ScheduleSlot[]
  queue: QueuePatient[]
  verifications: VerificationRequest[]
  cancelAppointment: (id: string) => void
  setDoctorSaved: (slug: string, saved: boolean) => void
  createSlot: (input: SlotInput) => SlotActionResult
  updateSlot: (id: string, input: SlotInput) => SlotActionResult
  removeSlot: (id: string) => void
  startConsult: (id: string) => void
  completeConsult: (id: string, input: CompleteConsultInput) => void
  setVerificationStatus: (
    id: string,
    status: VerificationStatus,
    note?: string
  ) => void
}

const DashboardContext = React.createContext<DashboardStoreValue | null>(null)

function todayIso() {
  const now = new Date()
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-")
}

/**
 * Holds dashboard domain state for the current browser session so actions
 * taken on one dashboard page (cancelling a visit, approving a specialist,
 * creating a slot) stay in sync with the overview and sidebar counters.
 */
export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [appointments, setAppointments] = React.useState(INITIAL_APPOINTMENTS)
  const [payments] = React.useState(INITIAL_PATIENT_PAYMENTS)
  const [savedSlugs, setSavedSlugs] = React.useState(INITIAL_SAVED_SLUGS)
  const [slots, setSlots] = React.useState(INITIAL_SLOTS)
  const [queue, setQueue] = React.useState(INITIAL_QUEUE)
  const [verifications, setVerifications] = React.useState(
    INITIAL_VERIFICATIONS
  )
  const slotCounter = React.useRef(200)

  const cancelAppointment = React.useCallback((id: string) => {
    setAppointments((prev) =>
      prev.map((appointment) =>
        appointment.id === id && appointment.status === "Pending"
          ? {
              ...appointment,
              status: "Cancelled",
              notes:
                "Cancelled by you before confirmation. No consultation fee was charged.",
            }
          : appointment
      )
    )
  }, [])

  const setDoctorSaved = React.useCallback((slug: string, saved: boolean) => {
    setSavedSlugs((prev) => {
      if (saved) return prev.includes(slug) ? prev : [...prev, slug]
      return prev.filter((item) => item !== slug)
    })
  }, [])

  const createSlot = React.useCallback(
    (input: SlotInput): SlotActionResult => {
      const error = getSlotValidationError(slots, input)

      if (error) return { ok: false, error }

      slotCounter.current += 1
      const slot: ScheduleSlot = {
        id: `SLOT-${slotCounter.current}`,
        ...input,
        status: "Open",
      }

      setSlots((prev) => [...prev, slot])
      return { ok: true, slot }
    },
    [slots]
  )

  const updateSlot = React.useCallback(
    (id: string, input: SlotInput): SlotActionResult => {
      const error = getSlotValidationError(slots, input, id)

      if (error) return { ok: false, error }

      setSlots((prev) =>
        prev.map((slot) => (slot.id === id ? { ...slot, ...input } : slot))
      )
      return { ok: true }
    },
    [slots]
  )

  const removeSlot = React.useCallback((id: string) => {
    setSlots((prev) => prev.filter((slot) => slot.id !== id))
  }, [])

  const startConsult = React.useCallback((id: string) => {
    setQueue((prev) =>
      prev.map((patient) =>
        patient.id === id && patient.status === "Pending"
          ? { ...patient, status: "In-Progress" }
          : patient
      )
    )
  }, [])

  const completeConsult = React.useCallback(
    (id: string, { notes, prescription }: CompleteConsultInput) => {
      const trimmedNotes = notes?.trim()

      setQueue((prev) =>
        prev.map((patient) =>
          patient.id === id
            ? {
                ...patient,
                status: "Completed",
                notes: trimmedNotes || undefined,
                prescription,
              }
            : patient
        )
      )
    },
    []
  )

  const setVerificationStatus = React.useCallback(
    (id: string, status: VerificationStatus, note?: string) => {
      const reviewedOn = todayIso()

      setVerifications((prev) =>
        prev.map((request) =>
          request.id === id
            ? {
                ...request,
                status,
                reviewNote: note ?? request.reviewNote,
                reviewedOn,
              }
            : request
        )
      )
    },
    []
  )

  const value = React.useMemo<DashboardStoreValue>(
    () => ({
      appointments,
      payments,
      savedSlugs,
      slots,
      queue,
      verifications,
      cancelAppointment,
      setDoctorSaved,
      createSlot,
      updateSlot,
      removeSlot,
      startConsult,
      completeConsult,
      setVerificationStatus,
    }),
    [
      appointments,
      payments,
      savedSlugs,
      slots,
      queue,
      verifications,
      cancelAppointment,
      setDoctorSaved,
      createSlot,
      updateSlot,
      removeSlot,
      startConsult,
      completeConsult,
      setVerificationStatus,
    ]
  )

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  )
}

export function useDashboardStore() {
  const context = React.useContext(DashboardContext)

  if (!context) {
    throw new Error(
      "useDashboardStore must be used within a DashboardProvider"
    )
  }

  return context
}

/** "Today" for the demo dataset (used only for relative date labels). */
export const DEMO_TODAY_ISO = "2026-12-20"

export function getRelativeDayLabel(iso: string) {
  if (iso === DEMO_TODAY_ISO) return "Today"
  if (iso === "2026-12-21") return "Tomorrow"
  return formatDate(iso, { weekday: false, year: false })
}
