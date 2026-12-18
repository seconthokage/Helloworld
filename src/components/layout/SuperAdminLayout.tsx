import { Logo } from '@/components/shared/Logo'
import { usePermissions } from '@/features/administrators/hooks'
import { usePublicBranding } from '@/features/branding/hooks'
import { AdminShell } from './AdminShell'
import { platformNav } from './nav'

export function SuperAdminLayout() {
  const { name } = usePublicBranding()
  const { can } = usePermissions()
  return (
    <AdminShell groups={platformNav} sidebarHeader={<Logo />} rootTitle={name} settingsPath="/platform/settings" showNotifications={can('notifications.view')} />
  )
}
