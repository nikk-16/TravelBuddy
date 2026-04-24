import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { UserProfile } from '@/lib/types'

interface AuthState {
  token: string | null
  userId: string | null
  email: string | null
  profile: UserProfile | null
  setAuth: (token: string, userId: string, email: string) => void
  setProfile: (profile: UserProfile) => void
  clearAuth: () => void
  isPaid: () => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      userId: null,
      email: null,
      profile: null,
      setAuth: (token, userId, email) => {
        if (typeof window !== 'undefined') localStorage.setItem('tb_token', token)
        set({ token, userId, email })
      },
      setProfile: (profile) => set({ profile }),
      clearAuth: () => {
        if (typeof window !== 'undefined') localStorage.removeItem('tb_token')
        set({ token: null, userId: null, email: null, profile: null })
      },
      isPaid: () => {
        const profile = get().profile
        return profile?.subscriptionTier === 'PAID' && profile?.subscriptionStatus === 'ACTIVE'
      },
    }),
    { name: 'tb-auth' }
  )
)
