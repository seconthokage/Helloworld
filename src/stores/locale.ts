import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Locale } from '@/lib/i18n'

interface LocaleState {
  locale: Locale
  setLocale: (l: Locale) => void
}

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      locale: 'uz',
      setLocale: (locale) => {
        document.documentElement.lang = locale
        set({ locale })
      },
    }),
    {
      name: 'nexora-locale',
      onRehydrateStorage: () => (state) => {
        if (state) document.documentElement.lang = state.locale
      },
    },
  ),
)
