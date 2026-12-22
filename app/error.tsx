"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowLeft, HeartPulse, RefreshCw, ServerCrash } from "lucide-react"

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  React.useEffect(() => {
    console.error("Unhandled route error:", error)
  }, [error])

  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-page px-4 py-12 text-ink">
      <div className="w-full max-w-[480px] rounded-2xl border border-line bg-card p-8 text-center shadow-sm">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#fee2e2] text-[#991b1b] dark:bg-red-950/60 dark:text-red-300">
          <ServerCrash className="size-7" aria-hidden="true" />
        </div>

        <p className="mt-5 font-mono text-xs font-semibold tracking-widest text-[#dc2626] uppercase dark:text-red-400">
          Error 500
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Something went wrong
        </h1>
        <p className="mt-3 text-sm leading-6 text-ink-muted">
          An unexpected server or application error occurred while loading this
          page. Please try again or return to the homepage.
        </p>

        {error?.digest ? (
          <p className="mt-3 font-mono text-[11px] text-ink-muted">
            Reference: {error.digest}
          </p>
        ) : null}

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand px-5 text-xs font-semibold text-white transition-colors hover:bg-brand-strong dark:text-[#04201f]"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Try Again
          </button>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line bg-page px-5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Home
          </Link>
        </div>

        <div className="mt-7 flex items-center justify-center gap-1.5 border-t border-line pt-5 text-xs text-ink-muted">
          <HeartPulse className="size-3.5 text-brand" aria-hidden="true" />
          <span>HealLink Telehealth Platform</span>
        </div>
      </div>
    </main>
  )
}
