"use client"

import * as React from "react"
import { animate, motion, useInView, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

export const HERO_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

/** Soft animated backdrop: drifting brand glows + faint clinical grid. */
export function HeroBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <motion.span
        className="absolute -top-24 -left-20 size-[280px] rounded-full bg-brand-soft/80 blur-3xl sm:-left-24 sm:size-[420px]"
        animate={{ x: [0, 36, 0], y: [0, 20, 0], scale: [1, 1.08, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.span
        className="absolute -right-24 -bottom-28 size-[260px] rounded-full bg-[#f4dfd2]/60 blur-3xl sm:size-[380px]"
        animate={{ x: [0, -30, 0], y: [0, -18, 0], scale: [1, 1.1, 1] }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 1.2,
        }}
      />
      <div
        className="absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(0,89,92,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,89,92,0.05) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage:
            "radial-gradient(ellipse 65% 65% at 50% 38%, #000 15%, transparent 78%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 65% 65% at 50% 38%, #000 15%, transparent 78%)",
        }}
      />
    </div>
  )
}

/** One-time light sweep used on the verification badges. */
export function BadgeShine() {
  const reduceMotion = useReducedMotion()

  if (reduceMotion) return null

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
    >
      <motion.span
        className="absolute top-0 left-0 h-full w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/60 to-transparent"
        initial={{ x: "-150%" }}
        animate={{ x: "420%" }}
        transition={{
          duration: 1.3,
          delay: 1.1,
          repeat: Infinity,
          repeatDelay: 6,
          ease: "easeInOut",
        }}
      />
    </span>
  )
}

/**
 * Word-by-word headline reveal. Keeps an accessible label on the heading and
 * lets words wrap naturally on small screens.
 */
export function SplitWords({
  lines,
  id,
  label,
  className,
}: {
  lines: readonly string[]
  id?: string
  label: string
  className?: string
}) {
  return (
    <motion.h1
      id={id}
      aria-label={label}
      className={className}
      initial="hidden"
      animate="show"
      variants={{
        hidden: {},
        show: {
          transition: { staggerChildren: 0.055, delayChildren: 0.1 },
        },
      }}
    >
      {lines.map((line, lineIndex) => (
        <span key={line} aria-hidden="true" className="block">
          {line.split(" ").map((word, wordIndex, words) => (
            <React.Fragment key={`${lineIndex}-${word}`}>
              <motion.span
                className="inline-block"
                variants={{
                  hidden: { opacity: 0, y: 22 },
                  show: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.6, ease: HERO_EASE },
                  },
                }}
              >
                {word}
              </motion.span>
              {wordIndex < words.length - 1 ? " " : null}
            </React.Fragment>
          ))}
        </span>
      ))}
    </motion.h1>
  )
}

function formatNumber(value: number, decimals: number) {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

/** Counts up once when scrolled into view; screen readers get the final value. */
export function CountUp({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 1.6,
  className,
}: {
  value: number
  decimals?: number
  prefix?: string
  suffix?: string
  duration?: number
  className?: string
}) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.6 })
  const reduceMotion = useReducedMotion()
  const [display, setDisplay] = React.useState(() => formatNumber(0, decimals))

  React.useEffect(() => {
    if (!inView || reduceMotion) return

    const controls = animate(0, value, {
      duration,
      ease: HERO_EASE,
      onUpdate: (latest) => setDisplay(formatNumber(latest, decimals)),
      onComplete: () => setDisplay(formatNumber(value, decimals)),
    })

    return () => controls.stop()
  }, [inView, reduceMotion, value, decimals, duration])

  const finalText = `${prefix}${formatNumber(value, decimals)}${suffix}`
  const visibleText = reduceMotion ? finalText : `${prefix}${display}${suffix}`

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{finalText}</span>
      <span aria-hidden="true">{visibleText}</span>
    </span>
  )
}

/** Pulsing dot used for the "live" status label. */
export function LiveDot({ className }: { className?: string }) {
  const reduceMotion = useReducedMotion()

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative flex size-2 shrink-0 items-center justify-center",
        className
      )}
    >
      {!reduceMotion ? (
        <motion.span
          className="absolute size-2 rounded-full bg-brand/50"
          animate={{ scale: [1, 2.4, 1], opacity: [0.6, 0, 0.6] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
        />
      ) : null}
      <span className="relative size-1.5 rounded-full bg-brand" />
    </span>
  )
}
