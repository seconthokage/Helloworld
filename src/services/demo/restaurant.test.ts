import { beforeEach, describe, expect, it, vi } from 'vitest'

// Tests run in node: tiny in-memory localStorage so the zustand persist stores work.
vi.hoisted(() => {
  const mem = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    value: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k), clear: () => mem.clear() },
    configurable: true,
  })
})

import { useSession } from '@/stores/session'
import { ForbiddenError, RuleError } from '../errors'
import { useDemoStore } from './store'
import { restaurantApi as api } from './restaurant'

const IMG = 'data:image/webp;base64,UklGRg=='
const db = () => useDemoStore.getState().db
const profileOf = (name: string) => db().profiles.find((p) => p.full_name === name)!
const signIn = (name: string) => useSession.setState({ user: profileOf(name) })
const A = () => db().restaurants[0].id // Bella
const B = () => db().restaurants[1].id // Royal Food
const ownerOf = (rid: string) => db().profiles.find((p) => p.id === db().restaurants.find((r) => r.id === rid)!.owner_id)!.full_name
const asOwner = (rid: string) => signIn(ownerOf(rid))
const denied = (p: Promise<unknown>) => expect(p).rejects.toBeInstanceOf(ForbiddenError)

beforeEach(() => {
  useDemoStore.getState().reset()
  useSession.setState({ user: null })
})

describe('tenant isolation', () => {
  it('owner of A manages A', async () => {
    asOwner(A())
    expect((await api.listProducts(A())).length).toBeGreaterThanOrEqual(8)
    const r = await api.updateRestaurant(A(), { name: 'Bella Nova', primary_color: '#112233' })
    expect(r.name).toBe('Bella Nova')
    expect((await api.getRestaurant(A())).primary_color).toBe('#112233')
  })

  it('owner of A cannot read or update B (menu, categories, customers, staff, branding)', async () => {
    asOwner(A())
    await denied(api.listProducts(B()))
    await denied(api.listCategories(B()))
    await denied(api.listCustomers(B()))
    await denied(api.listStaff(B()))
    await denied(api.getRestaurant(B()))
    await denied(api.getDashboard(B()))
    await denied(api.updateRestaurant(B(), { primary_color: '#000000' }))
    await denied(api.updateRestaurant(B(), { name: 'Hacked' }))
    await denied(api.createProduct(B(), { category_id: db().categories.find((c) => c.restaurant_id === B())!.id, name: 'X item', description: '', price: 1000, image_url: null, is_available: true, is_popular: false }))
    expect(db().restaurants.find((r) => r.id === B())!.name).not.toBe('Hacked')
  })

  it('cannot touch B rows through A (ids from the UI are not trusted)', async () => {
    asOwner(A())
    const bProduct = db().products.find((p) => p.restaurant_id === B())!
    const bCat = db().categories.find((p) => p.restaurant_id === B())!
    await expect(api.updateProduct(A(), bProduct.id, { price: 1 })).rejects.toBeInstanceOf(RuleError)
    await expect(api.deleteProduct(A(), bProduct.id)).rejects.toBeInstanceOf(RuleError)
    await expect(api.updateCategory(A(), bCat.id, { name: 'Zzz' })).rejects.toBeInstanceOf(RuleError)
    await expect(api.deleteCategory(A(), bCat.id)).rejects.toBeInstanceOf(RuleError)
    expect(db().products.find((p) => p.id === bProduct.id)!.price).toBe(bProduct.price)
  })

  it('storage paths are bound to the restaurant', async () => {
    asOwner(A())
    await denied(api.uploadImage(A(), `restaurants/${B()}/logo.webp`, IMG))
    await denied(api.uploadImage(B(), `restaurants/${B()}/logo.webp`, IMG))
    await denied(api.uploadImage(A(), `restaurants/${A()}/../${B()}/logo.webp`, IMG))
    await denied(api.uploadImage(A(), 'platform/logo.webp', IMG))
    await denied(api.deleteImage(A(), `restaurants/${B()}/cover.webp`))
    expect(await api.uploadImage(A(), `restaurants/${A()}/logo.webp`, IMG)).toBe(IMG)
  })

  it('rejects non-webp / oversize images and foreign image urls', async () => {
    asOwner(A())
    await expect(api.uploadImage(A(), `restaurants/${A()}/logo.webp`, 'data:image/svg+xml;base64,PHN2Zz4=')).rejects.toBeInstanceOf(RuleError)
    await expect(api.uploadImage(A(), `restaurants/${A()}/logo.webp`, `data:image/webp;base64,${'A'.repeat(600_000)}`)).rejects.toBeInstanceOf(RuleError)
    await expect(api.updateRestaurant(A(), { logo_url: 'https://evil.example/x.png' })).rejects.toBeInstanceOf(RuleError)
    const cat = db().categories.find((c) => c.restaurant_id === A())!
    await expect(api.createProduct(A(), { category_id: cat.id, name: 'Img test', description: '', price: 5000, image_url: 'https://evil.example/x.png', is_available: true, is_popular: false })).rejects.toBeInstanceOf(RuleError)
    // B's stored image cannot be reused by A
    asOwner(B())
    const url = await api.uploadImage(B(), `restaurants/${B()}/logo.webp`, IMG)
    asOwner(A())
    await expect(api.updateRestaurant(A(), { logo_url: url })).rejects.toBeInstanceOf(RuleError)
  })
})

describe('permissions', () => {
  it('waiter cannot update branding or menu but can read the menu', async () => {
    signIn('Doniyor Xolmatov')
    expect((await api.listProducts(A())).length).toBeGreaterThan(0)
    await denied(api.updateRestaurant(A(), { primary_color: '#ff0000' }))
    await denied(api.updateRestaurant(A(), { name: 'Waiter name' }))
    await denied(api.uploadImage(A(), `restaurants/${A()}/logo.webp`, IMG))
    const p = db().products.find((x) => x.restaurant_id === A())!
    await denied(api.updateProduct(A(), p.id, { is_available: false }))
    await denied(api.deleteProduct(A(), p.id))
    await denied(api.createCategory(A(), { name: 'Yangi', is_active: true }))
    await denied(api.listStaff(A()))
    await denied(api.listCustomers(A()))
    await denied(api.getReport(A(), '7d'))
  })

  it('waiter dashboard hides revenue', async () => {
    signIn('Doniyor Xolmatov')
    const d = await api.getDashboard(A())
    expect(d.today.revenue).toBeNull()
    expect(d.revenueSeries).toBeNull()
  })

  it('manager with menu.manage may edit the menu but not branding or categories', async () => {
    signIn('Sabina Aliyeva')
    const p = db().products.find((x) => x.restaurant_id === A())!
    expect((await api.updateProduct(A(), p.id, { price: 12000 })).price).toBe(12000)
    await denied(api.updateRestaurant(A(), { primary_color: '#ff0000' }))
    await denied(api.createCategory(A(), { name: 'Yangi', is_active: true }))
  })

  it('manager without menu.manage is denied', async () => {
    const manager = profileOf('Sabina Aliyeva')
    useDemoStore.getState().setDb((s) => ({ ...s, overrides: s.overrides.filter((o) => !(o.user_id === manager.id && o.permission === 'menu.manage')) }))
    signIn('Sabina Aliyeva')
    const p = db().products.find((x) => x.restaurant_id === A())!
    await denied(api.updateProduct(A(), p.id, { price: 1000 }))
    await denied(api.createProduct(A(), { category_id: p.category_id, name: 'Nope', description: '', price: 1000, image_url: null, is_available: true, is_popular: false }))
  })

  it('suspended membership or profile is denied everywhere', async () => {
    asOwner(A())
    expect(await api.listProducts(A())).toBeTruthy()
    const owner = profileOf(ownerOf(A()))
    useDemoStore.getState().setDb((s) => ({ ...s, members: s.members.map((m) => (m.user_id === owner.id ? { ...m, status: 'suspended' } : m)) }))
    await denied(api.listProducts(A()))
    await denied(api.updateRestaurant(A(), { primary_color: '#000000' }))
    useDemoStore.getState().reset()
    asOwner(A())
    useDemoStore.getState().setDb((s) => ({ ...s, profiles: s.profiles.map((p) => (p.id === owner.id ? { ...p, status: 'suspended' } : p)) }))
    await denied(api.getRestaurant(A()))
  })

  it('signed-out and non-members are denied', async () => {
    await denied(api.listProducts(A()))
    signIn('Alisher Mirzayev') // super_admin is allowed
    expect(await api.listProducts(A())).toBeTruthy()
    useSession.setState({ user: db().profiles.find((p) => p.platform_role === 'customer' && !db().members.some((m) => m.user_id === p.id))! })
    await denied(api.listProducts(A()))
  })
})

describe('rules and audit', () => {
  it('slug must be unique and valid', async () => {
    asOwner(A())
    await expect(api.updateRestaurant(A(), { slug: db().restaurants[1].slug })).rejects.toBeInstanceOf(RuleError)
    await expect(api.updateRestaurant(A(), { slug: 'Bad Slug!' })).rejects.toBeInstanceOf(RuleError)
    await expect(api.updateRestaurant(A(), { primary_color: 'red' })).rejects.toBeInstanceOf(RuleError)
    expect((await api.updateRestaurant(A(), { slug: 'bella-new' })).slug).toBe('bella-new')
  })

  it('category with products cannot be deleted unless products are moved', async () => {
    asOwner(A())
    const cats = await api.listCategories(A())
    const used = cats.find((c) => db().products.some((p) => p.category_id === c.id))!
    await expect(api.deleteCategory(A(), used.id)).rejects.toMatchObject({ code: 'category_has_products' })
    const target = cats.find((c) => c.id !== used.id)!
    const before = db().products.filter((p) => p.category_id === used.id).length
    await api.deleteCategory(A(), used.id, target.id)
    expect(db().categories.some((c) => c.id === used.id)).toBe(false)
    expect(db().products.filter((p) => p.category_id === target.id).length).toBeGreaterThanOrEqual(before)
  })

  it('every mutation is logged with the restaurant id', async () => {
    asOwner(A())
    const n = db().activity.length
    await api.updateRestaurant(A(), { description: 'Yangi tavsif' })
    const cat = await api.createCategory(A(), { name: 'Maxsus', is_active: true })
    await api.moveCategory(A(), cat.id, 'up')
    const p = await api.createProduct(A(), { category_id: cat.id, name: 'Test taom', description: '', price: 10000, image_url: null, is_available: true, is_popular: false })
    await api.updateProduct(A(), p.id, { price: 11000 })
    await api.deleteProduct(A(), p.id)
    const added = db().activity.slice(0, db().activity.length - n)
    expect(added.length).toBe(6)
    expect(added.every((l) => l.restaurant_id === A())).toBe(true)
  })

  it('customers and report are tenant data only', async () => {
    asOwner(A())
    const cs = await api.listCustomers(A())
    expect(cs.length).toBeGreaterThanOrEqual(10)
    expect(cs.every((c) => c.restaurant_id === A())).toBe(true)
    const detail = await api.getCustomer(A(), cs[0].id)
    expect(detail.orders.every((o) => o.restaurant_id === A())).toBe(true)
    await expect(api.getCustomer(A(), db().customers.find((c) => c.restaurant_id === B())!.id)).rejects.toBeInstanceOf(RuleError)
    const rep = await api.getReport(A(), '30d')
    expect(rep.revenueSeries.length).toBe(30)
  })
})
