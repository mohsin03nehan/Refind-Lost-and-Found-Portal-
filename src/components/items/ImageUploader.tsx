import { ImagePlus, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { FieldError } from '../auth/AuthCard'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024 // 5 MB — matches the services layer

interface ImageUploaderProps {
  file: File | null
  onChange: (file: File | null) => void
  /** External error (e.g. from a failed submit) to show under the picker. */
  error?: string
}

/**
 * Single-image picker with preview, used by the report form. Validates
 * type and size client-side; the actual upload happens in itemService
 * at submit time.
 */
export function ImageUploader({ file, onChange, error }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [localError, setLocalError] = useState<string | undefined>()

  const previewUrl = useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file],
  )
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const handlePick = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] ?? null
    e.target.value = '' // allow re-picking the same file later
    if (!picked) return
    if (!picked.type.startsWith('image/')) {
      setLocalError('Please choose an image file (PNG, JPG, or similar).')
      return
    }
    if (picked.size > MAX_IMAGE_BYTES) {
      setLocalError('That image is too large. Please choose one under 5 MB.')
      return
    }
    setLocalError(undefined)
    onChange(picked)
  }

  const handleRemove = () => {
    setLocalError(undefined)
    onChange(null)
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="Upload an item photo"
        onChange={handlePick}
      />
      {file && previewUrl ? (
        <div className="relative overflow-hidden rounded-xl border border-navy/15 dark:border-white/10">
          <img
            src={previewUrl}
            alt="Selected item"
            className="h-48 w-full object-cover"
          />
          <button
            type="button"
            onClick={handleRemove}
            className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-navy/85 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-navy"
          >
            <X className="h-3.5 w-3.5" />
            Remove photo
          </button>
          <p className="bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-text/70">
            {file.name}
          </p>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-navy/25 dark:border-white/25 bg-offwhite px-4 py-8 text-center transition-colors hover:border-teal hover:bg-teal/5"
        >
          <ImagePlus className="h-7 w-7 text-teal" />
          <span className="text-sm font-medium text-navy dark:text-slate-100">
            Add a photo of the item (optional)
          </span>
          <span className="text-xs text-slate-text/60">
            PNG or JPG, up to 5 MB. A photo helps the owner recognise it.
          </span>
        </button>
      )}
      <FieldError message={localError ?? error} />
    </div>
  )
}
