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
  data?: T
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
  body?: unknown
  timeoutMs?: number
}

const DEFAULT_TIMEOUT_MS = 15000
const UPLOAD_TIMEOUT_MS = 60000

async function apiRequest<T>(
  path: string,
  { method = "GET", body, timeoutMs = DEFAULT_TIMEOUT_MS }: RequestOptions = {}
): Promise<T> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData

  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        Accept: "application/json",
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

  return payload.data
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
  register: (payload: RegisterPayload) =>
    apiRequest<BackendUser>("/api/v1/auth/register", {
      method: "POST",
      body: payload,
    }),
  login: (payload: LoginPayload) =>
    apiRequest<BackendUser>("/api/v1/auth/login", {
      method: "POST",
      body: payload,
    }),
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
