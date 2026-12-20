import { betterAuth } from "better-auth"
import { mongodbAdapter } from "@better-auth/mongo-adapter"
import { MongoClient } from "mongodb"

export const BETTER_AUTH_CONFIG_HINT =
  "Google sign-in isn't configured yet. Add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, BETTER_AUTH_SECRET and MONGODB_URI to helthlinkFrontend/.env, then restart the dev server."

/**
 * Google OAuth + sessions are handled by Better Auth inside Next.js.
 * It connects to the same MongoDB database/`users` collection as the Express backend,
 * so accounts created with Google are regular HealLink users.
 *
 * Instantiated lazily so `next build` and password-only flows work even before
 * the Better Auth env keys are filled in.
 */
function createAuth() {
  const mongodbUri = process.env.MONGODB_URI?.trim()

  if (!mongodbUri) {
    throw new Error("MONGODB_URI is not configured")
  }

  const client = new MongoClient(mongodbUri)
  const db = client.db()
  const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim()
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim()

  return betterAuth({
    baseURL: process.env.BETTER_AUTH_URL?.trim() || undefined,
    secret: process.env.BETTER_AUTH_SECRET?.trim() || undefined,
    database: mongodbAdapter(db, {
      client,
      // Existing Mongoose collections are plural: users, sessions, accounts, verifications.
      usePlural: true,
    }),
    socialProviders:
      googleClientId && googleClientSecret
        ? {
            google: {
              clientId: googleClientId,
              clientSecret: googleClientSecret,
            },
          }
        : {},
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ["google"],
      },
    },
    user: {
      additionalFields: {
        // Keep Google-created users compatible with the backend users schema.
        role: {
          type: "string",
          required: false,
          defaultValue: "USER",
          input: false,
        },
        phone: {
          type: "string",
          required: false,
          defaultValue: "",
        },
        bio: {
          type: "string",
          required: false,
          defaultValue: "",
        },
        status: {
          type: "string",
          required: false,
          defaultValue: "ACTIVE",
          input: false,
        },
      },
    },
  })
}

export type BetterAuthInstance = ReturnType<typeof createAuth>

const globalForAuth = globalThis as unknown as {
  healLinkBetterAuth?: BetterAuthInstance
}

export function isBetterAuthConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI?.trim())
}

export function isGoogleProviderConfigured(): boolean {
  return Boolean(
    process.env.MONGODB_URI?.trim() &&
    process.env.GOOGLE_CLIENT_ID?.trim() &&
    process.env.GOOGLE_CLIENT_SECRET?.trim()
  )
}

export function getAuth(): BetterAuthInstance {
  if (!globalForAuth.healLinkBetterAuth) {
    globalForAuth.healLinkBetterAuth = createAuth()
  }

  return globalForAuth.healLinkBetterAuth
}
