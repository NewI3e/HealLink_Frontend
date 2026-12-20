"use client"

import * as React from "react"
import {
  AlertCircle,
  ImagePlus,
  LoaderCircle,
  RefreshCw,
  Trash2,
  UserRound,
} from "lucide-react"

import {
  MAX_PROFILE_IMAGE_BYTES,
  PROFILE_IMAGE_ACCEPT,
  formatFileSize,
  getProfileImageError,
} from "@/lib/auth-validation"
import { cn } from "@/lib/utils"

type ImageUploadFieldProps = {
  id: string
  file: File | null
  onChange: (file: File | null) => void
  error?: string
  disabled?: boolean
  uploading?: boolean
  hint?: React.ReactNode
}

export function ImageUploadField({
  id,
  file,
  onChange,
  error,
  disabled = false,
  uploading = false,
  hint,
}: ImageUploadFieldProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [localError, setLocalError] = React.useState<string | undefined>(
    undefined
  )
  const previewUrl = React.useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file]
  )

  React.useEffect(() => {
    if (!previewUrl) return

    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  const message = error ?? localError
  const busy = disabled || uploading

  function handleFileSelection(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0]
    // Reset so picking the same file again still fires `change`.
    event.target.value = ""

    if (!selected) return

    const validationError = getProfileImageError(selected)

    if (validationError) {
      setLocalError(validationError)
      return
    }

    setLocalError(undefined)
    onChange(selected)
  }

  function handleRemove() {
    setLocalError(undefined)
    onChange(null)
    inputRef.current?.focus()
  }

  function openFilePicker() {
    if (busy) return
    inputRef.current?.click()
  }

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-[13px] leading-4 font-semibold tracking-[0.1px] text-ink">
        Profile photo (optional)
      </span>

      <input
        ref={inputRef}
        id={id}
        name="image"
        type="file"
        accept={PROFILE_IMAGE_ACCEPT}
        onChange={handleFileSelection}
        disabled={busy}
        className="sr-only"
        aria-invalid={message ? true : undefined}
        aria-describedby={
          [message ? `${id}-error` : null, hint ? `${id}-hint` : null]
            .filter(Boolean)
            .join(" ") || undefined
        }
      />

      {file && previewUrl ? (
        <div
          className={cn(
            "flex items-center gap-3 rounded-xl border bg-white p-3 transition-colors",
            message ? "border-red-500" : "border-line hover:border-ink-muted/40"
          )}
        >
          <div className="relative size-14 shrink-0 overflow-hidden rounded-full border border-line bg-surface">
            {/* Blob URL preview of the locally selected file */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Selected profile photo preview"
              className="size-full object-cover"
            />
            {uploading ? (
              <span className="absolute inset-0 flex items-center justify-center bg-ink/45 text-white">
                <LoaderCircle
                  className="size-5 animate-spin"
                  aria-hidden="true"
                />
              </span>
            ) : null}
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="truncate text-sm leading-5 font-semibold text-ink">
              {file.name}
            </p>
            <p className="text-xs leading-4 text-ink-muted">
              {uploading ? "Uploading photo..." : formatFileSize(file.size)}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={openFilePicker}
              disabled={busy}
              aria-label="Choose a different photo"
              title="Change photo"
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface hover:text-ink focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleRemove}
              disabled={busy}
              aria-label="Remove selected photo"
              title="Remove photo"
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={openFilePicker}
          disabled={busy}
          className={cn(
            "group flex w-full cursor-pointer items-center gap-3 rounded-xl border border-dashed bg-surface/50 p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-70",
            message
              ? "border-red-400 bg-red-50/40"
              : "border-line hover:border-brand/50 hover:bg-brand-soft/30"
          )}
        >
          <span className="relative flex size-14 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink-muted transition-colors group-hover:border-brand/40 group-hover:text-brand">
            <UserRound className="size-6" aria-hidden="true" />
            <span className="absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full bg-brand text-white">
              <ImagePlus className="size-3" aria-hidden="true" />
            </span>
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-sm leading-5 font-semibold text-ink">
              Upload a photo from your computer
            </span>
            <span className="text-xs leading-4 text-ink-muted">
              JPG, PNG, WebP or GIF · up to{" "}
              {Math.round(MAX_PROFILE_IMAGE_BYTES / (1024 * 1024))}MB
            </span>
          </span>
          <span className="hidden shrink-0 rounded-lg border border-line bg-white px-3 py-1.5 text-xs leading-4 font-semibold text-ink transition-colors group-hover:border-brand/40 group-hover:text-brand sm:inline-flex">
            Choose file
          </span>
        </button>
      )}

      {message ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="flex items-start gap-1.5 text-xs leading-4 text-red-600"
        >
          <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          <span>{message}</span>
        </p>
      ) : null}

      {hint ? (
        <div id={`${id}-hint`} className="text-xs leading-4 text-ink-muted">
          {hint}
        </div>
      ) : null}
    </div>
  )
}
