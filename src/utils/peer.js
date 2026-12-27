import { ElMessageBox } from 'element-plus'
import { T } from '@/utils/i18n'

// A plain RustDesk ID: a number or a custom ID.
const isPlainId = (id) => /^[A-Za-z0-9][\w-]{0,63}$/.test(id)

// Everything an address may contain: id@server?key=..., host:port, [ipv6], /r
const isAddress = (id) => /^[\p{L}\p{N}_.:@/?=&+[\]-]{1,512}$/u.test(id)

export const connectByClient = async (id) => {
  id = String(id ?? '')
  if (!isPlainId(id)) {
    // Devices register their own ID, and an address can point the client at another server.
    if (!isAddress(id)) {
      ElMessageBox.alert(T('InvalidDeviceId'), T('Error'), { confirmButtonText: T('Confirm') }).catch(_ => false)
      return
    }
    const ok = await ElMessageBox.confirm(T('ConnectToAddress', { id }), T('Link'), {
      confirmButtonText: T('Confirm'),
      cancelButtonText: T('Cancel'),
      type: 'warning',
    }).catch(_ => false)
    if (!ok) {
      return
    }
  }
  // Open the rustdesk:// link in this window, not a new one.
  const a = document.createElement('a')
  a.href = `rustdesk://${id}`
  a.target = '_self'
  a.click()
}
