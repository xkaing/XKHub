export function authErrorMessage(code: string | null) {
  if (!code) return ''
  if (code === 'otp_expired') return '这个邮箱链接已失效或已使用。若已完成邮箱验证，请直接登录；尚未验证可在下方重新发送验证邮件。'
  return '无法完成邮箱验证。请在发起注册的浏览器中打开最新邮件，或重新发送验证邮件。'
}
