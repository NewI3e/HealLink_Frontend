"use client"

import * as React from "react"

import { useAuth } from "@/components/auth-provider"
import {
  ApiError,
  slotApi,
  type BackendSlot,
  type SlotMutationPayload,
} from "@/lib/api"
import {
  formatDate,
  getSlotValidationError,
  INITIAL_APPOINTMENTS,
  INITIAL_PATIENT_PAYMENTS,
  INITIAL_QUEUE,
  INITIAL_SAVED_SLUGS,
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
  slotsLoading: boolean
  slotsError: string | null
  queue: QueuePatient[]
  verifications: VerificationRequest[]
  cancelAppointment: (id: string) => void
  setDoctorSaved: (slug: string, saved: boolean) => void
  createSlot: (input: SlotInput) => Promise<SlotActionResult>
  updateSlot: (id: string, input: SlotInput) => Promise<SlotActionResult>
  removeSlot: (id: string) => Promise<SlotActionResult>
  refreshSlots: () => Promise<void>
  startConsult: (id: string) => void
  completeConsult: (id: string, input: CompleteConsultInput) => void
  setVerificationStatus: (
    id: string,
    status: VerificationStatus,
    note?: string
  ) => void
}

function mapBackendSlot(slot: BackendSlot): ScheduleSlot {
  return {
    id: slot._id,
    date: slot.date,
    start: slot.startTime,
    end: slot.endTime,
    mode: slot.mode === "ONLINE" ? "Online" : "In-Person",
    fee: slot.fee,
    status: slot.isBooked ? "Full" : "Open",
  }
}

function toSlotPayload(input: SlotInput): SlotMutationPayload {
  return {
    date: input.date,
    startTime: input.start,
    endTime: input.end,
    fee: input.fee,
    mode: input.mode === "Online" ? "ONLINE" : "IN_PERSON",
  }
}

function formatSlotApiError(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session is missing an auth token. Please sign out and sign in again to manage slots."
    }
    return error.message
  }
  return fallback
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
  const { user, isReady } = useAuth()
  const operatorUserId =
    isReady && user?.role === "Doctor" ? user.id ?? null : null

  const [appointments, setAppointments] = React.useState(INITIAL_APPOINTMENTS)
  const [payments] = React.useState(INITIAL_PATIENT_PAYMENTS)
  const [savedSlugs, setSavedSlugs] = React.useState(INITIAL_SAVED_SLUGS)
  const [slots, setSlots] = React.useState<ScheduleSlot[]>([])
  const [loadedOperatorId, setLoadedOperatorId] = React.useState<string | null>(
    null
  )
  const [slotsError, setSlotsError] = React.useState<string | null>(null)
  const [queue, setQueue] = React.useState(INITIAL_QUEUE)
  const [verifications, setVerifications] = React.useState(
    INITIAL_VERIFICATIONS
  )

  const slotsLoading = Boolean(
    operatorUserId && loadedOperatorId !== operatorUserId
  )

  const refreshSlots = React.useCallback(async () => {
    if (!operatorUserId) {
      setSlots([])
      setSlotsError(null)
      setLoadedOperatorId(null)
      return
    }

    setLoadedOperatorId(null)
    setSlotsError(null)

    try {
      const backendSlots = await slotApi.mySlots()
      setSlots(backendSlots.map(mapBackendSlot))
    } catch (error) {
      setSlots([])
      setSlotsError(
        formatSlotApiError(error, "Could not load your consultation slots.")
      )
    } finally {
      setLoadedOperatorId(operatorUserId)
    }
  }, [operatorUserId])

  React.useEffect(() => {
    if (!operatorUserId) return

    let active = true

    slotApi
      .mySlots()
      .then((backendSlots) => {
        if (!active) return
        setSlots(backendSlots.map(mapBackendSlot))
        setSlotsError(null)
        setLoadedOperatorId(operatorUserId)
      })
      .catch((error) => {
        if (!active) return
        setSlots([])
        setSlotsError(
          formatSlotApiError(error, "Could not load your consultation slots.")
        )
        setLoadedOperatorId(operatorUserId)
      })

    return () => {
      active = false
    }
  }, [operatorUserId])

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
    async (input: SlotInput): Promise<SlotActionResult> => {
      const error = getSlotValidationError(slots, input)

      if (error) return { ok: false, error }

      try {
        const created = await slotApi.create(toSlotPayload(input))
        const mapped = mapBackendSlot(created)
        setSlots((prev) => [...prev, mapped])
        setSlotsError(null)
        return { ok: true, slot: mapped }
      } catch (err) {
        return {
          ok: false,
          error: formatSlotApiError(err, "Could not create consultation slot."),
        }
      }
    },
    [slots]
  )

  const updateSlot = React.useCallback(
    async (id: string, input: SlotInput): Promise<SlotActionResult> => {
      const error = getSlotValidationError(slots, input, id)

      if (error) return { ok: false, error }

      try {
        const updated = await slotApi.update(id, toSlotPayload(input))
        const mapped = mapBackendSlot(updated)
        setSlots((prev) =>
          prev.map((slot) => (slot.id === id ? mapped : slot))
        )
        return { ok: true, slot: mapped }
      } catch (err) {
        return {
          ok: false,
          error: formatSlotApiError(err, "Could not update consultation slot."),
        }
      }
    },
    [slots]
  )

  const removeSlot = React.useCallback(
    async (id: string): Promise<SlotActionResult> => {
      try {
        await slotApi.remove(id)
        setSlots((prev) => prev.filter((slot) => slot.id !== id))
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: formatSlotApiError(err, "Could not remove consultation slot."),
        }
      }
    },
    []
  )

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
      slots: operatorUserId ? slots : [],
      slotsLoading,
      slotsError: operatorUserId ? slotsError : null,
      queue,
      verifications,
      cancelAppointment,
      setDoctorSaved,
      createSlot,
      updateSlot,
      removeSlot,
      refreshSlots,
      startConsult,
      completeConsult,
      setVerificationStatus,
    }),
    [
      appointments,
      payments,
      savedSlugs,
      operatorUserId,
      slots,
      slotsLoading,
      slotsError,
      queue,
      verifications,
      cancelAppointment,
      setDoctorSaved,
      createSlot,
      updateSlot,
      removeSlot,
      refreshSlots,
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
