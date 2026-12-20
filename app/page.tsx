import { HomeHero } from "@/components/home/home-hero"
import { SiteHeader } from "@/components/site-header"

export default function Page() {
  return (
    <div className="min-h-svh bg-page text-ink">
      <SiteHeader />
      <main>
        <HomeHero />
      </main>
    </div>
  )
}
