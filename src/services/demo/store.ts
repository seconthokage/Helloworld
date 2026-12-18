import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SEED, type DemoDb } from './seed'

interface DemoState {
  db: DemoDb
  setDb: (fn: (db: DemoDb) => DemoDb) => void
  reset: () => void
}

const fresh = (): DemoDb => structuredClone(SEED)

export const useDemoStore = create<DemoState>()(
  persist(
    (set) => ({
      db: fresh(),
      setDb: (fn) => set((s) => ({ db: fn(s.db) })),
      reset: () => set({ db: fresh() }),
    }),
    { name: 'nexora-demo-db', version: 4, partialize: (s) => ({ db: s.db }), migrate: () => ({ db: fresh() }) },
  ),
)
