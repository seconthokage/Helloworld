import { DataTable, type Column } from '@/components/shared/DataTable'
import { DataTableToolbar } from '@/components/shared/DataTableToolbar'
import { FilterSelect } from '@/components/shared/FilterSelect'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { useListParams } from '@/hooks/useListParams'
import { useT } from '@/hooks/useT'
import { PersonCell } from '@/features/users/PersonCell'
import { useUsers } from '@/features/users/hooks'
import type { PlatformRole, Profile } from '@/types/db'

const DEFAULTS = { q: '', role: 'all', status: 'all', sort: 'created_at', dir: 'desc' }
const PAGE_SIZE = 10
const ROLES: PlatformRole[] = ['super_admin', 'platform_admin', 'customer']
const STATUSES: Profile['status'][] = ['active', 'invited', 'suspended']

export default function UsersPage() {
  const { t, formatDate } = useT()
  const { values, page, set, setPage, clear, resetKey, isFiltered } = useListParams(DEFAULTS)
  const { data, isLoading, isError, refetch } = useUsers({
    search: values.q, role: values.role as 'all', status: values.status as 'all', sort: values.sort as 'name', dir: values.dir as 'asc', page, pageSize: PAGE_SIZE,
  })

  const columns: Column<Profile>[] = [
    { key: 'name', header: t('sa.users.colName'), sortKey: 'name', cell: (p) => <PersonCell name={p.full_name} email={p.email} /> },
    { key: 'role', header: t('sa.users.colRole'), cell: (p) => t(`roles.${p.platform_role}`) },
    { key: 'status', header: t('sa.colStatus'), cell: (p) => <StatusBadge status={p.status} /> },
    { key: 'created', header: t('sa.users.colCreated'), sortKey: 'created_at', className: 'tnum', cell: (p) => formatDate(p.created_at) },
    { key: 'last', header: t('sa.users.colLastSignIn'), sortKey: 'last_sign_in_at', className: 'tnum', cell: (p) => (p.last_sign_in_at ? formatDate(p.last_sign_in_at, true) : t('sa.users.never')) },
  ]

  return (
    <>
      <PageHeader title={t('nav.users')} description={t('sa.users.description')} />
      <DataTableToolbar key={resetKey} defaultValue={values.q} onSearchChange={(q) => set({ q })} placeholder={t('sa.users.searchPlaceholder')}>
        <FilterSelect label={t('sa.filters.role')} value={values.role} onChange={(role) => set({ role })}
          options={[{ value: 'all', label: t('sa.filters.allRoles') }, ...ROLES.map((r) => ({ value: r, label: t(`roles.${r}`) }))]} />
        <FilterSelect label={t('sa.filters.status')} value={values.status} onChange={(status) => set({ status })}
          options={[{ value: 'all', label: t('sa.filters.allStatuses') }, ...STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) }))]} />
      </DataTableToolbar>
      <DataTable
        columns={columns} rows={data?.items} rowKey={(p) => p.id} isLoading={isLoading} isError={isError} onRetry={() => refetch()}
        sort={{ key: values.sort, dir: values.dir as 'asc' }} onSort={(s) => set({ sort: s.key, dir: s.dir })}
        filtered={isFiltered} onClearFilters={() => clear()}
        emptyTitle={t('sa.users.emptyTitle')} emptyDescription={t('sa.users.emptyText')}
        pagination={{ page, pageSize: PAGE_SIZE, total: data?.total ?? 0, onPageChange: setPage }}
      />
    </>
  )
}
