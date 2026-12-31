import { beforeEach, expect, test, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ElementPlus from 'element-plus'

const api = vi.hoisted(() => ({ shareByWebClient: vi.fn() }))
vi.mock('@/api/address_book', () => api)
vi.mock('@/utils/webclient', () => ({ getV2ShareUrl: (t) => `link-for-${t}` }))
import Share from '@/views/address_book/components/shareByWebClient.vue'

// Requests stay open until the test answers them.
let answer
beforeEach(() => {
  setActivePinia(createPinia())
  answer = {}
  api.shareByWebClient.mockImplementation(({ id }) => new Promise(r => { answer[id] = () => r({ data: { share_token: id } }) }))
})

const open = (id) => mount(Share, { props: { id, hash: '' }, global: { plugins: [ElementPlus] } })
const submit = async (w) => {
  await w.find('input[type=password]').setValue('secret')
  await w.findAll('button').at(-1).trigger('click')
}
const values = (w) => w.findAll('input').map(i => i.element.value)

test('shows the link of the shared device', async () => {
  const w = open('A')
  await submit(w)
  answer.A()
  await flushPromises()
  expect(values(w)).toContain('link-for-A')
})

test('a late answer for the previous device is ignored', async () => {
  const w = open('A')
  await submit(w)
  await w.setProps({ id: 'B' })
  answer.A()
  await flushPromises()
  expect(values(w)).not.toContain('link-for-A')
  expect(w.emitted('success')).toBeUndefined()
})

test('a late answer does not end the next request', async () => {
  const w = open('A')
  await submit(w)
  await w.setProps({ id: 'B' })
  await submit(w)
  expect(api.shareByWebClient).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'B' }))
  answer.A()
  await flushPromises()
  expect(w.find('.is-loading').exists()).toBe(true)
  answer.B()
  await flushPromises()
  expect(values(w)).toContain('link-for-B')
})

test('a late answer after cancelling is ignored', async () => {
  const w = open('A')
  await submit(w)
  await w.findAll('button').at(-2).trigger('click')
  answer.A()
  await flushPromises()
  expect(values(w)).not.toContain('link-for-A')
})
