import type { Metadata } from "next"
import {
  Fragment_Mono,
  Instrument_Sans,
  Manrope,
} from "next/font/google"
import { Toaster } from "sonner"

import "./globals.css"
import { AuthProvider } from "@/components/auth-provider"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils"

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument-sans",
  display: "swap",
})

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
})

const fragmentMono = Fragment_Mono({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-fragment-mono",
  display: "swap",
})

export const metadata: Metadata = {
  title: "HealLink — Verified Specialist Care, Booked in Seconds",
  description:
    "Explore transparent consultation fees, real-time clinic and video slots, and AI-guided symptom triage across 14 medical specialties.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "font-sans antialiased",
        instrumentSans.variable,
        manrope.variable,
        fragmentMono.variable
      )}
    >
      <body>
        <ThemeProvider>
          <AuthProvider>
            {children}
            <Toaster position="top-center" richColors closeButton />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
