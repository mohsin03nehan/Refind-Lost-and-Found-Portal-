import { supabase } from '../lib/supabaseClient'
import type { Profile } from '../types/database'

/**
 * Profile service — reads/writes on the `profiles` table and avatar
 * uploads to Supabase Storage. RLS (migration 003) allows a user to
 * update only their own profile row; the database trigger in migration
 * 002 additionally blocks changing `role` / `is_suspended` from here.
 */

const PROFILE_COLUMNS =
  'id, full_name, email, phone, avatar_url, role, is_suspended, created_at, updated_at'

/** Load one user's own profile row. Returns null if it does not exist yet. */
export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', userId)
    .maybeSingle()
  if (error) throw new Error('Could not load your profile. Please try again.')
  return (data as Profile | null) ?? null
}

export interface ProfileUpdates {
  full_name: string
  phone: string | null
}

/** Update the editable profile fields (full name + optional phone). */
export async function updateProfile(
  userId: string,
  updates: ProfileUpdates,
): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: updates.full_name.trim(),
      phone: updates.phone?.trim() ? updates.phone.trim() : null,
    })
    .eq('id', userId)
    .select(PROFILE_COLUMNS)
    .single()
  if (error) throw new Error('Could not save your profile. Please try again.')
  return data as Profile
}

const MAX_AVATAR_BYTES = 5 * 1024 * 1024 // 5 MB — matches decision D9

/**
 * Upload a profile picture to the `avatars` bucket inside the user's own
 * folder (`<userId>/avatar-<timestamp>.<ext>` — required by the storage
 * policies in migration 004), then store its public URL on the profile.
 * Returns the public URL.
 */
export async function uploadAvatar(userId: string, file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (PNG, JPG, or similar).')
  }
  if (file.size > MAX_AVATAR_BYTES) {
    throw new Error('That image is too large. Please choose one under 5 MB.')
  }

  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
  const path = `${userId}/avatar-${Date.now()}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(path, file, { cacheControl: '3600', upsert: false })
  if (uploadError) {
    throw new Error('Avatar upload failed. Please try again.')
  }

  const { data } = supabase.storage.from('avatars').getPublicUrl(path)
  const publicUrl = data.publicUrl

  const { error: updateError } = await supabase
    .from('profiles')
    .update({ avatar_url: publicUrl })
    .eq('id', userId)
  if (updateError) {
    throw new Error('Avatar uploaded, but saving it to your profile failed. Please try again.')
  }
  return publicUrl
}
