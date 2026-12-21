"use client"

import * as React from "react"

import { useAuth } from "@/components/auth-provider"
import {
  ApiError,
  doctorApi,
  paymentApi,
  slotApi,
  userApi,
  type BackendDoctor,
  type BackendPayment,
  type BackendSlot,
  type SlotMutationPayload,
} from "@/lib/api"
import {
  formatDate,
  getSlotValidationError,
  INITIAL_QUEUE,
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
  savedDoctors: BackendDoctor[]
  slots: ScheduleSlot[]
  slotsLoading: boolean
  slotsError: string | null
  queue: QueuePatient[]
  verifications: VerificationRequest[]
  cancelAppointment: (id: string) => void
  setDoctorSaved: (slug: string, saved: boolean) => void
  toggleSavedDoctor: (doctorId: string, saved: boolean) => Promise<void>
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

function getDoctorDisplayName(doctor?: BackendDoctor): string {
  if (!doctor) return "Medical Specialist"
  if (typeof doctor.userId === "object" && doctor.userId?.name) {
    return doctor.userId.name
  }
  return doctor.clinic?.name || "Medical Specialist"
}

function mapBackendPayment(
  payment: BackendPayment,
  doctorById: Map<string, BackendDoctor>
): PatientPayment {
  const doctor = doctorById.get(payment.doctorId)
  const rawDate = payment.paidAt || payment.createdAt || ""
  const date = rawDate ? rawDate.slice(0, 10) : getTodayIso()
  const statusMap: Record<BackendPayment["status"], PatientPayment["status"]> =
    {
      PAID: "Paid",
      UNPAID: "Unpaid",
      FAILED: "Failed",
      CANCELLED: "Unpaid",
    }

  return {
    id: payment._id,
    txId: payment.transactionId,
    invoiceNo: `INV-${payment.transactionId.slice(-6).toUpperCase()}`,
    appointmentId: payment.appointmentId,
    doctorSlug: payment.doctorId,
    doctorName: getDoctorDisplayName(doctor),
    doctorSpecialty: doctor?.departmentName || doctor?.specialty,
    date,
    amount: payment.amount,
    method: payment.paymentMethod,
    gateway: payment.gateway === "STRIPE" ? "Stripe" : "SSLCommerz",
    status: statusMap[payment.status],
  }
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

/** Local calendar date in YYYY-MM-DD for new slots and default form values. */
export function getTodayIso() {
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
  const patientUserId =
    isReady && user?.role === "Patient" ? user.id ?? null : null

  const [appointments, setAppointments] = React.useState<PatientAppointment[]>(
    []
  )
  const [payments, setPayments] = React.useState<PatientPayment[]>([])
  const [savedSlugs, setSavedSlugs] = React.useState<string[]>([])
  const [savedDoctors, setSavedDoctors] = React.useState<BackendDoctor[]>([])
  const [slots, setSlots] = React.useState<ScheduleSlot[]>([])
  const [loadedOperatorId, setLoadedOperatorId] = React.useState<string | null>(
    null
  )
  const [slotsError, setSlotsError] = React.useState<string | null>(null)
  const [queue, setQueue] = React.useState(INITIAL_QUEUE)
  const [verifications, setVerifications] = React.useState<VerificationRequest[]>(
    []
  )

  React.useEffect(() => {
    if (!patientUserId) return

    let active = true

    Promise.all([
      userApi.getById(patientUserId).catch(() => null),
      paymentApi.list().catch(() => []),
      doctorApi
        .listPaginated({ limit: 100 })
        .then((res) => res.doctors)
        .catch(() => [] as BackendDoctor[]),
    ]).then(([backendUser, allPayments, allDoctors]) => {
      if (!active) return

      const doctorById = new Map(allDoctors.map((doc) => [doc._id, doc]))
      const savedIds = backendUser?.savedDoctors ?? []
      const matchedSaved = savedIds
        .map((id) => doctorById.get(id))
        .filter((doc): doc is BackendDoctor => Boolean(doc))

      setSavedDoctors(matchedSaved)
      setSavedSlugs(matchedSaved.map((doc) => doc._id))

      const myPayments = allPayments
        .filter((p) => p.patientId === patientUserId)
        .map((p) => mapBackendPayment(p, doctorById))

      setPayments(myPayments)
    })

    return () => {
      active = false
    }
  }, [patientUserId])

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

  const toggleSavedDoctor = React.useCallback(
    async (doctorId: string, saved: boolean) => {
      if (!patientUserId) return

      if (saved) {
        await userApi.addSavedDoctor(patientUserId, doctorId)
        const doc = await doctorApi.getById(doctorId).catch(() => null)
        if (doc) {
          setSavedDoctors((prev) =>
            prev.some((item) => item._id === doc._id) ? prev : [...prev, doc]
          )
        }
        setDoctorSaved(doctorId, true)
      } else {
        await userApi.removeSavedDoctor(patientUserId, doctorId)
        setSavedDoctors((prev) => prev.filter((item) => item._id !== doctorId))
        setDoctorSaved(doctorId, false)
      }
    },
    [patientUserId, setDoctorSaved]
  )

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
      const reviewedOn = getTodayIso()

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
      appointments: patientUserId ? appointments : [],
      payments: patientUserId ? payments : [],
      savedSlugs: patientUserId ? savedSlugs : [],
      savedDoctors: patientUserId ? savedDoctors : [],
      slots: operatorUserId ? slots : [],
      slotsLoading,
      slotsError: operatorUserId ? slotsError : null,
      queue,
      verifications,
      cancelAppointment,
      setDoctorSaved,
      toggleSavedDoctor,
      createSlot,
      updateSlot,
      removeSlot,
      refreshSlots,
      startConsult,
      completeConsult,
      setVerificationStatus,
    }),
    [
      patientUserId,
      appointments,
      payments,
      savedSlugs,
      savedDoctors,
      operatorUserId,
      slots,
      slotsLoading,
      slotsError,
      queue,
      verifications,
      cancelAppointment,
      setDoctorSaved,
      toggleSavedDoctor,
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
