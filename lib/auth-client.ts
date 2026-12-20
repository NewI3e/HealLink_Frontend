import { createAuthClient } from "better-auth/react"

/**
 * Client for the Better Auth routes mounted at `/api/auth/*` in this Next.js app.
 * `baseURL` is omitted on purpose: it resolves relative to the current origin.
 */
export const authClient = createAuthClient()
