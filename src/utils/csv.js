import Papa from 'papaparse'
import { ElMessage } from 'element-plus'
import { T } from '@/utils/i18n'
import { downBlob } from '@/utils/file'

// Spreadsheets run cells starting with these characters as formulas, and devices choose some of
// the exported values themselves. A leading quote makes the cell plain text.
const FORMULA = /^[\s\u0000]*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]|^[\t\r\n]/

// Text that already has such a quote gets one more, so that unprotect() is exact.
const isFormula = (text) => FORMULA.test(text.replace(/^'+/, ''))

const protect = (value) => {
  const text = String(value ?? '')
  return typeof value !== 'number' && isFormula(text) ? `'${text}` : text
}

// Undoes protect(), so that an exported file can be imported again.
const unprotect = (text) => text.startsWith("'") && isFormula(text) ? text.slice(1) : text

export function toCsv (data) {
  const fields = Object.keys(data[0])
  return Papa.unparse({ fields, data: data.map(row => fields.map(f => protect(row[f]))) }, { quotes: true, newline: '\n' })
}

// Downloads the records as a CSV file, or says that there is nothing to export.
export function exportCsv (data, filename) {
  if (!data?.length) {
    ElMessage.warning(T('NoDataToExport'))
    return false
  }
  downBlob(new Blob([toCsv(data)], { type: 'text/csv' }), filename)
  return true
}

const PEER_FIELDS = ['id', 'cpu', 'hostname', 'memory', 'os', 'username', 'uuid', 'version', 'group_id']
// The same IDs the API accepts from devices.
const PEER_ID = /^[\p{L}\p{N}_.-]{1,64}$/u

// Reads devices from CSV text. Nothing is returned unless every record is valid:
// { peers } or { error: { line, field } }, where line counts records including the header.
export function parsePeersCsv (text) {
  const { data, errors } = Papa.parse(text.replace(/^\uFEFF/, ''), { delimiter: ',', skipEmptyLines: 'greedy' })
  if (errors.length) {
    return { error: { line: (errors[0].row ?? 0) + 1, field: 'CSV' } }
  }
  const header = (data[0] || []).map(h => h.trim())
  if (!header.includes('id') || data.length < 2) {
    return { error: { line: 1, field: 'id' } }
  }
  const peers = []
  for (const [i, row] of data.slice(1).entries()) {
    const fail = (field) => ({ error: { line: i + 2, field } })
    if (row.length !== header.length) {
      return fail('CSV')
    }
    const peer = {}
    header.forEach((key, c) => {
      if (PEER_FIELDS.includes(key)) {
        peer[key] = unprotect(row[c])
      }
    })
    peer.id = peer.id.trim()
    if (!PEER_ID.test(peer.id)) {
      return fail('id')
    }
    const group = (peer.group_id ?? '').trim()
    if (!/^\d{0,9}$/.test(group)) {
      return fail('group_id')
    }
    peer.group_id = Number(group)
    peers.push(peer)
  }
  return { peers }
}
