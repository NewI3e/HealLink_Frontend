"use client"

import * as React from "react"

import { authApi, readStoredAuthToken, writeStoredAuthToken } from "@/lib/api"
import { PENDING_OAUTH_ROLE_KEY } from "@/components/auth/google-button"
import { authClient } from "@/lib/auth-client"

export type UserRole = "Patient" | "Doctor" | "Admin"

export type AuthUser = {
  id?: string
  name: string
  role: UserRole
  email?: string
  image?: string | null
  phone?: string
  bio?: string
}

/**
 * Session key shared with the login / register pages.
 * Store `{ name, role, email, image }` as JSON under this key.
 * Example: localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user))
 */
export const AUTH_STORAGE_KEY = "healLink:user"

const AUTH_CHANGE_EVENT = "healLink:auth-change"

function parseRole(value: unknown): UserRole {
  const role = String(value ?? "").toLowerCase()

  if (role.includes("admin")) return "Admin"
  if (
    role.includes("doctor") ||
    role.includes("operator") ||
    role.includes("specialist")
  ) {
    return "Doctor"
  }

  return "Patient"
}

/**
 * Accepts a few common user shapes returned by auth APIs
 * (name/fullName, role/userType, image/avatar/profileImage).
 */
export function normalizeAuthUser(raw: unknown): AuthUser | null {
  if (!raw || typeof raw !== "object") return null

  const data = raw as Record<string, unknown>
  const email = typeof data.email === "string" ? data.email : undefined

  const name =
    (typeof data.name === "string" && data.name.trim()) ||
    (typeof data.fullName === "string" && data.fullName.trim()) ||
    email?.split("@")[0]

  if (!name) return null

  const image = [
    data.image,
    data.avatar,
    data.profileImage,
    data.imageUrl,
  ].find(
    (value): value is string => typeof value === "string" && !!value.trim()
  )

  const id =
    (typeof data._id === "string" && data._id) ||
    (typeof data.id === "string" && data.id) ||
    undefined

  return {
    id,
    name,
    role: parseRole(data.role),
    email,
    image: image ?? null,
    phone: typeof data.phone === "string" ? data.phone : undefined,
    bio: typeof data.bio === "string" ? data.bio : undefined,
  }
}

let cachedRaw: string | null | undefined
let cachedUser: AuthUser | null = null

export function readStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null

  let raw: string | null = null

  try {
    raw = window.localStorage.getItem(AUTH_STORAGE_KEY)
  } catch {
    raw = null
  }

  if (raw !== cachedRaw) {
    cachedRaw = raw

    try {
      cachedUser = raw ? normalizeAuthUser(JSON.parse(raw)) : null
    } catch {
      cachedUser = null
    }
  }

  return cachedUser
}

export function writeStoredUser(user: AuthUser | null) {
  if (typeof window === "undefined") return

  try {
    if (user) {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user))
    } else {
      window.localStorage.removeItem(AUTH_STORAGE_KEY)
    }
  } catch {
    // Storage can be unavailable (private mode / blocked cookies).
  }

  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
}

export function getDashboardPath(role: UserRole) {
  switch (role) {
    case "Admin":
      return "/dashboard/admin"
    case "Doctor":
      return "/dashboard/operator"
    default:
      return "/dashboard/patient"
  }
}

function subscribeToAuth(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {}

  window.addEventListener(AUTH_CHANGE_EVENT, onStoreChange)
  window.addEventListener("storage", onStoreChange)

  return () => {
    window.removeEventListener(AUTH_CHANGE_EVENT, onStoreChange)
    window.removeEventListener("storage", onStoreChange)
  }
}

function subscribeToNothing() {
  return () => {}
}

const getServerUser = () => null
const getServerReady = () => false
const getClientReady = () => true

type AuthContextValue = {
  user: AuthUser | null
  isReady: boolean
  setUser: (user: AuthUser | null) => void
  logout: () => void
}

const AuthContext = React.createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // useSyncExternalStore keeps the session in sync across tabs and avoids
  // hydration mismatches (server renders the logged-out state).
  const user = React.useSyncExternalStore(
    subscribeToAuth,
    readStoredUser,
    getServerUser
  )
  const isReady = React.useSyncExternalStore(
    subscribeToNothing,
    getClientReady,
    getServerReady
  )

  // Better Auth (Google sign-in) sessions live in an httpOnly cookie.
  // Mirror the signed-in Better Auth user into the shared local session store
  // so the header/hero react exactly like they do for email+password logins.
  const { data: betterAuthSession } = authClient.useSession()
  const betterAuthUser = React.useMemo(
    () => normalizeAuthUser(betterAuthSession?.user),
    [betterAuthSession]
  )

  React.useEffect(() => {
    if (!betterAuthUser) return

    const currentUser = readStoredUser()

    if (JSON.stringify(currentUser) !== JSON.stringify(betterAuthUser)) {
      writeStoredUser(betterAuthUser)
    }

    const pendingRoleRaw =
      typeof window !== "undefined"
        ? window.sessionStorage.getItem(PENDING_OAUTH_ROLE_KEY)
        : null
    const pendingRole =
      pendingRoleRaw === "OPERATOR" || pendingRoleRaw === "USER"
        ? pendingRoleRaw
        : undefined

    const sessionToken = betterAuthSession?.session?.token
    if (sessionToken && (!readStoredAuthToken() || pendingRole)) {
      void authApi
        .exchangeSession(sessionToken, pendingRole)
        .then((backendUser) => {
          const normalized = normalizeAuthUser(backendUser)
          if (normalized) writeStoredUser(normalized)
        })
        .catch(() => {
          // Backend might be offline; local mirror remains usable for UI.
        })
        .finally(() => {
          if (typeof window !== "undefined") {
            window.sessionStorage.removeItem(PENDING_OAUTH_ROLE_KEY)
          }
        })
    }
  }, [betterAuthUser, betterAuthSession])

  const setUser = React.useCallback((nextUser: AuthUser | null) => {
    writeStoredUser(nextUser)
  }, [])

  const logout = React.useCallback(() => {
    writeStoredUser(null)
    writeStoredAuthToken(null)
    // Also clear any Better Auth (Google) session cookie; ignore when none exists.
    void Promise.resolve(authClient.signOut()).catch(() => {})
  }, [])

  const value = React.useMemo(
    () => ({ user, isReady, setUser, logout }),
    [user, isReady, setUser, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = React.useContext(AuthContext)

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }

  return context
}
