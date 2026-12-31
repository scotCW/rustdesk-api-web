import { beforeEach, expect, test, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ElementPlus from 'element-plus'

const api = vi.hoisted(() => ({ loginOptions: vi.fn(), captcha: vi.fn(), oidcAuth: vi.fn(), oidcQuery: vi.fn(), logout: vi.fn() }))
const router = vi.hoisted(() => ({ push: vi.fn() }))
vi.mock('@/api/login', () => api)
vi.mock('@/api/user', () => ({ login: vi.fn(), current: vi.fn() }))
vi.mock('@/store/router', () => ({ useRouteStore: () => ({ addRoutes: vi.fn() }) }))
vi.mock('@/store/app', () => ({ useAppStore: () => ({ loadConfig: vi.fn(), setting: { lang: 'en' } }) }))
vi.mock('vue-router', () => ({ useRoute: () => ({ query: {} }), useRouter: () => router }))
import Login from '@/views/login/login.vue'
import { getCode, setCode } from '@/utils/auth'

const options = (o = {}) => ({ data: { ops: ['PocketID'], register: false, need_captcha: false, disable_pwd: false, auto_oidc: false, ...o } })
const open = async () => {
  const w = mount(Login, { global: { plugins: [ElementPlus] } })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  setActivePinia(createPinia())
  api.loginOptions.mockResolvedValue(options())
  api.oidcAuth.mockRejectedValue(new Error('not in this test'))
})

test('shows the providers', async () => {
  expect((await open()).text()).toContain('PocketID')
})

test('a finished provider sign-in goes to the start page', async () => {
  setCode('c')
  api.oidcQuery.mockResolvedValue({ data: { token: 't', username: 'u' } })
  await open()
  expect(router.push).toHaveBeenCalledWith({ path: '/', replace: true })
  expect(getCode()).toBeNull()
})

test('a failed provider sign-in shows the options again and forgets the code', async () => {
  setCode('c')
  api.oidcQuery.mockRejectedValue(new Error('expired'))
  const w = await open()
  expect(w.text()).toContain('PocketID')
  expect(getCode()).toBeNull()
})

test('a failed sign-in does not start the automatic one again', async () => {
  setCode('c')
  api.oidcQuery.mockRejectedValue(new Error('expired'))
  api.loginOptions.mockResolvedValue(options({ disable_pwd: true, auto_oidc: true }))
  const w = await open()
  expect(api.oidcAuth).not.toHaveBeenCalled()
  await w.find('.oidc-btn').trigger('click')
  expect(api.oidcAuth).toHaveBeenCalledOnce()
})

test('automatic sign-in still starts on a normal visit', async () => {
  api.loginOptions.mockResolvedValue(options({ disable_pwd: true, auto_oidc: true }))
  await open()
  expect(api.oidcAuth).toHaveBeenCalledOnce()
})

test('a captcha that cannot be loaded does not break the page', async () => {
  api.loginOptions.mockResolvedValue(options({ need_captcha: true }))
  api.captcha.mockRejectedValue(new Error('down'))
  expect((await open()).text()).toContain('PocketID')
})
