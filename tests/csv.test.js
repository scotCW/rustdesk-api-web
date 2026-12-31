import { beforeEach, expect, test, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { ElMessage } from 'element-plus'
import { exportCsv, parsePeersCsv, toCsv } from '@/utils/csv'

beforeEach(() => setActivePinia(createPinia()))

test('keeps group IDs with any line ending, a BOM and blank lines', () => {
  for (const nl of ['\n', '\r\n']) {
    expect(parsePeersCsv(['\uFEFFid,hostname,group_id', '1,a,42', '2,b,', ''].join(nl)))
      .toEqual({ peers: [{ id: '1', hostname: 'a', group_id: 42 }, { id: '2', hostname: 'b', group_id: 0 }] })
  }
})

test('exported devices can be imported unchanged', () => {
  const names = ['Office "West"', 'a,b', 'two\nlines', '=1+1', '-x', "'quoted", "'=kept", ' spaced ', 'Müller', '']
  const peers = names.map((hostname, i) => ({ id: `${i + 1}`, hostname, group_id: i }))
  const csv = toCsv(peers.map(p => ({ row_id: 9, ...p, last_online_time: '-' })))
  expect(parsePeersCsv(csv).peers).toEqual(peers)
  expect(parsePeersCsv(csv.replaceAll('"\n"', '"\r\n"')).peers).toEqual(peers)
})

test('formulas are exported as text', () => {
  const cells = ['=1', '+1', '-1', '@A', ' =1', '\t=1', '＝1']
  for (const c of cells) {
    expect(toCsv([{ a: c }])).toBe(`"a"\n"'${c}"`)
  }
  expect(toCsv([{ a: -5, b: null, c: 'a-b' }])).toBe('"a","b","c"\n"-5","","a-b"')
})

test.each([
  ['id,group_id\n1,2\n3,x', { line: 3, field: 'group_id' }],
  ['id,group_id\n1,-2', { line: 2, field: 'group_id' }],
  ['id,group_id\n1/r@evil,2', { line: 2, field: 'id' }],
  ['id,hostname\n,a', { line: 2, field: 'id' }],
  ['id,hostname\n1,a,b', { line: 2, field: 'CSV' }],
  ['hostname\na', { line: 1, field: 'id' }],
  ['id,hostname', { line: 1, field: 'id' }],
  ['', { line: 1, field: 'id' }],
])('refuses the whole file %#', (text, error) => {
  expect(parsePeersCsv(text)).toEqual({ error })
})

test('an unclosed quote is refused', () => {
  expect(parsePeersCsv('id,hostname\n1,"a').error.field).toBe('CSV')
})

test('an empty export says so instead of failing', () => {
  const warning = vi.spyOn(ElMessage, 'warning').mockImplementation(() => {})
  expect(exportCsv([], 'x.csv')).toBe(false)
  expect(exportCsv(null, 'x.csv')).toBe(false)
  expect(warning).toHaveBeenCalledTimes(2)
})
