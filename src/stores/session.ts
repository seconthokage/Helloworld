import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEMO } from '@/services/demo/seed'
import type { Profile, RestaurantRole } from '@/types/db'

// DEMO SESSION ONLY: stored in localStorage and trivially forgeable.
// Phase 6 replaces this with Supabase Auth + server-side checks (RLS); never trust client guards for security.
export type DemoKind = 'super_admin' | 'platform_admin_limited' | 'restaurant_owner' | 'waiter' | 'kitchen_staff'

interface SessionState {
  user: Profile | null
  restaurantRole?: RestaurantRole
  restaurantId?: string
  signInAsDemo: (kind: DemoKind) => void
  signOut: () => void
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      user: null,
      signInAsDemo: (kind) => {
        if (kind === 'super_admin') set({ user: DEMO.superAdmin, restaurantRole: undefined, restaurantId: undefined })
        else if (kind === 'platform_admin_limited') set({ user: DEMO.limitedAdmin, restaurantRole: undefined, restaurantId: undefined })
        else if (kind === 'restaurant_owner') set({ user: DEMO.bellaOwner, restaurantRole: 'restaurant_owner', restaurantId: DEMO.bellaRestaurantId })
        else if (kind === 'waiter') set({ user: DEMO.bellaWaiter, restaurantRole: 'waiter', restaurantId: DEMO.bellaRestaurantId })
        else set({ user: DEMO.bellaKitchen, restaurantRole: 'kitchen_staff', restaurantId: DEMO.bellaRestaurantId })
      },
      signOut: () => set({ user: null, restaurantRole: undefined, restaurantId: undefined }),
    }),
    { name: 'nexora-session' },
  ),
)
