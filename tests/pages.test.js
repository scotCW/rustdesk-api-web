import { beforeEach, expect, test, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ElementPlus, { ElMessage, ElUpload } from 'element-plus'

const peerApi = vi.hoisted(() => ({ list: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn(), batchRemove: vi.fn(), simpleData: vi.fn(async () => ({ data: { list: [] } })) }))
vi.mock('@/utils/request', () => ({ default: vi.fn(async ({ url }) => ({
  data: /address_book\/list/.test(url)
    ? { list: [{ row_id: 1, id: '111', tags: [], hash: '' }], total: 1 }
    : { list: [], total: 0 },
})) }))
vi.mock('@/api/peer', () => peerApi)
vi.mock('vue-router', () => ({ useRoute: () => ({ query: {}, params: {} }), useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/utils/webclient', () => ({ getV2ShareUrl: (t) => t, toWebClientLink: vi.fn() }))
vi.mock('@/store/app', () => ({ useAppStore: () => ({ setting: { lang: 'en', appConfig: { web_client: 1 }, rustdeskConfig: {} } }) }))
import Peers from '@/views/peer/index.vue'
import AddressBook from '@/views/my/address_book/index.vue'
import Share from '@/views/address_book/components/shareByWebClient.vue'

const open = async (page) => {
  const w = mount(page, { attachTo: document.body, global: { plugins: [ElementPlus] } })
  await flushPromises()
  return w
}
const button = (w, text) => w.findAll('button').find(b => b.text() === text)

beforeEach(() => {
  vi.clearAllMocks()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
  setActivePinia(createPinia())
  peerApi.list.mockResolvedValue({ data: { list: [], total: 0 } })
  peerApi.create.mockResolvedValue({})
})

const upload = async (text) => {
  const w = await open(Peers)
  await button(w, 'Import').trigger('click')
  await flushPromises()
  const result = w.findComponent(ElUpload).props('beforeUpload')(new File([text], 'p.csv'))
  expect(result).toBe(false)
  await vi.waitFor(() => expect(ElMessage.success.mock.calls.length + ElMessage.error.mock.calls.length).toBe(1))
}
const messages = () => {
  vi.spyOn(ElMessage, 'success').mockImplementation(() => {})
  vi.spyOn(ElMessage, 'error').mockImplementation(() => {})
}

test('imports a Windows CSV with its groups', async () => {
  messages()
  await upload('id,hostname,group_id\r\n1,"Office ""West""",42\r\n')
  expect(peerApi.create.mock.calls).toEqual([[{ id: '1', hostname: 'Office "West"', group_id: 42 }]])
  expect(ElMessage.success).toHaveBeenCalledOnce()
})

test('one bad record means nothing is imported', async () => {
  messages()
  await upload('id,group_id\n1,2\n3,x')
  expect(peerApi.create).not.toHaveBeenCalled()
  expect(ElMessage.error.mock.calls[0][0].message).toBe('Nothing was imported. Check line 3: group_id')
})

test('says how many devices the server refused', async () => {
  messages()
  peerApi.create.mockRejectedValueOnce(new Error('no'))
  await upload('id\n1\n2\n3')
  expect(peerApi.create).toHaveBeenCalledTimes(3)
  expect(ElMessage.error.mock.calls[0][0].message).toBe('1 of 3 devices could not be imported')
})

test('exporting no devices shows a message', async () => {
  const warning = vi.spyOn(ElMessage, 'warning').mockImplementation(() => {})
  const w = await open(Peers)
  await button(w, 'Export').trigger('click')
  await flushPromises()
  expect(warning).toHaveBeenCalledWith('There is nothing to export')
})

test('reopening the share dialog for the same device starts empty', async () => {
  const w = await open(AddressBook)
  await button(w, 'Share By Web Client').trigger('click')
  await flushPromises()
  const password = () => w.findComponent(Share).find('input[type=password]')
  await password().setValue('secret')
  document.querySelector('.el-dialog__headerbtn').click()
  await flushPromises()
  await button(w, 'Share By Web Client').trigger('click')
  await flushPromises()
  expect(password().element.value).toBe('')
})
