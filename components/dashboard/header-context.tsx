"use client"

import * as React from "react"

/**
 * Lets a page (e.g. the operator queue) describe the page title and the
 * header's right-hand meta to the shared dashboard header without the shell
 * needing to know about page-level state.
 */
export type DashboardHeaderOverride = {
  title: string
  meta?: string
}

let currentOverride: DashboardHeaderOverride | null = null
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot() {
  return currentOverride
}

function getServerSnapshot(): DashboardHeaderOverride | null {
  return null
}

export function useDashboardHeaderState() {
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

export function useDashboardHeaderOverride(
  override: DashboardHeaderOverride | null
) {
  const title = override?.title ?? ""
  const meta = override?.meta ?? ""

  React.useEffect(() => {
    if (!title) return
    currentOverride = { title, meta: meta || undefined }
    emit()
    return () => {
      currentOverride = null
      emit()
    }
  }, [title, meta])
}
