export function safeNext(value: string | null) {
  return value && /^\/(?!\/)/.test(value) && !/[\\\r\n]/.test(value) && !value.startsWith('/auth/') && !value.startsWith('/login') ? value : '/account'
}
