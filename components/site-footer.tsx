import Link from "next/link"
import { HeartPulse } from "lucide-react"

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-card py-10">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-8 px-4 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-md">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-display text-base font-bold text-ink"
          >
            <span className="flex size-7 items-center justify-center rounded-md bg-brand text-white dark:text-[#04201f]">
              <HeartPulse className="size-4" aria-hidden="true" />
            </span>
            HealthLink
          </Link>
          <p className="mt-2.5 text-xs leading-[18px] text-ink-muted">
            Medical Disclaimer: HealLink connects patients with licensed
            specialists. AI triage guidance is informational only and does not
            substitute for emergency or in-person clinical care.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-10 gap-y-2 text-xs">
          <p className="col-span-2 mb-1 font-semibold text-ink">Platform</p>
          <Link
            href="/specialists"
            className="text-ink-muted transition-colors hover:text-brand"
          >
            Find Specialists
          </Link>
          <Link
            href="/clinics"
            className="text-ink-muted transition-colors hover:text-brand"
          >
            Departments
          </Link>
          <Link
            href="/how-it-works"
            className="text-ink-muted transition-colors hover:text-brand"
          >
            How It Works
          </Link>
          <Link
            href="/ai-assistant"
            className="text-ink-muted transition-colors hover:text-brand"
          >
            AI Health Assistant
          </Link>
        </div>

        <div className="flex flex-col items-start gap-2 md:items-end">
          <span className="inline-flex items-center rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink">
            @HealthLinkCare
          </span>
          <p className="text-[11px] text-ink-muted">
            © 2026 HealLink Health Systems.
          </p>
        </div>
      </div>
    </footer>
  )
}
