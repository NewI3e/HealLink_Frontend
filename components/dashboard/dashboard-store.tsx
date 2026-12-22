"use client"

import * as React from "react"

import { useAuth } from "@/components/auth-provider"
import {
  ApiError,
  adminApi,
  appointmentApi,
  doctorApi,
  paymentApi,
  slotApi,
  userApi,
  type BackendAppointment,
  type BackendDoctor,
  type BackendPayment,
  type BackendSlot,
  type SlotMutationPayload,
} from "@/lib/api"
import {
  formatTime,
  getLocalTodayIso,
  getSlotValidationError,
  type PatientAppointment,
  type PatientAppointmentPrescription,
  type PatientAppointmentStatus,
  type PatientPayment,
  type PatientPaymentStatus,
  type Prescription,
  type QueuePatient,
  type QueueStatus,
  type ScheduleSlot,
  type SlotInput,
} from "@/lib/dashboard-data"

export type SlotActionResult =
  | { ok: true; slot?: ScheduleSlot }
  | { ok: false; error: string }

export type StoreActionResult = { ok: true } | { ok: false; error: string }

type CompleteConsultInput = {
  notes?: string
  prescription: Prescription
}

type DashboardStoreValue = {
  appointments: PatientAppointment[]
  payments: PatientPayment[]
  patientLoading: boolean
  patientError: string | null
  refreshPatientData: () => void
  cancelAppointment: (id: string) => Promise<StoreActionResult>
  reviewAppointment: (
    id: string,
    payload: { rating: number; comment?: string }
  ) => Promise<StoreActionResult>
  savedSlugs: string[]
  savedDoctors: BackendDoctor[]
  setDoctorSaved: (slug: string, saved: boolean) => void
  toggleSavedDoctor: (doctorId: string, saved: boolean) => Promise<void>
  // Operator / doctor workspace
  queue: QueuePatient[]
  operatorPayments: PatientPayment[]
  operatorDoctor: BackendDoctor | null
  operatorLoading: boolean
  operatorError: string | null
  refreshOperatorData: () => void
  startConsult: (id: string) => Promise<StoreActionResult>
  completeConsult: (
    id: string,
    input: CompleteConsultInput
  ) => Promise<StoreActionResult>
  setAttended: (id: string, attended: boolean) => Promise<StoreActionResult>
  // Slots
  slots: ScheduleSlot[]
  slotsLoading: boolean
  slotsError: string | null
  createSlot: (input: SlotInput) => Promise<SlotActionResult>
  updateSlot: (id: string, input: SlotInput) => Promise<SlotActionResult>
  removeSlot: (id: string) => Promise<SlotActionResult>
  refreshSlots: () => Promise<void>
  // Admin sidebar counter
  pendingVerifications: number
}

function getDoctorDisplayName(doctor?: BackendDoctor): string {
  if (!doctor) return "Medical Specialist"
  if (typeof doctor.userId === "object" && doctor.userId?.name) {
    return doctor.userId.name
  }
  return doctor.clinic?.name || "Medical Specialist"
}

function getDoctorDepartment(doctor?: BackendDoctor): string {
  if (!doctor) return ""
  if (doctor.departmentName) return doctor.departmentName
  if (typeof doctor.departmentId === "object" && doctor.departmentId?.name) {
    return doctor.departmentId.name
  }
  return doctor.specialty || ""
}

const APPOINTMENT_STATUS_MAP: Record<
  BackendAppointment["status"],
  PatientAppointmentStatus
> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  IN_PROGRESS: "In-Progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
}

const PAYMENT_STATUS_MAP: Record<
  BackendAppointment["paymentStatus"],
  PatientPaymentStatus
> = {
  UNPAID: "Unpaid",
  PAID: "Paid",
  FAILED: "Failed",
  REFUNDED: "Refunded",
}

function mapBackendPrescription(
  appointment: BackendAppointment
): PatientAppointmentPrescription | null {
  const rx = appointment.prescription
  const diagnosis = rx?.diagnosis || appointment.diagnosis || ""
  const rawMedicines = rx?.medicines?.length
    ? rx.medicines
    : appointment.medicines ?? []
  const medicines = rawMedicines.map((medicine) => ({
    name: medicine.name ?? "",
    dosage: medicine.dosage ?? "",
    duration: medicine.duration ?? "",
    instructions: medicine.instructions ?? "",
  }))
  const rawNotes = rx?.notes ?? ""
  const fileUrl = rx?.fileUrl || appointment.fileUrl || ""
  const issuedAt = rx?.issuedAt ?? appointment.issuedAt ?? null

  if (
    !rx &&
    !diagnosis &&
    medicines.length === 0 &&
    !rawNotes &&
    !fileUrl &&
    !issuedAt
  ) {
    return null
  }

  return {
    diagnosis,
    medicines,
    notes: rawNotes,
    fileUrl,
    issuedAt,
  }
}

function mapQueuePrescription(
  appointment: BackendAppointment
): Prescription | undefined {
  const prescription = mapBackendPrescription(appointment)
  if (!prescription) return undefined

  const sections: Record<string, string> = {}
  let currentSection = ""
  for (const line of prescription.notes.split("\n")) {
    const match = line.match(/^(Advice|Follow-up|Consultation notes):\s*(.*)$/)
    if (match) {
      currentSection = match[1]
      sections[currentSection] = match[2]
    } else if (currentSection) {
      sections[currentSection] = [sections[currentSection], line]
        .filter(Boolean)
        .join("\n")
    }
  }

  const hasLabels = Object.keys(sections).length > 0

  return {
    diagnosis: prescription.diagnosis,
    medicines: prescription.medicines.map((medicine) => ({
      name: medicine.name,
      dose: medicine.dosage || medicine.instructions || "",
      duration: medicine.duration,
    })),
    advice: hasLabels ? sections.Advice ?? "" : prescription.notes,
    followUp: sections["Follow-up"] ?? "",
    notes: sections["Consultation notes"] || undefined,
  }
}

function mapBackendAppointment(
  appointment: BackendAppointment,
  doctorById: Map<string, BackendDoctor>
): PatientAppointment {
  const doctor = doctorById.get(appointment.doctorId)
  const online = appointment.mode === "ONLINE"
  const clinicName = doctor?.clinic?.name ?? appointment.doctorName
  const clinicAddress = [doctor?.clinic?.address, doctor?.clinic?.city]
    .filter(Boolean)
    .join(", ")
  const departmentName =
    appointment.departmentName || getDoctorDepartment(doctor) || "Consultation"
  const doctorSpecialty = doctor?.specialty || departmentName

  return {
    id: appointment._id,
    appointmentCode: appointment.appointmentCode,
    doctorId: appointment.doctorId,
    doctorName:
      appointment.doctorName?.trim() || getDoctorDisplayName(doctor),
    doctorSpecialty,
    doctorRegistrationNo: doctor?.registrationNo ?? "",
    departmentName,
    clinicName,
    clinicAddress,
    date: appointment.date,
    startTime: appointment.startTime,
    endTime: appointment.endTime,
    time: formatTime(appointment.startTime),
    mode: online ? "Online" : "In-Person",
    location: online
      ? "HealLink secure video consultation"
      : [clinicName, clinicAddress].filter(Boolean).join(", ") ||
        "In-person consultation",
    status:
      APPOINTMENT_STATUS_MAP[appointment.status] ?? appointment.status,
    paymentStatus:
      PAYMENT_STATUS_MAP[appointment.paymentStatus] ?? appointment.paymentStatus,
    fee: appointment.consultationFee,
    platformFee: appointment.platformFee,
    totalPayable: appointment.totalPayable,
    reason: appointment.symptoms?.trim() || "General consultation",
    symptoms: appointment.symptoms?.trim() || "",
    notes: appointment.notes?.trim() || undefined,
    attended: Boolean(appointment.attended),
    prescription: mapBackendPrescription(appointment),
    review: appointment.review
      ? {
          rating: appointment.review.rating,
          comment: appointment.review.comment ?? "",
          createdAt: appointment.review.createdAt,
        }
      : appointment.rating
        ? {
            rating: appointment.rating,
            comment: appointment.comment ?? "",
          }
        : null,
    createdAt: appointment.createdAt,
  }
}

function mapBackendPayment(
  payment: BackendPayment,
  doctorById: Map<string, BackendDoctor>,
  appointmentById: Map<string, BackendAppointment>
): PatientPayment {
  const doctor = doctorById.get(payment.doctorId)
  const appointment = appointmentById.get(payment.appointmentId)
  const rawDate = payment.paidAt || payment.createdAt || ""
  const date = rawDate ? rawDate.slice(0, 10) : getLocalTodayIso()
  const statusMap: Record<BackendPayment["status"], PatientPayment["status"]> =
    {
      PAID: "Paid",
      UNPAID: "Unpaid",
      FAILED: "Failed",
      CANCELLED: "Unpaid",
    }

  let status: PatientPayment["status"] = statusMap[payment.status] ?? "Unpaid"
  if (
    appointment?.paymentStatus === "REFUNDED" &&
    payment.status === "PAID"
  ) {
    status = "Refunded"
  }

  const doctorName =
    appointment?.doctorName?.trim() || getDoctorDisplayName(doctor)
  const doctorSpecialty =
    appointment?.departmentName ||
    getDoctorDepartment(doctor) ||
    doctor?.specialty ||
    "Consultation"

  return {
    id: payment._id,
    txId: payment.transactionId,
    invoiceNo: `INV-${payment.transactionId.slice(-6).toUpperCase()}`,
    appointmentId: payment.appointmentId,
    appointmentCode: appointment?.appointmentCode ?? "",
    doctorId: payment.doctorId,
    doctorName,
    doctorSpecialty,
    doctorRegistrationNo: doctor?.registrationNo ?? "",
    doctorClinicName: doctor?.clinic?.name ?? "",
    date,
    paidAt: payment.paidAt ?? null,
    amount: payment.amount,
    platformFee: payment.platformFee,
    doctorEarning: payment.doctorEarning,
    method: payment.paymentMethod,
    gateway: payment.gateway === "STRIPE" ? "Stripe" : "SSLCommerz",
    status,
  }
}

function mapAppointmentToQueue(
  appointment: BackendAppointment,
  doctorById: Map<string, BackendDoctor>
): QueuePatient {
  const doctor = doctorById.get(appointment.doctorId)
  const status: QueueStatus =
    appointment.status === "PENDING"
      ? "Pending"
      : appointment.status === "CONFIRMED"
        ? "Confirmed"
        : appointment.status === "IN_PROGRESS"
          ? "In-Progress"
          : appointment.status === "COMPLETED"
            ? "Completed"
            : "Cancelled"

  const symptoms = appointment.symptoms?.trim() || ""
  const patientSnapshot = appointment.patient
  const patientName =
    patientSnapshot?.name?.trim() || "Patient"
  const history: string[] = []

  if (patientSnapshot?.age !== null && patientSnapshot?.age !== undefined) {
    history.push(`Age: ${patientSnapshot.age} years`)
  }
  if (patientSnapshot?.gender?.trim()) {
    history.push(`Gender: ${patientSnapshot.gender.trim()}`)
  }
  if (patientSnapshot?.address?.trim()) {
    history.push(`Address: ${patientSnapshot.address.trim()}`)
  }
  if (appointment.notes?.trim()) {
    history.push(`Booking note: ${appointment.notes.trim()}`)
  }
  history.push(
    `Booking ${appointment.appointmentCode} · ${
      appointment.paymentStatus === "PAID"
        ? "Payment received"
        : appointment.paymentStatus === "REFUNDED"
          ? "Payment refunded"
          : appointment.paymentStatus === "FAILED"
            ? "Payment failed"
            : "Payment pending"
    }`
  )
  history.push(appointment.attended ? "Attendance marked" : "Attendance not marked yet")

  const departmentName =
    appointment.departmentName || getDoctorDepartment(doctor) || "Consultation"

  return {
    id: appointment._id,
    appointmentCode: appointment.appointmentCode,
    name: patientName,
    age: patientSnapshot?.age ?? null,
    gender: patientSnapshot?.gender?.trim() || "Not specified",
    date: appointment.date,
    time: formatTime(appointment.startTime),
    startTime: appointment.startTime,
    endTime: appointment.endTime,
    mode: appointment.mode === "ONLINE" ? "Online" : "In-Person",
    status,
    backendStatus: appointment.status,
    paymentStatus:
      PAYMENT_STATUS_MAP[appointment.paymentStatus] ?? appointment.paymentStatus,
    attended: Boolean(appointment.attended),
    phone: patientSnapshot?.phone?.trim() || "—",
    email: patientSnapshot?.email?.trim() || "—",
    address: patientSnapshot?.address?.trim() || undefined,
    reason: symptoms || `${departmentName} consultation`,
    symptoms:
      symptoms ||
      appointment.notes?.trim() ||
      "No symptoms were submitted with this booking.",
    history,
    notes: appointment.notes?.trim() || undefined,
    prescription: mapQueuePrescription(appointment),
    consultationFee: appointment.consultationFee,
    platformFee: appointment.platformFee,
    totalPayable: appointment.totalPayable,
    review: appointment.review
      ? {
          rating: appointment.review.rating,
          comment: appointment.review.comment ?? "",
        }
      : null,
    createdAt: appointment.createdAt,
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

function getApiErrorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback
}

const DashboardContext = React.createContext<DashboardStoreValue | null>(null)

/** Local calendar date in YYYY-MM-DD for new slots and default form values. */
export function getTodayIso() {
  return getLocalTodayIso()
}

/**
 * Holds dashboard domain state for the current browser session so actions
 * taken on one dashboard page (cancelling a visit, starting a consultation,
 * approving a specialist, creating a slot) stay in sync across the app.
 */
export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const { user, isReady } = useAuth()
  const operatorUserId =
    isReady && user?.role === "Doctor" ? user.id ?? null : null
  const patientUserId =
    isReady && user?.role === "Patient" ? user.id ?? null : null
  const adminUserId =
    isReady && user?.role === "Admin" ? user.id ?? "admin" : null

  // Patient workspace
  const [appointments, setAppointments] = React.useState<PatientAppointment[]>(
    []
  )
  const [payments, setPayments] = React.useState<PatientPayment[]>([])
  const [patientError, setPatientError] = React.useState<string | null>(null)
  const [patientReloadNonce, setPatientReloadNonce] = React.useState(0)
  const [patientLoadedKey, setPatientLoadedKey] = React.useState<string | null>(
    null
  )
  const patientRequestKey = patientUserId
    ? `${patientUserId}:${patientReloadNonce}`
    : null
  const patientLoading = Boolean(
    patientRequestKey && patientLoadedKey !== patientRequestKey
  )
  const doctorByIdRef = React.useRef<Map<string, BackendDoctor>>(new Map())

  const [savedSlugs, setSavedSlugs] = React.useState<string[]>([])
  const [savedDoctors, setSavedDoctors] = React.useState<BackendDoctor[]>([])

  // Operator workspace
  const [queue, setQueue] = React.useState<QueuePatient[]>([])
  const [operatorPayments, setOperatorPayments] = React.useState<
    PatientPayment[]
  >([])
  const [operatorDoctor, setOperatorDoctor] =
    React.useState<BackendDoctor | null>(null)
  const [operatorError, setOperatorError] = React.useState<string | null>(null)
  const [operatorReloadNonce, setOperatorReloadNonce] = React.useState(0)
  const [operatorLoadedKey, setOperatorLoadedKey] = React.useState<
    string | null
  >(null)
  const operatorRequestKey = operatorUserId
    ? `${operatorUserId}:${operatorReloadNonce}`
    : null
  const operatorLoading = Boolean(
    operatorRequestKey && operatorLoadedKey !== operatorRequestKey
  )
  const queueRef = React.useRef<QueuePatient[]>([])
  const operatorDoctorRef = React.useRef<BackendDoctor | null>(null)

  // Operator schedule slots
  const [slots, setSlots] = React.useState<ScheduleSlot[]>([])
  const [loadedOperatorId, setLoadedOperatorId] = React.useState<string | null>(
    null
  )
  const [slotsError, setSlotsError] = React.useState<string | null>(null)

  // Admin sidebar counter
  const [pendingVerifications, setPendingVerifications] = React.useState(0)

  React.useEffect(() => {
    queueRef.current = queue
    operatorDoctorRef.current = operatorDoctor
  }, [queue, operatorDoctor])

  // -------------------------------------------------------------------------
  // Patient data: appointments, payment history, saved specialists
  // -------------------------------------------------------------------------
  React.useEffect(() => {
    if (!patientUserId) return

    const requestKey = `${patientUserId}:${patientReloadNonce}`
    let active = true

    Promise.all([
      userApi.getById(patientUserId).catch(() => null),
      appointmentApi.list({ limit: 100 }),
      paymentApi.list(),
      doctorApi
        .listPaginated({ limit: 100 })
        .then((res) => res.doctors)
        .catch(() => [] as BackendDoctor[]),
    ])
      .then(async ([backendUser, backendAppointments, allPayments, allDoctors]) => {
        if (!active) return

        const doctorById = new Map(allDoctors.map((doc) => [doc._id, doc]))
        const missingDoctorIds = new Set<string>()

        for (const appointment of backendAppointments) {
          if (!doctorById.has(appointment.doctorId)) {
            missingDoctorIds.add(appointment.doctorId)
          }
        }
        for (const payment of allPayments) {
          if (
            payment.patientId === patientUserId &&
            !doctorById.has(payment.doctorId)
          ) {
            missingDoctorIds.add(payment.doctorId)
          }
        }

        if (missingDoctorIds.size > 0) {
          const fetched = await Promise.all(
            [...missingDoctorIds].map((id) =>
              doctorApi.getById(id).catch(() => null)
            )
          )
          for (const doc of fetched) {
            if (doc) doctorById.set(doc._id, doc)
          }
        }

        if (!active) return

        doctorByIdRef.current = doctorById

        // Some doctors may not be in the first directory page (for example a
        // newly-created profile); appointments still carry their own snapshot.
        const backendAppointmentById = new Map(
          backendAppointments.map((item) => [item._id, item])
        )

        const savedIds = backendUser?.savedDoctors ?? []
        const matchedSaved = savedIds
          .map((id) => doctorById.get(id))
          .filter((doc): doc is BackendDoctor => Boolean(doc))

        setSavedDoctors(matchedSaved)
        setSavedSlugs(matchedSaved.map((doc) => doc._id))

        setAppointments(
          backendAppointments.map((appointment) =>
            mapBackendAppointment(appointment, doctorById)
          )
        )

        const myPayments = allPayments
          .filter((payment) => payment.patientId === patientUserId)
          .map((payment) =>
            mapBackendPayment(
              payment,
              doctorById,
              backendAppointmentById
            )
          )

        setPayments(myPayments)
        setPatientError(null)
      })
      .catch((error) => {
        if (!active) return
        setPatientError(
          getApiErrorMessage(
            error,
            "Unable to load your appointments and payments. Please try again."
          )
        )
      })
      .finally(() => {
        if (active) setPatientLoadedKey(requestKey)
      })

    return () => {
      active = false
    }
  }, [patientUserId, patientReloadNonce])

  const refreshPatientData = React.useCallback(() => {
    setPatientError(null)
    setPatientReloadNonce((nonce) => nonce + 1)
  }, [])

  const cancelAppointment = React.useCallback(
    async (id: string): Promise<StoreActionResult> => {
      if (!patientUserId) {
        return { ok: false, error: "Please sign in to manage appointments." }
      }

      try {
        const updated = await appointmentApi.cancel(id, "Cancelled by patient")
        const mapped = mapBackendAppointment(updated, doctorByIdRef.current)

        setAppointments((prev) =>
          prev.map((appointment) =>
            appointment.id === id ? mapped : appointment
          )
        )
        setPayments((prev) =>
          prev.map((payment) =>
            payment.appointmentId === id &&
            mapped.paymentStatus === "Refunded"
              ? { ...payment, status: "Refunded" }
              : payment
          )
        )
        return { ok: true }
      } catch (error) {
        return {
          ok: false,
          error: getApiErrorMessage(
            error,
            "Could not cancel this appointment. Please try again."
          ),
        }
      }
    },
    [patientUserId]
  )

  const reviewAppointment = React.useCallback(
    async (
      id: string,
      payload: { rating: number; comment?: string }
    ): Promise<StoreActionResult> => {
      if (!patientUserId) {
        return { ok: false, error: "Please sign in to rate consultations." }
      }

      try {
        const updated = await appointmentApi.submitReview(id, payload)
        const mapped = mapBackendAppointment(updated, doctorByIdRef.current)

        setAppointments((prev) =>
          prev.map((appointment) =>
            appointment.id === id ? mapped : appointment
          )
        )
        return { ok: true }
      } catch (error) {
        return {
          ok: false,
          error: getApiErrorMessage(
            error,
            "Could not submit your rating. Please try again."
          ),
        }
      }
    },
    [patientUserId]
  )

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

  // -------------------------------------------------------------------------
  // Operator data: real appointments queue, payments and doctor profile
  // -------------------------------------------------------------------------
  React.useEffect(() => {
    if (!operatorUserId) return

    const requestKey = `${operatorUserId}:${operatorReloadNonce}`
    let active = true

    Promise.all([
      doctorApi.me(operatorUserId).catch(() => null),
      appointmentApi.list({ limit: 100 }),
      paymentApi.list().catch(() => [] as BackendPayment[]),
    ])
      .then(([doctor, backendAppointments, allPayments]) => {
        if (!active) return

        const doctorById = new Map<string, BackendDoctor>()
        if (doctor) doctorById.set(doctor._id, doctor)

        const backendAppointmentById = new Map(
          backendAppointments.map((item) => [item._id, item])
        )

        setOperatorDoctor(doctor)
        setQueue(
          backendAppointments.map((appointment) =>
            mapAppointmentToQueue(appointment, doctorById)
          )
        )
        setOperatorPayments(
          (doctor
            ? allPayments.filter(
                (payment) => payment.doctorId === doctor._id
              )
            : []
          ).map((payment) =>
            mapBackendPayment(
              payment,
              doctorById,
              backendAppointmentById
            )
          )
        )
        setOperatorError(null)
      })
      .catch((error) => {
        if (!active) return
        setOperatorError(
          getApiErrorMessage(
            error,
            "Unable to load your patient queue and earnings. Please try again."
          )
        )
      })
      .finally(() => {
        if (active) setOperatorLoadedKey(requestKey)
      })

    return () => {
      active = false
    }
  }, [operatorUserId, operatorReloadNonce])

  const refreshOperatorData = React.useCallback(() => {
    setOperatorError(null)
    setOperatorReloadNonce((nonce) => nonce + 1)
  }, [])

  const applyOperatorAppointment = React.useCallback(
    (updated: BackendAppointment) => {
      const doctorById = new Map<string, BackendDoctor>()
      const doctor = operatorDoctorRef.current
      if (doctor) doctorById.set(doctor._id, doctor)
      const mapped = mapAppointmentToQueue(updated, doctorById)

      setQueue((prev) =>
        prev.some((patient) => patient.id === updated._id)
          ? prev.map((patient) =>
              patient.id === updated._id ? mapped : patient
            )
          : [mapped, ...prev]
      )
    },
    []
  )

  const startConsult = React.useCallback(
    async (id: string): Promise<StoreActionResult> => {
      const current = queueRef.current.find((patient) => patient.id === id)

      if (!current) {
        return { ok: false, error: "Appointment not found in your queue." }
      }

      if (current.backendStatus === "IN_PROGRESS") {
        return { ok: true }
      }

      if (current.backendStatus === "COMPLETED") {
        return { ok: false, error: "This consultation is already completed." }
      }

      if (current.backendStatus === "CANCELLED") {
        return { ok: false, error: "This appointment has been cancelled." }
      }

      if (current.paymentStatus !== "Paid") {
        return {
          ok: false,
          error:
            "This appointment is still awaiting payment confirmation. You can start the consultation once payment is marked Paid.",
        }
      }

      try {
        if (current.backendStatus === "PENDING") {
          await appointmentApi.updateStatus(id, { status: "CONFIRMED" })
        }

        const updated = await appointmentApi.updateStatus(id, {
          status: "IN_PROGRESS",
        })
        applyOperatorAppointment(updated)
        return { ok: true }
      } catch (error) {
        return {
          ok: false,
          error: getApiErrorMessage(
            error,
            "Could not start this consultation. Please try again."
          ),
        }
      }
    },
    [applyOperatorAppointment]
  )

  const completeConsult = React.useCallback(
    async (
      id: string,
      { notes, prescription }: CompleteConsultInput
    ): Promise<StoreActionResult> => {
      const current = queueRef.current.find((patient) => patient.id === id)

      if (!current) {
        return { ok: false, error: "Appointment not found in your queue." }
      }

      if (
        current.backendStatus === "PENDING" ||
        current.backendStatus === "CANCELLED"
      ) {
        return {
          ok: false,
          error:
            "Start the consultation before issuing a prescription or completing the visit.",
        }
      }

      const trimmedNotes = notes?.trim()
      const prescriptionNotes = [
        prescription.advice.trim() && `Advice: ${prescription.advice.trim()}`,
        prescription.followUp.trim() &&
          `Follow-up: ${prescription.followUp.trim()}`,
        trimmedNotes && `Consultation notes: ${trimmedNotes}`,
      ]
        .filter(Boolean)
        .join("\n")

      try {
        await appointmentApi.upsertPrescription(id, {
          diagnosis: prescription.diagnosis.trim(),
          medicines: prescription.medicines.map((medicine) => ({
            name: medicine.name.trim(),
            dosage: medicine.dose.trim(),
            duration: medicine.duration.trim() || "As advised",
            instructions: "",
          })),
          notes: prescriptionNotes,
        })

        let updated: BackendAppointment
        if (current.backendStatus !== "COMPLETED") {
          updated = await appointmentApi.updateStatus(id, {
            status: "COMPLETED",
          })
        } else {
          updated = await appointmentApi.getById(id)
        }
        applyOperatorAppointment(updated)

        // Prescription issuance frees the consultation slot on the backend;
        // reflect that immediately on the operator schedule.
        if (updated.slotId) {
          setSlots((prev) =>
            prev.map((slot) =>
              slot.id === updated.slotId ? { ...slot, status: "Open" } : slot
            )
          )
        }

        return { ok: true }
      } catch (error) {
        return {
          ok: false,
          error: getApiErrorMessage(
            error,
            "Could not save the prescription and complete the visit."
          ),
        }
      }
    },
    [applyOperatorAppointment]
  )

  const setAttended = React.useCallback(
    async (id: string, attended: boolean): Promise<StoreActionResult> => {
      try {
        const updated = await appointmentApi.update(id, { attended })
        applyOperatorAppointment(updated)
        return { ok: true }
      } catch (error) {
        return {
          ok: false,
          error: getApiErrorMessage(
            error,
            "Could not update the attendance status."
          ),
        }
      }
    },
    [applyOperatorAppointment]
  )

  // -------------------------------------------------------------------------
  // Operator schedule slots
  // -------------------------------------------------------------------------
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

  // -------------------------------------------------------------------------
  // Admin pending verification badge
  // -------------------------------------------------------------------------
  React.useEffect(() => {
    if (!adminUserId) return

    let active = true

    adminApi
      .doctors({ verificationStatus: "PENDING", limit: 1 })
      .then((res) => {
        if (!active) return
        setPendingVerifications(res.meta?.total ?? res.doctors.length)
      })
      .catch(() => {
        if (active) setPendingVerifications(0)
      })

    return () => {
      active = false
    }
  }, [adminUserId])

  const value = React.useMemo<DashboardStoreValue>(
    () => ({
      appointments: patientUserId ? appointments : [],
      payments: patientUserId ? payments : [],
      patientLoading: Boolean(patientUserId && patientLoading),
      patientError: patientUserId ? patientError : null,
      refreshPatientData,
      cancelAppointment,
      reviewAppointment,
      savedSlugs: patientUserId ? savedSlugs : [],
      savedDoctors: patientUserId ? savedDoctors : [],
      setDoctorSaved,
      toggleSavedDoctor,
      queue: operatorUserId ? queue : [],
      operatorPayments: operatorUserId ? operatorPayments : [],
      operatorDoctor: operatorUserId ? operatorDoctor : null,
      operatorLoading: Boolean(operatorUserId && operatorLoading),
      operatorError: operatorUserId ? operatorError : null,
      refreshOperatorData,
      startConsult,
      completeConsult,
      setAttended,
      slots: operatorUserId ? slots : [],
      slotsLoading,
      slotsError: operatorUserId ? slotsError : null,
      createSlot,
      updateSlot,
      removeSlot,
      refreshSlots,
      pendingVerifications: adminUserId ? pendingVerifications : 0,
    }),
    [
      patientUserId,
      appointments,
      payments,
      patientLoading,
      patientError,
      refreshPatientData,
      cancelAppointment,
      reviewAppointment,
      savedSlugs,
      savedDoctors,
      setDoctorSaved,
      toggleSavedDoctor,
      operatorUserId,
      queue,
      operatorPayments,
      operatorDoctor,
      operatorLoading,
      operatorError,
      refreshOperatorData,
      startConsult,
      completeConsult,
      setAttended,
      slots,
      slotsLoading,
      slotsError,
      createSlot,
      updateSlot,
      removeSlot,
      refreshSlots,
      adminUserId,
      pendingVerifications,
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
