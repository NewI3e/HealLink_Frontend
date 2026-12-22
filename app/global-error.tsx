"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowLeft, RefreshCw, ServerCrash } from "lucide-react"

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  React.useEffect(() => {
    console.error("Unhandled global error:", error)
  }, [error])

  return (
    <html lang="en">
      <body className="flex min-h-svh flex-col items-center justify-center bg-[#f8fafc] px-4 py-12 font-sans text-[#0f172a] antialiased dark:bg-[#090d11] dark:text-[#f1f5f9]">
        <div className="w-full max-w-[480px] rounded-2xl border border-[#e2e8f0] bg-white p-8 text-center shadow-sm dark:border-[#1e293b] dark:bg-[#11171d]">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#fee2e2] text-[#991b1b] dark:bg-red-950/60 dark:text-red-300">
            <ServerCrash className="size-7" aria-hidden="true" />
          </div>

          <p className="mt-5 font-mono text-xs font-semibold tracking-widest text-[#dc2626] uppercase dark:text-red-400">
            Error 500
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            Internal Server Error
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#64748b] dark:text-[#94a3b8]">
            Something went wrong at the application root. Try reloading the
            page or return to the homepage.
          </p>

          {error?.digest ? (
            <p className="mt-3 font-mono text-[11px] text-[#64748b] dark:text-[#94a3b8]">
              Reference: {error.digest}
            </p>
          ) : null}

          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0d9488] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#0f766e]"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Reload Page
            </button>
            <Link
              href="/"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-5 text-xs font-semibold transition-colors hover:border-[#0d9488] dark:border-[#1e293b] dark:bg-[#090d11]"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to Home
            </Link>
          </div>
        </div>
      </body>
    </html>
  )
}
