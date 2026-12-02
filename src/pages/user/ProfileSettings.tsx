import { Camera, Loader2, UserRound } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  ErrorBanner,
  FieldError,
  SuccessBanner,
  inputClass,
  labelClass,
} from '../../components/auth/AuthCard'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import { useAuth } from '../../context/AuthContext'
import { getProfile, updateProfile, uploadAvatar } from '../../services/profileService'
import type { Profile } from '../../types/database'

const PHONE_RE = /^[+\d][\d\s()-]{6,19}$/

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || '?'
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
}

export function ProfileSettings() {
  const { user, profile: contextProfile, refreshProfile } = useAuth()
  const [profile, setProfile] = useState<Profile | null>(contextProfile)
  const [loadingProfile, setLoadingProfile] = useState(!contextProfile)

  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [nameError, setNameError] = useState<string | undefined>()
  const [phoneError, setPhoneError] = useState<string | undefined>()
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Load the freshest profile row on mount (context may still be loading).
  useEffect(() => {
    if (!user) return
    let active = true
    getProfile(user.id)
      .then((fresh) => {
        if (!active || !fresh) return
        setProfile(fresh)
        setFullName(fresh.full_name)
        setPhone(fresh.phone ?? '')
      })
      .catch(() => {
        if (active) setFormError('Could not load your profile. Please refresh the page.')
      })
      .finally(() => {
        if (active) setLoadingProfile(false)
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  // Keep the form in sync if the context profile arrives after first render.
  useEffect(() => {
    if (contextProfile && !profile) {
      setProfile(contextProfile)
      setFullName(contextProfile.full_name)
      setPhone(contextProfile.phone ?? '')
      setLoadingProfile(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contextProfile])

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    setFormError(null)
    setSuccess(null)

    let valid = true
    if (!fullName.trim()) {
      setNameError('Please enter your full name.')
      valid = false
    } else setNameError(undefined)
    if (phone.trim() && !PHONE_RE.test(phone.trim())) {
      setPhoneError('Please enter a valid phone number, or leave it empty.')
      valid = false
    } else setPhoneError(undefined)
    if (!valid) return

    setSaving(true)
    try {
      const updated = await updateProfile(user.id, {
        full_name: fullName,
        phone: phone.trim() ? phone : null,
      })
      setProfile(updated)
      await refreshProfile()
      setSuccess('Your profile has been saved.')
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save your profile.')
    } finally {
      setSaving(false)
    }
  }

  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // allow re-selecting the same file
    if (!file || !user) return
    setAvatarError(null)
    setSuccess(null)
    // Instant local preview while the upload runs.
    const previewUrl = URL.createObjectURL(file)
    setAvatarPreview(previewUrl)
    setUploadingAvatar(true)
    try {
      const publicUrl = await uploadAvatar(user.id, file)
      setProfile((prev) => (prev ? { ...prev, avatar_url: publicUrl } : prev))
      setAvatarPreview(null)
      await refreshProfile()
      setSuccess('Profile picture updated.')
    } catch (err) {
      setAvatarPreview(null)
      setAvatarError(err instanceof Error ? err.message : 'Avatar upload failed.')
    } finally {
      URL.revokeObjectURL(previewUrl)
      setUploadingAvatar(false)
    }
  }

  if (loadingProfile) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <Spinner label="Loading your profile…" />
      </div>
    )
  }

  const displayName = profile?.full_name ?? 'My Account'
  const avatarSrc = avatarPreview ?? profile?.avatar_url ?? null

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold sm:text-3xl">Profile Settings</h1>
      <p className="mt-1 text-sm text-slate-text/75">
        Your public reports only ever show your name. Your email and phone stay private.
      </p>

      <div className="mt-6 rounded-2xl border border-navy/10 dark:border-white/10 bg-white dark:bg-slate-900 p-6 shadow-sm sm:p-8">
        {/* Avatar */}
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <div className="relative">
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={`${displayName}'s profile picture`}
                className="h-20 w-20 rounded-full border border-navy/10 dark:border-white/10 object-cover"
              />
            ) : (
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-navy font-heading text-xl font-bold text-white">
                {initialsOf(displayName)}
              </span>
            )}
            {uploadingAvatar && (
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-navy/50">
                <Loader2 className="h-6 w-6 animate-spin text-white" />
              </span>
            )}
          </div>
          <div>
            <p className="font-heading text-lg font-semibold text-navy dark:text-slate-100">{displayName}</p>
            <p className="text-sm text-slate-text/70">{profile?.email ?? user?.email ?? ''}</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              aria-label="Upload a profile photo"
              onChange={handleAvatarChange}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingAvatar}
              className="mt-2.5 inline-flex items-center gap-2 rounded-xl border border-navy/25 dark:border-white/25 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-navy dark:text-slate-100 transition-colors hover:border-navy dark:hover:border-slate-100 hover:bg-navy/5 dark:hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Camera className="h-4 w-4" />
              {uploadingAvatar ? 'Uploading…' : 'Change profile picture'}
            </button>
            <p className="mt-1.5 text-xs text-slate-text/55">Image files only, up to 5 MB.</p>
            {avatarError && <p className="mt-1.5 text-xs font-medium text-red-600">{avatarError}</p>}
          </div>
        </div>

        <hr className="my-6 border-navy/10 dark:border-white/10" />

        <SuccessBanner message={success} />
        <ErrorBanner message={formError} />

        <form onSubmit={handleSave} noValidate className="space-y-4">
          <div>
            <label htmlFor="fullName" className={labelClass}>Full name</label>
            <input
              id="fullName"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClass(!!nameError)}
            />
            <FieldError message={nameError} />
          </div>
          <div>
            <label htmlFor="email" className={labelClass}>Email address</label>
            <input
              id="email"
              type="email"
              value={profile?.email ?? user?.email ?? ''}
              readOnly
              disabled
              className="w-full cursor-not-allowed rounded-xl border border-navy/15 dark:border-white/10 bg-offwhite px-3.5 py-2.5 text-sm text-slate-text/70"
            />
            <p className="mt-1.5 text-xs text-slate-text/55">
              Your email is your login and can't be changed here.
            </p>
          </div>
          <div>
            <label htmlFor="phone" className={labelClass}>
              Phone number <span className="font-normal text-slate-text/55">(optional)</span>
            </label>
            <input
              id="phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass(!!phoneError)}
              placeholder="e.g. 0300 1234567"
            />
            <FieldError message={phoneError} />
          </div>
          <div>
            <span className={labelClass}>Account created</span>
            <p className="flex items-center gap-2 text-sm text-slate-text/80">
              <UserRound className="h-4 w-4 text-teal" />
              {profile ? formatDate(profile.created_at) : '—'}
              {profile?.role === 'admin' && (
                <span className="rounded-full bg-amber/15 px-2.5 py-0.5 text-xs font-semibold text-amber-600">
                  Administrator
                </span>
              )}
            </p>
          </div>
          <div className="pt-2">
            <Button type="submit" variant="accent" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
