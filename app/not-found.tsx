import Link from "next/link"
import { ArrowLeft, Compass, HeartPulse, Search } from "lucide-react"

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-page px-4 py-12 text-ink">
      <div className="w-full max-w-[480px] rounded-2xl border border-line bg-card p-8 text-center shadow-sm">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Compass className="size-7" aria-hidden="true" />
        </div>

        <p className="mt-5 font-mono text-xs font-semibold tracking-widest text-brand uppercase">
          Error 404
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Page not found
        </h1>
        <p className="mt-3 text-sm leading-6 text-ink-muted">
          The page you&apos;re looking for doesn&apos;t exist, was moved, or the
          link may be incorrect.
        </p>

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-brand px-5 text-xs font-semibold text-white transition-colors hover:bg-brand-strong dark:text-[#04201f]"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Home
          </Link>
          <Link
            href="/specialists"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line bg-page px-5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
          >
            <Search className="size-4" aria-hidden="true" />
            Find Specialists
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
