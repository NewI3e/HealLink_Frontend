export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const PHONE_REGEX = /^\+?[0-9()\-\s]{7,20}$/

/** Profile images are uploaded to ImgBB through the backend; keep limits in sync with it. */
export const MAX_PROFILE_IMAGE_BYTES = 5 * 1024 * 1024
export const ACCEPTED_PROFILE_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const
export const PROFILE_IMAGE_ACCEPT =
  "image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif"

export function getPasswordChecks(password: string) {
  return {
    length: password.length >= 6,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
  }
}

export function getPasswordError(password: string): string | undefined {
  if (!password) return "Password is required"
  if (password.length < 6) return "Password must be at least 6 characters long"

  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
    return "Include at least one uppercase and one lowercase letter"
  }

  return undefined
}

export function getProfileImageError(file: File): string | undefined {
  if (
    !ACCEPTED_PROFILE_IMAGE_TYPES.includes(
      file.type as (typeof ACCEPTED_PROFILE_IMAGE_TYPES)[number]
    )
  ) {
    return "Choose a JPG, PNG, WebP or GIF image"
  }

  if (file.size === 0) {
    return "That image file looks empty. Choose another one"
  }

  if (file.size > MAX_PROFILE_IMAGE_BYTES) {
    return "Image is too large. Maximum size is 5MB"
  }

  return undefined
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
