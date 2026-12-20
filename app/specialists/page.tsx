import * as React from "react"
import type { Metadata } from "next"

import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { SpecialistsDirectory } from "@/components/specialists/specialists-directory"

export const metadata: Metadata = {
  title: "Find Specialists — HealLink",
  description:
    "Browse medical specialists with compound department, fee, condition, and location filtering.",
}

function DirectoryFallback() {
  return (
    <main className="min-h-[calc(100svh-64px)] bg-page py-8 sm:py-10">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="h-9 w-80 animate-pulse rounded-md bg-surface" />
        <div className="mt-2 h-4 w-96 max-w-full animate-pulse rounded-md bg-surface" />
        <div className="mt-7 grid gap-6 lg:grid-cols-[276px_minmax(0,1fr)]">
          <div className="h-[460px] animate-pulse rounded-xl border border-line bg-card" />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-[180px] animate-pulse rounded-xl border border-line bg-card" />
            <div className="h-[180px] animate-pulse rounded-xl border border-line bg-card" />
          </div>
        </div>
      </div>
    </main>
  )
}

export default function SpecialistsPage() {
  return (
    <>
      <SiteHeader />
      <React.Suspense fallback={<DirectoryFallback />}>
        <SpecialistsDirectory />
      </React.Suspense>
      <SiteFooter />
    </>
  )
}
