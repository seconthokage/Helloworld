import { useCallback, useMemo } from 'react'
import { intlLocale, translate, type TKey } from '@/lib/i18n'
import { useLocaleStore } from '@/stores/locale'

export function useT() {
  const locale = useLocaleStore((s) => s.locale)
  const setLocale = useLocaleStore((s) => s.setLocale)
  const t = useCallback(
    (key: TKey, vars?: Record<string, string | number>) => translate(locale, key, vars),
    [locale],
  )
  const fmt = useMemo(() => {
    const loc = intlLocale[locale]
    const num = new Intl.NumberFormat(loc, { maximumFractionDigits: 0 })
    const suffix = locale === 'uz' ? 'soʻm' : 'сум'
    return {
      formatMoney: (n: number) => `${num.format(n)} ${suffix}`,
      formatNumber: (n: number) => num.format(n),
      formatDate: (iso: string, withTime = false) =>
        new Intl.DateTimeFormat(loc, withTime
          ? { dateStyle: 'medium', timeStyle: 'short' }
          : { dateStyle: 'medium' }).format(new Date(iso)),
    }
  }, [locale])
  return { t, locale, setLocale, ...fmt }
}
