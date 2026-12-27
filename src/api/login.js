import request from '@/utils/request'

export function loginOptions () {
  return request({
    url: '/login-options',
    method: 'get',
  })
}

// Revokes the token on the server. Best effort: signing out must also work when the server
// can't be reached or the token has already expired, so this skips the shared error handling.
export function logout (token) {
  return fetch(`${import.meta.env.VITE_SERVER_API}/logout`, {
    method: 'POST',
    headers: { 'api-token': token },
    keepalive: true,
  }).catch(_ => false)
}

export function oidcAuth (data) {
  return request({
    url: '/oidc/auth',
    method: 'post',
    data,
  })
}

export function oidcQuery (params) {
  return request({
    url: '/oidc/auth-query',
    method: 'get',
    params,
  })
}

export function captcha () {
  return request({
    url: '/captcha',
    method: 'get',
  })
}
