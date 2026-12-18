import { Check, Minus } from 'lucide-react'
import { useT } from '@/hooks/useT'
import { PLATFORM_GROUPS, RESTAURANT_GROUPS, permDescKey, permLabelKey, type Scope } from './labels'
import { ALL_ROLES, ROLE_DEFAULTS } from './permissions'

function Section({ scope, title }: { scope: Scope; title: string }) {
  const { t } = useT()
  const groups: { perms: readonly string[] }[] = scope === 'platform' ? PLATFORM_GROUPS : RESTAURANT_GROUPS
  const perms = groups.flatMap((g) => g.perms)
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold">{title}</h2>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[720px] text-sm">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th scope="col" className="p-3 font-medium">{t('sa.adm.matrixPermission')}</th>
              {ALL_ROLES.map((r) => <th key={r} scope="col" className="p-3 text-center font-medium">{t(`roles.${r}`)}{(r === 'super_admin' || r === 'restaurant_owner') && <span className="block text-xs font-normal">{t('sa.adm.matrixAll')}</span>}</th>)}
            </tr>
          </thead>
          <tbody>
            {perms.map((p) => (
              <tr key={p} className="border-b last:border-0">
                <th scope="row" className="p-3 text-left font-normal">
                  <span className="block font-medium">{t(permLabelKey(scope, p))}</span>
                  <span className="block text-xs text-muted-foreground">{t(permDescKey(scope, p))}</span>
                </th>
                {ALL_ROLES.map((r) => {
                  const isPlatformRole = r === 'super_admin' || r === 'platform_admin'
                  const applies = (scope === 'platform') === isPlatformRole
                  const has = applies && (ROLE_DEFAULTS[r] as readonly string[]).includes(p)
                  return (
                    <td key={r} className="p-3 text-center">
                      {has ? <Check className="mx-auto size-4 text-success" aria-hidden /> : <Minus className="mx-auto size-4 text-muted-foreground/50" aria-hidden />}
                      <span className="sr-only">{has ? t('sa.adm.matrixYes') : t('sa.adm.matrixNo')}</span>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function RolesMatrix() {
  const { t } = useT()
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold">{t('sa.adm.matrixTitle')}</h2>
        <p className="text-sm text-muted-foreground">{t('sa.adm.matrixDesc')}</p>
      </div>
      <Section scope="platform" title={t('sa.adm.matrixPlatform')} />
      <Section scope="restaurant" title={t('sa.adm.matrixRestaurant')} />
      <p className="text-sm text-muted-foreground">{t('sa.adm.matrixNote')}</p>
    </div>
  )
}
