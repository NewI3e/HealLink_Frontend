/**
 * Base URL of the HealLink Express backend.
 * Set NEXT_PUBLIC_API_URL in .env (or your deployment env) to override.
 */
export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/+$/, "")

export type BackendUserRole = "USER" | "OPERATOR" | "ADMIN"
export type BackendUserStatus = "ACTIVE" | "SUSPENDED"

export type BackendUser = {
  _id: string
  name: string
  email: string
  role: BackendUserRole
  phone?: string
  image?: string
  bio?: string
  status: BackendUserStatus
  savedDoctors?: string[]
  createdAt?: string
  updatedAt?: string
}

export type UploadedImage = {
  url: string
  displayUrl?: string
  thumb?: string
}

export type UploadedDocument = {
  url: string
  name: string
  size: number
  provider: string
}

export type BackendDepartment = {
  _id: string
  departmentCode: string
  name: string
  slug: string
  description?: string
  icon?: string
  isActive?: boolean
  createdAt?: string
  updatedAt?: string
}

export type DoctorVerificationStatus = "PENDING" | "APPROVED" | "REJECTED"

export type DoctorClinicInfo = {
  name: string
  city: string
  address?: string
  phone?: string
}

export type BackendDoctor = {
  _id: string
  userId: string | BackendUser
  departmentId: string | BackendDepartment
  departmentName: string
  registrationNo: string
  specialty: string
  subSpecialties: string[]
  qualifications: string
  clinic: DoctorClinicInfo
  baseFee: number
  experienceYears: number
  about: string
  licenseDocUrl: string
  verificationStatus: DoctorVerificationStatus
  isVerified: boolean
  isSuspended: boolean
  ratingAvg: number
  ratingCount: number
  createdAt?: string
  updatedAt?: string
}

export type DoctorProfilePayload = {
  userId: string
  departmentId: string
  registrationNo?: string
  specialty?: string
  subSpecialties?: string[]
  qualifications?: string
  clinic?: Partial<DoctorClinicInfo>
  baseFee?: number
  experienceYears?: number
  about?: string
  licenseDocUrl?: string
}

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

type ApiEnvelope<T> = {
  success?: boolean
  message?: string
  token?: string
  meta?: DoctorListMeta
  data?: T
}

export const AUTH_TOKEN_STORAGE_KEY = "healLink:token"

export function readStoredAuthToken(): string | null {
  if (typeof window === "undefined") return null

  try {
    const token = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)
    return token && token.trim() ? token.trim() : null
  } catch {
    return null
  }
}

export function writeStoredAuthToken(token: string | null) {
  if (typeof window === "undefined") return

  try {
    if (token && token.trim()) {
      window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token.trim())
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY)
    }
  } catch {
    // Storage can be unavailable (private mode / blocked cookies).
  }
}

export type DoctorListMeta = {
  page: number
  limit: number
  total: number
  totalPages: number
}

export type DoctorListResponse = {
  doctors: BackendDoctor[]
  meta: DoctorListMeta
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
  body?: unknown
  timeoutMs?: number
}

const DEFAULT_TIMEOUT_MS = 15000
const UPLOAD_TIMEOUT_MS = 60000

async function apiRequestEnvelope<T>(
  path: string,
  { method = "GET", body, timeoutMs = DEFAULT_TIMEOUT_MS }: RequestOptions = {}
): Promise<ApiEnvelope<T>> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData

  const token = readStoredAuthToken()

  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body !== undefined && !isFormData
          ? { "Content-Type": "application/json" }
          : {}),
      },
      body:
        body === undefined
          ? undefined
          : isFormData
            ? (body as FormData)
            : JSON.stringify(body),
      signal: controller.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError(
        timeoutMs !== DEFAULT_TIMEOUT_MS
          ? "The upload timed out. Please check your connection and try again."
          : "The request timed out. Please check your connection and try again.",
        0
      )
    }

    throw new ApiError(
      "Unable to reach the HealLink server. Please make sure the backend is running and try again.",
      0
    )
  } finally {
    clearTimeout(timeoutId)
  }

  let payload: ApiEnvelope<T> | null = null

  try {
    payload = (await response.json()) as ApiEnvelope<T>
  } catch {
    payload = null
  }

  if (!response.ok) {
    const message =
      typeof payload?.message === "string" && payload.message.trim()
        ? payload.message
        : `Request failed with status ${response.status}`

    throw new ApiError(message, response.status)
  }

  if (!payload || payload.data === undefined) {
    throw new ApiError("The server returned an unexpected response.", 500)
  }

  return payload
}

async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const payload = await apiRequestEnvelope<T>(path, options)
  return payload.data as T
}

export type RegisterPayload = {
  name: string
  email: string
  password: string
  role: "USER" | "OPERATOR"
  phone?: string
  image?: string
}

export type LoginPayload = {
  email: string
  password: string
}

export const authApi = {
  register: async (payload: RegisterPayload) => {
    const envelope = await apiRequestEnvelope<BackendUser>(
      "/api/v1/auth/register",
      {
        method: "POST",
        body: payload,
      }
    )
    if (envelope.token) {
      writeStoredAuthToken(envelope.token)
    }
    return envelope.data as BackendUser
  },
  login: async (payload: LoginPayload) => {
    const envelope = await apiRequestEnvelope<BackendUser>(
      "/api/v1/auth/login",
      {
        method: "POST",
        body: payload,
      }
    )
    if (envelope.token) {
      writeStoredAuthToken(envelope.token)
    }
    return envelope.data as BackendUser
  },
  exchangeSession: async (
    sessionToken: string,
    role?: "USER" | "OPERATOR"
  ) => {
    const envelope = await apiRequestEnvelope<BackendUser>(
      "/api/v1/auth/session-exchange",
      {
        method: "POST",
        body: role ? { sessionToken, role } : { sessionToken },
      }
    )
    if (envelope.token) {
      writeStoredAuthToken(envelope.token)
    }
    return envelope.data as BackendUser
  },
}

export type UpdateUserPayload = {
  name?: string
  email?: string
  phone?: string
  bio?: string
  image?: string
  role?: BackendUserRole
  status?: BackendUserStatus
}

export const userApi = {
  /** Lists every account (newest first) — used by the Admin users console. */
  list: () => apiRequest<BackendUser[]>("/api/v1/users"),
  /** Fetches one account by id (used to hydrate saved doctors). */
  getById: (id: string) =>
    apiRequest<BackendUser>(`/api/v1/users/${encodeURIComponent(id)}`),
  /** Updates a profile or admin-managed field and returns the saved account. */
  update: (id: string, payload: UpdateUserPayload) =>
    apiRequest<BackendUser>(`/api/v1/users/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: payload,
    }),
  /** Permanently deletes an account. */
  remove: (id: string) =>
    apiRequest<BackendUser>(`/api/v1/users/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  /** Bookmarks a specialist on the user's backend savedDoctors list. */
  addSavedDoctor: (userId: string, doctorId: string) =>
    apiRequest<BackendUser>(
      `/api/v1/users/${encodeURIComponent(userId)}/saved-doctors`,
      {
        method: "POST",
        body: { doctorId },
      }
    ),
  /** Removes a specialist from the user's backend savedDoctors list. */
  removeSavedDoctor: (userId: string, doctorId: string) =>
    apiRequest<BackendUser>(
      `/api/v1/users/${encodeURIComponent(userId)}/saved-doctors/${encodeURIComponent(doctorId)}`,
      {
        method: "DELETE",
      }
    ),
}

export const departmentApi = {
  /** Lists every medical department / specialty (used by the clinic profile). */
  list: () => apiRequest<BackendDepartment[]>("/api/v1/departments"),
}

export type DoctorListParams = {
  search?: string
  departmentId?: string
  city?: string
  minFee?: number
  maxFee?: number
  verificationStatus?: DoctorVerificationStatus
  isVerified?: boolean
  isSuspended?: boolean
  sort?: "fee_asc" | "fee_desc" | "rating" | "experience" | "newest"
  page?: number
  limit?: number
}

export type DoctorVerificationPayload = {
  verificationStatus?: DoctorVerificationStatus
  isVerified?: boolean
  isSuspended?: boolean
}

function buildDoctorQuery(params?: DoctorListParams): string {
  if (!params) return ""
  const searchParams = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      searchParams.set(key, String(value))
    }
  }

  const query = searchParams.toString()
  return query ? `?${query}` : ""
}

export const doctorApi = {
  /** Returns the signed-in specialist's own clinic profile, or null on first use. */
  me: (userId: string) =>
    apiRequest<BackendDoctor | null>(
      `/api/v1/doctors/me?userId=${encodeURIComponent(userId)}`
    ),
  /** Creates or updates the specialist's clinic & specialty profile. */
  save: (payload: DoctorProfilePayload) =>
    apiRequest<BackendDoctor>("/api/v1/doctors/me", {
      method: "PUT",
      body: payload,
    }),
  /** Public directory of specialist profiles with optional filters. */
  list: (params?: DoctorListParams) =>
    apiRequest<BackendDoctor[]>(`/api/v1/doctors${buildDoctorQuery(params)}`),
  /** Public directory returning both specialist rows and server pagination meta. */
  listPaginated: async (
    params?: DoctorListParams
  ): Promise<DoctorListResponse> => {
    const payload = await apiRequestEnvelope<BackendDoctor[]>(
      `/api/v1/doctors${buildDoctorQuery(params)}`
    )
    const doctors = payload.data ?? []
    const fallbackLimit = params?.limit ?? 12

    return {
      doctors,
      meta: payload.meta ?? {
        page: params?.page ?? 1,
        limit: fallbackLimit,
        total: doctors.length,
        totalPages: Math.max(1, Math.ceil(doctors.length / fallbackLimit)),
      },
    }
  },
  /** Single doctor profile by document id. */
  getById: (id: string) =>
    apiRequest<BackendDoctor>(`/api/v1/doctors/${encodeURIComponent(id)}`),
  /** Updates a doctor profile by document id. */
  update: (id: string, payload: Partial<DoctorProfilePayload>) =>
    apiRequest<BackendDoctor>(`/api/v1/doctors/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: payload,
    }),
  /** Admin verification / suspension toggle. */
  updateVerification: (id: string, payload: DoctorVerificationPayload) =>
    apiRequest<BackendDoctor>(
      `/api/v1/doctors/${encodeURIComponent(id)}/verification`,
      {
        method: "PATCH",
        body: payload,
      }
    ),
  /** Deletes a doctor profile by document id. */
  remove: (id: string) =>
    apiRequest<BackendDoctor>(`/api/v1/doctors/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
}

export type BackendSlotMode = "IN_PERSON" | "ONLINE"

export type BackendSlot = {
  _id: string
  doctorId: string
  doctorName: string
  clinicName?: string
  date: string
  startTime: string
  endTime: string
  fee: number
  mode: BackendSlotMode
  isBooked: boolean
  createdAt?: string
}

export type SlotMutationPayload = {
  date: string
  startTime: string
  endTime: string
  fee: number
  mode: BackendSlotMode
}

export type SlotListParams = {
  doctorId?: string
  date?: string
  fromDate?: string
  toDate?: string
  mode?: BackendSlotMode
  isBooked?: boolean
  page?: number
  limit?: number
}

function buildQueryString(params?: Record<string, unknown>): string {
  if (!params) return ""
  const searchParams = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      searchParams.set(key, String(value))
    }
  }

  const query = searchParams.toString()
  return query ? `?${query}` : ""
}

export const slotApi = {
  /** Lists public slots with optional filters. */
  list: (params?: SlotListParams) =>
    apiRequest<BackendSlot[]>(`/api/v1/slots${buildQueryString(params)}`),
  /** Lists the signed-in operator's own consultation slots from the database. */
  mySlots: (params?: Omit<SlotListParams, "doctorId">) =>
    apiRequest<BackendSlot[]>(
      `/api/v1/slots/me${buildQueryString({ limit: 200, ...params })}`
    ),
  /** Creates a new consultation slot in the database for the signed-in operator. */
  create: (payload: SlotMutationPayload) =>
    apiRequest<BackendSlot>("/api/v1/slots", {
      method: "POST",
      body: payload,
    }),
  /** Updates an unbooked consultation slot in the database. */
  update: (id: string, payload: Partial<SlotMutationPayload>) =>
    apiRequest<BackendSlot>(`/api/v1/slots/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: payload,
    }),
  /** Deletes an unbooked consultation slot from the database. */
  remove: (id: string) =>
    apiRequest<BackendSlot>(`/api/v1/slots/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
}

export type BackendPaymentGateway = "SSLCOMMERZ"
export type BackendPaymentStatus = "UNPAID" | "PAID" | "FAILED" | "CANCELLED"
export type BackendPaymentMethod = "bKash" | "Card" | "Nagad"

export type BackendPayment = {
  _id: string
  appointmentId: string
  patientId: string
  doctorId: string
  transactionId: string
  amount: number
  platformFee: number
  doctorEarning: number
  currency?: string
  paymentMethod: BackendPaymentMethod
  gateway: BackendPaymentGateway
  status: BackendPaymentStatus
  paidAt?: string | null
  createdAt?: string
  updatedAt?: string
}

export const paymentApi = {
  /** Lists payment records, optionally filtered by status or gateway. */
  list: (params?: { status?: BackendPaymentStatus; gateway?: BackendPaymentGateway }) =>
    apiRequest<BackendPayment[]>(`/api/v1/payments${buildQueryString(params)}`),
  /** Starts a gateway payment session for the signed-in patient's appointment. */
  initiate: (payload: {
    appointmentId: string
    gateway?: BackendPaymentGateway
    paymentMethod?: BackendPaymentMethod
    currency?: string
  }) =>
    apiRequest<{ payment: BackendPayment; gatewayPageURL: string }>(
      "/api/v1/payments/initiate",
      {
        method: "POST",
        body: payload,
      }
    ),
  /** Looks up a payment by its transaction id (used by payment result pages). */
  getByTransactionId: (transactionId: string) =>
    apiRequest<BackendPayment>(
      `/api/v1/payments/${encodeURIComponent(transactionId)}`
    ),
}

export type AppointmentMode = "IN_PERSON" | "ONLINE"
export type AppointmentStatus =
  | "PENDING"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
export type AppointmentPaymentStatus =
  | "UNPAID"
  | "PAID"
  | "FAILED"
  | "REFUNDED"
export type AppointmentChangedByRole = "USER" | "OPERATOR" | "ADMIN" | "SYSTEM"

export type BackendAppointmentPatient = {
  name: string
  email: string
  phone: string
  age?: number | null
  gender?: string
  address?: string
}

export type BackendAppointmentMedicine = {
  name: string
  dosage: string
  duration: string
  instructions: string
}

export type BackendAppointmentPrescription = {
  diagnosis: string
  medicines: BackendAppointmentMedicine[]
  notes: string
  fileUrl: string
  issuedAt: string | null
}

export type BackendAppointmentReview = {
  rating: number
  comment: string
  createdAt?: string
}

export type BackendAppointment = {
  _id: string
  appointmentCode: string
  patientId: string
  doctorId: string
  departmentId: string
  slotId: string
  patient: BackendAppointmentPatient
  doctorName: string
  departmentName: string
  date: string
  startTime: string
  endTime: string
  mode: AppointmentMode
  symptoms: string
  notes: string
  status: AppointmentStatus
  consultationFee: number
  platformFee: number
  totalPayable: number
  paymentStatus: AppointmentPaymentStatus
  attended: boolean
  expiresAt: string | null
  prescription: BackendAppointmentPrescription | null
  diagnosis: string
  medicines: BackendAppointmentMedicine[]
  fileUrl: string
  issuedAt: string | null
  review: BackendAppointmentReview | null
  rating: number | null
  comment: string
  createdAt?: string
  updatedAt?: string
}

export type BackendAppointmentHistory = {
  _id: string
  appointmentId: string
  status: AppointmentStatus
  note: string
  changedBy: string | null
  changedByRole: AppointmentChangedByRole
  createdAt: string
}

export type AppointmentListParams = {
  status?: AppointmentStatus
  paymentStatus?: AppointmentPaymentStatus
  mode?: AppointmentMode
  date?: string
  fromDate?: string
  toDate?: string
  attended?: boolean
  search?: string
  page?: number
  limit?: number
}

export type CreateAppointmentPayload = {
  slotId: string
  mode?: AppointmentMode
  symptoms?: string
  notes?: string
  patient?: {
    name?: string
    email?: string
    phone?: string
    age?: number | null
    gender?: string
    address?: string
  }
}

export type UpdateAppointmentPayload = {
  mode?: AppointmentMode
  symptoms?: string
  notes?: string
  attended?: boolean
  status?: AppointmentStatus
  paymentStatus?: AppointmentPaymentStatus
  note?: string
  patient?: CreateAppointmentPayload["patient"]
}

export type AppointmentPrescriptionPayload = {
  diagnosis: string
  medicines: Array<{
    name: string
    dosage: string
    duration?: string
    instructions?: string
  }>
  notes?: string
  fileUrl?: string
  issuedAt?: string
}

export type SubmitAppointmentReviewPayload = {
  rating: number
  comment?: string
}

export const appointmentApi = {
  /** Books a consultation slot for the signed-in patient. */
  create: (payload: CreateAppointmentPayload) =>
    apiRequest<BackendAppointment>("/api/v1/appointments", {
      method: "POST",
      body: payload,
    }),
  /** Lists appointments scoped to the signed-in user's role. */
  list: (params?: AppointmentListParams) =>
    apiRequest<BackendAppointment[]>(
      `/api/v1/appointments${buildQueryString(params)}`
    ),
  /** Fetches one appointment by id. */
  getById: (id: string) =>
    apiRequest<BackendAppointment>(
      `/api/v1/appointments/${encodeURIComponent(id)}`
    ),
  /** Fetches one appointment by its public `APT-XXXXXX` tracking code. */
  getByCode: (code: string) =>
    apiRequest<BackendAppointment>(
      `/api/v1/appointments/code/${encodeURIComponent(code)}`
    ),
  /** Chronological status timeline for an appointment. */
  history: (id: string) =>
    apiRequest<BackendAppointmentHistory[]>(
      `/api/v1/appointments/${encodeURIComponent(id)}/history`
    ),
  /** Updates an appointment (field permissions depend on role/status). */
  update: (id: string, payload: UpdateAppointmentPayload) =>
    apiRequest<BackendAppointment>(
      `/api/v1/appointments/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: payload,
      }
    ),
  /** Changes appointment status (cancel, confirm, start, complete). */
  updateStatus: (id: string, payload: { status: AppointmentStatus; note?: string }) =>
    apiRequest<BackendAppointment>(
      `/api/v1/appointments/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        body: payload,
      }
    ),
  /** Cancels a pending/confirmed appointment and releases its slot. */
  cancel: (id: string, note?: string) =>
    apiRequest<BackendAppointment>(
      `/api/v1/appointments/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        body: { status: "CANCELLED" as AppointmentStatus, ...(note ? { note } : {}) },
      }
    ),
  /** Issues or updates the specialist's prescription for an appointment. */
  upsertPrescription: (id: string, payload: AppointmentPrescriptionPayload) =>
    apiRequest<BackendAppointment>(
      `/api/v1/appointments/${encodeURIComponent(id)}/prescription`,
      {
        method: "POST",
        body: payload,
      }
    ),
  /** Submits the patient's rating & optional review after a completed visit. */
  submitReview: (id: string, payload: SubmitAppointmentReviewPayload) =>
    apiRequest<BackendAppointment>(
      `/api/v1/appointments/${encodeURIComponent(id)}/review`,
      {
        method: "POST",
        body: payload,
      }
    ),
}

export type AdminOverviewData = {
  revenue: {
    totalRevenue: number
    totalPlatformFee: number
    totalDoctorEarning: number
    paidCount: number
    byGateway: Array<{
      gateway: string
      totalAmount: number
      count: number
    }>
  }
  users: {
    totalUsers: number
    activeUsers: number
    suspendedUsers: number
    byRole: Record<BackendUserRole, number>
  }
  doctors: {
    totalDoctors: number
    pendingVerifications: number
    approvedDoctors: number
    rejectedDoctors: number
    verifiedDoctors: number
    suspendedDoctors: number
  }
  appointments: {
    activeAppointments: number
    bookedSlots: number
    openSlots: number
    totalSlots: number
  }
  topSpecialties: Array<{
    name: string
    doctorCount: number
    verifiedCount: number
    avgFee: number
  }>
}

export type AdminTransactionRecord = BackendPayment & {
  patient: { _id: string; name: string; email: string } | null
  doctor: {
    _id: string
    name: string | null
    specialty: string
    registrationNo?: string
    clinicName: string
  } | null
}

export type AdminTransactionsSummary = {
  totalAmount: number
  totalPlatformFee: number
  totalDoctorEarning: number
}

export type AdminDoctorListParams = {
  verificationStatus?: DoctorVerificationStatus
  isVerified?: boolean
  isSuspended?: boolean
  search?: string
  page?: number
  limit?: number
}

export type AdminTransactionListParams = {
  status?: BackendPaymentStatus
  gateway?: BackendPaymentGateway
  search?: string
  fromDate?: string
  toDate?: string
  page?: number
  limit?: number
}

export const adminApi = {
  /** Global overview analytics for the Admin dashboard. */
  overview: () => apiRequest<AdminOverviewData>("/api/v1/admin/overview"),
  /** Lists doctor profiles for verification & management. */
  doctors: async (params?: AdminDoctorListParams) => {
    const payload = await apiRequestEnvelope<BackendDoctor[]>(
      `/api/v1/admin/doctors${buildQueryString({ limit: 100, ...params })}`
    )
    return {
      doctors: payload.data ?? [],
      meta: payload.meta,
    }
  },
  /** Approves, rejects, toggles verified badge, or suspends/reactivates a doctor. */
  updateDoctorVerification: (
    id: string,
    payload: DoctorVerificationPayload
  ) =>
    apiRequest<BackendDoctor>(
      `/api/v1/admin/doctors/${encodeURIComponent(id)}/verification`,
      {
        method: "PATCH",
        body: payload,
      }
    ),
  /** Lists users with optional role/status/search filters. */
  users: (params?: {
    role?: BackendUserRole
    status?: BackendUserStatus
    search?: string
    page?: number
    limit?: number
  }) =>
    apiRequest<BackendUser[]>(
      `/api/v1/admin/users${buildQueryString({ limit: 100, ...params })}`
    ),
  /** Updates a user's role or status. */
  updateUserRoleOrStatus: (
    id: string,
    payload: { role?: BackendUserRole; status?: BackendUserStatus }
  ) =>
    apiRequest<BackendUser>(
      `/api/v1/admin/users/${encodeURIComponent(id)}/role`,
      {
        method: "PATCH",
        body: payload,
      }
    ),
  /** Lists enriched payment transactions for audit. */
  transactions: async (params?: AdminTransactionListParams) => {
    const payload = (await apiRequestEnvelope<AdminTransactionRecord[]>(
      `/api/v1/admin/transactions${buildQueryString({ limit: 100, ...params })}`
    )) as ApiEnvelope<AdminTransactionRecord[]> & {
      summary?: AdminTransactionsSummary
    }

    return {
      transactions: payload.data ?? [],
      summary: payload.summary ?? {
        totalAmount: 0,
        totalPlatformFee: 0,
        totalDoctorEarning: 0,
      },
      meta: payload.meta,
    }
  },
}

export const uploadApi = {
  /** Uploads an image file to ImgBB through the backend and returns its public URL. */
  image: (file: File) => {
    const form = new FormData()
    form.append("image", file)

    return apiRequest<UploadedImage>("/api/v1/uploads/image", {
      method: "POST",
      body: form,
      timeoutMs: UPLOAD_TIMEOUT_MS,
    })
  },
  /** Uploads a PDF license certificate through the backend and returns its URL. */
  document: (file: File) => {
    const form = new FormData()
    form.append("document", file)

    return apiRequest<UploadedDocument>("/api/v1/uploads/document", {
      method: "POST",
      body: form,
      timeoutMs: UPLOAD_TIMEOUT_MS,
    })
  },
}

/* -------------------------------------------------------------------------- */
/*  AI Health Assistant                                                       */
/* -------------------------------------------------------------------------- */

export type AiUrgency = "ROUTINE" | "SOON" | "URGENT" | "EMERGENCY"

export type AiChatHistoryMessage = {
  role: "user" | "assistant"
  content: string
}

export type AiRecommendedDepartment = {
  _id: string
  name: string
  slug: string
  departmentCode?: string
  description?: string
  icon?: string
  reason: string
}

export type AiMatchedSpecialist = {
  doctor: BackendDoctor
  reason: string
}

export type AiChatResponse = {
  reply: string
  triage: {
    summary: string
    urgency: AiUrgency
    urgencyLabel: string
    redFlags: string[]
    selfCare: string[]
  }
  recommendedDepartments: AiRecommendedDepartment[]
  matchedSpecialists: AiMatchedSpecialist[]
  followUpQuestions: string[]
  disclaimer: string
  source: "gemini" | "rule-based"
  model: string
  generatedAt: string
}

export type AiChatPayload = {
  message: string
  history?: AiChatHistoryMessage[]
}

const AI_TIMEOUT_MS = 45000

export const aiApi = {
  /** Sends a symptom message to the backend triage service. */
  chat: (payload: AiChatPayload) =>
    apiRequest<AiChatResponse>("/api/v1/ai/chat", {
      method: "POST",
      body: payload,
      timeoutMs: AI_TIMEOUT_MS,
    }),
}
