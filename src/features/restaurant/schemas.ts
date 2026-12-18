// Shared by the restaurant panel forms and (re-validated) by the demo service layer. `m` maps an error code to a message.
import { z } from 'zod'
import { HEX_RE } from '@/lib/color'
import type { SchemaMsg } from '@/features/administrators/schemas'
import type { OpeningHours, Weekday } from '@/types/db'

export const WEEKDAYS: Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
export const SOCIALS = ['instagram', 'telegram', 'facebook'] as const
export const SLUG_RE = /^[a-z0-9-]{3,40}$/
export const PHONE_RE = /^\+998\d{9}$/
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/
const httpUrl = (v: string) => { try { return ['http:', 'https:'].includes(new URL(v).protocol) } catch { return false } }

export const fields = (m: SchemaMsg) => ({
  name: z.string().trim().min(2, m('nameLength')).max(60, m('nameLength')),
  slug: z.string().trim().regex(SLUG_RE, m('slugInvalid')),
  description: z.string().trim().max(300, m('descriptionLong')),
  address: z.string().trim().max(200, m('addressLong')),
  phone: z.string().trim().regex(PHONE_RE, m('phoneInvalid')),
  email: z.string().trim().max(160, m('emailInvalid')).refine((v) => v === '' || z.email().safeParse(v).success, m('emailInvalid')),
  url: z.string().trim().max(200, m('urlInvalid')).refine((v) => v === '' || httpUrl(v), m('urlInvalid')),
  color: z.string().regex(HEX_RE, m('colorInvalid')),
})

export const profileSchema = (m: SchemaMsg) => {
  const f = fields(m)
  return z.object({ name: f.name, slug: f.slug, description: f.description, address: f.address, phone: f.phone, email: f.email, instagram: f.url, telegram: f.url, facebook: f.url })
}
export type ProfileValues = z.infer<ReturnType<typeof profileSchema>>

export const socialLinksSchema = (m: SchemaMsg) => {
  const u = fields(m).url
  return z.object({ instagram: u.optional(), telegram: u.optional(), facebook: u.optional() }).strict()
}
export const toSocialLinks = (v: Pick<ProfileValues, 'instagram' | 'telegram' | 'facebook'>) =>
  Object.fromEntries(SOCIALS.map((k) => [k, v[k].trim()]).filter(([, x]) => x)) as Record<string, string>

export const brandingSchema = (m: SchemaMsg) => {
  const f = fields(m)
  return z.object({ primary_color: f.color, secondary_color: f.color })
}

export const hoursSchema = (m: SchemaMsg) => {
  const day = z.object({ open: z.string().regex(TIME_RE, m('timeInvalid')), close: z.string().regex(TIME_RE, m('timeInvalid')), closed: z.boolean() })
    .refine((d) => d.closed || d.close > d.open, { message: m('closeAfterOpen'), path: ['close'] })
  return z.object(Object.fromEntries(WEEKDAYS.map((d) => [d, day])) as Record<Weekday, typeof day>).strict()
}
export type HoursValues = OpeningHours

const num = (m: SchemaMsg, min: number, max: number) => z.number(m('numberInvalid')).int(m('numberInvalid')).min(min, m('numberRange')).max(max, m('numberRange'))
export const deliverySchema = (m: SchemaMsg) =>
  z.object({ enabled: z.boolean(), fee: num(m, 0, 1_000_000), min_order: num(m, 0, 10_000_000), radius_km: num(m, 1, 100), eta_minutes: num(m, 5, 240) }).strict()
export const notifySchema = () => z.object({ order_sound: z.boolean(), email_on_order: z.boolean() }).strict()

export const categorySchema = (m: SchemaMsg) =>
  z.object({ name: z.string().trim().min(2, m('catNameLength')).max(40, m('catNameLength')), is_active: z.boolean() })

export const productSchema = (m: SchemaMsg) =>
  z.object({
    name: z.string().trim().min(2, m('prodNameLength')).max(80, m('prodNameLength')),
    description: z.string().trim().max(300, m('descriptionLong')),
    price: z.number(m('priceInvalid')).int(m('priceInvalid')).min(1, m('priceInvalid')).max(100_000_000, m('priceInvalid')),
    category_id: z.string().min(1, m('categoryRequired')),
    image_url: z.string().nullable(),
    is_available: z.boolean(),
    is_popular: z.boolean(),
  })

/** Branding keys need branding.manage; everything else settings.manage. */
export const BRANDING_KEYS = ['logo_url', 'cover_image_url', 'primary_color', 'secondary_color'] as const
