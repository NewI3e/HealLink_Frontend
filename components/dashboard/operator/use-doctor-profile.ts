"use client"

import * as React from "react"

import { useAuth } from "@/components/auth-provider"
import { doctorApi, type BackendDoctor } from "@/lib/api"

const DOCTOR_PROFILE_CHANGE_EVENT = "healLink:doctor-profile-change"

export function emitDoctorProfileChange(doctor: BackendDoctor) {
  if (typeof window === "undefined") return

  window.dispatchEvent(
    new CustomEvent<BackendDoctor>(DOCTOR_PROFILE_CHANGE_EVENT, {
      detail: doctor,
    })
  )
}

/**
 * Fetches and keeps the signed-in specialist's Doctor profile in sync across
 * the operator header and the Clinic & Specialty Profile page.
 */
export function useOperatorDoctorProfile(enabled = true) {
  const { user } = useAuth()
  const userId = enabled && user?.role === "Doctor" ? user.id : undefined

  const [doctor, setDoctor] = React.useState<BackendDoctor | null>(null)
  const [loadedUserId, setLoadedUserId] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!userId) return

    let active = true

    doctorApi
      .me(userId)
      .then((data) => {
        if (!active) return
        setDoctor(data)
        setLoadedUserId(userId)
      })
      .catch(() => {
        if (!active) return
        setLoadedUserId(userId)
      })

    return () => {
      active = false
    }
  }, [userId])

  React.useEffect(() => {
    if (typeof window === "undefined") return

    function handleChange(event: Event) {
      const detail = (event as CustomEvent<BackendDoctor>).detail
      if (!detail) return
      setDoctor(detail)
      if (userId) setLoadedUserId(userId)
    }

    window.addEventListener(DOCTOR_PROFILE_CHANGE_EVENT, handleChange)
    return () => {
      window.removeEventListener(DOCTOR_PROFILE_CHANGE_EVENT, handleChange)
    }
  }, [userId])

  return {
    doctor: userId ? doctor : null,
    loading: Boolean(userId && loadedUserId !== userId),
  }
}
