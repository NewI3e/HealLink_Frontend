import { toNextJsHandler } from "better-auth/next-js"

import {
  BETTER_AUTH_CONFIG_HINT,
  getAuth,
  isBetterAuthConfigured,
  isGoogleProviderConfigured,
} from "@/lib/auth"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

async function handleRequest(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url)
  const isSessionProbe =
    pathname.endsWith("/get-session") || pathname.endsWith("/ok")

  // Better Auth isn't wired up yet (env keys missing): keep the session probe
  // quiet so the password-only forms and header still work normally.
  if (!isBetterAuthConfigured()) {
    if (isSessionProbe) {
      return Response.json(null)
    }

    return Response.json({ message: BETTER_AUTH_CONFIG_HINT }, { status: 503 })
  }

  const needsGoogle =
    pathname.endsWith("/sign-in/social") || pathname.includes("/callback/")

  if (needsGoogle && !isGoogleProviderConfigured()) {
    return Response.json({ message: BETTER_AUTH_CONFIG_HINT }, { status: 503 })
  }

  const { GET, POST } = toNextJsHandler(getAuth())

  if (request.method === "POST") {
    return POST(request)
  }

  return GET(request)
}

export const GET = handleRequest
export const POST = handleRequest
