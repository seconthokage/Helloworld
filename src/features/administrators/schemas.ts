// Shared by the UI forms and (re-validated) by the demo service layer. `m` maps an error code to a message
// (the service passes identity, the UI passes i18n). Never log or store the password.
import { z } from 'zod'
import { PLATFORM_PERMISSIONS, RESTAURANT_PERMISSIONS, RESTAURANT_ROLES } from './permissions'

export const INVITABLE_ROLES = ['platform_admin', ...RESTAURANT_ROLES] as const
export const INVITE_TTL_DAYS = 7
export type SchemaMsg = (code: string) => string

export const isStrongPassword = (s: string) => s.length >= 10 && /\p{L}/u.test(s) && /\d/.test(s)

export const inviteSchema = (m: SchemaMsg) =>
  z.object({
    email: z.string().trim().toLowerCase().min(1, m('emailRequired')).max(160, m('emailInvalid')).pipe(z.email(m('emailInvalid'))),
    role: z.enum(INVITABLE_ROLES, { error: m('roleRequired') }),
    restaurantId: z.string().min(1).nullable(),
    permissions: z.array(z.string()).max(40),
  }).superRefine((v, ctx) => {
    if (v.role === 'platform_admin') {
      if (v.restaurantId !== null) ctx.addIssue({ code: 'custom', path: ['restaurantId'], message: m('restaurantNotAllowed') })
      v.permissions.forEach((p) => { if (!(PLATFORM_PERMISSIONS as readonly string[]).includes(p)) ctx.addIssue({ code: 'custom', path: ['permissions'], message: m('permissionInvalid') }) })
    } else {
      if (!v.restaurantId) ctx.addIssue({ code: 'custom', path: ['restaurantId'], message: m('restaurantRequired') })
      v.permissions.forEach((p) => { if (!(RESTAURANT_PERMISSIONS as readonly string[]).includes(p)) ctx.addIssue({ code: 'custom', path: ['permissions'], message: m('permissionInvalid') }) })
    }
  })

export type InviteInput = z.input<typeof inviteSchema>

export const acceptSchema = (m: SchemaMsg) =>
  z.object({
    token: z.string().min(20, m('tokenInvalid')).max(200),
    fullName: z.string().trim().min(2, m('nameInvalid')).max(80, m('nameInvalid')),
    password: z.string().max(128, m('passwordWeak')).refine(isStrongPassword, m('passwordWeak')),
  })

/** 0..3 rough strength for the UI hint. */
export function passwordStrength(s: string): 0 | 1 | 2 | 3 {
  if (!s) return 0
  if (!isStrongPassword(s)) return 1
  return s.length >= 14 && /[^\p{L}\d]/u.test(s) ? 3 : 2
}
