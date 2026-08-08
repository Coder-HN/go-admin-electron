/**
 * 桌面 / 悬浮球共用的账号能力：Ticket 登录仍由 ticket-login 触发，此处集中拉取资料与登出。
 * 资料接口：go-admin `GET /api/v1/getinfo`，仅 Bearer（禁止 Query token）。
 */
import { userInfoApi } from '../../../config/default'
import { clearAuth, ensureDeskAuthToken } from './auth-session'
import { stopTicketLoginPoll } from './ticket-login'
import type { UserProfileResult } from '@shared/types/orb-preload'

/** getinfo 拉取的展示名缓存 */
let cachedDeskOperatorNickname = ''

export function clearDeskOperatorProfileCache(): void {
  cachedDeskOperatorNickname = ''
}

export function getCachedDeskOperatorNickname(): string {
  return cachedDeskOperatorNickname
}

function rememberDeskOperatorNickname(data: Record<string, unknown>): void {
  const nickname = String(data.name ?? data.userName ?? data.nickname ?? '').trim()
  if (nickname) cachedDeskOperatorNickname = nickname
}

export async function ensureDeskOperatorNickname(): Promise<string> {
  if (cachedDeskOperatorNickname) return cachedDeskOperatorNickname
  await fetchUserProfile()
  return cachedDeskOperatorNickname
}

/** 登录成功后预拉资料 */
export function prefetchDeskOperatorProfile(): void {
  void fetchUserProfile().catch(() => {})
}

export async function fetchUserProfile(): Promise<UserProfileResult> {
  ensureDeskAuthToken()
  const token = globalThis.userToken
  if (!token || typeof token !== 'string') {
    return { ok: true, loggedIn: false }
  }
  const tokenTrim = token.trim()
  const apiUrl = (userInfoApi || '').trim()
  if (!apiUrl) {
    return {
      ok: false,
      loggedIn: true,
      name: '',
      avatar: '',
      message: '未配置 userInfoApi，无法拉取账号信息',
    }
  }
  try {
    const res = await fetch(apiUrl, {
      headers: {
        Authorization: `Bearer ${tokenTrim}`,
        Accept: 'application/json',
      },
    })
    const raw = (await res.json().catch(() => ({}))) as {
      code?: number
      msg?: string
      data?: Record<string, unknown>
    }
    const code = raw.code !== undefined ? Number(raw.code) : undefined
    const msgText = raw.msg != null ? String(raw.msg) : ''

    // 鉴权或业务失败：清会话（对齐「资料失败则未登录」）
    if (!res.ok || code === undefined || code !== 200) {
      const message = msgText || `HTTP ${res.status}`
      stopTicketLoginPoll()
      clearDeskOperatorProfileCache()
      clearAuth()
      return { ok: false, loggedIn: false, message }
    }

    const data =
      raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data)
        ? raw.data
        : {}
    rememberDeskOperatorNickname(data)
    const name =
      (data.name ?? data.userName ?? data.nickname ?? data.username ?? data.displayName) ||
      '已登录'
    const avatar =
      data.avatar ?? data.avatarUrl ?? data.headimgurl ?? data.picture ?? ''
    return {
      ok: true,
      loggedIn: true,
      name: String(name),
      avatar: typeof avatar === 'string' ? avatar : String(avatar || ''),
    }
  } catch (e) {
    const err = e as Error
    return {
      ok: false,
      loggedIn: true,
      name: '',
      avatar: '',
      message: err?.message || String(e),
    }
  }
}

/** 停止 Ticket 轮询、清 token、向各窗发 login-logout */
export function logoutDeskSession(): void {
  stopTicketLoginPoll()
  clearDeskOperatorProfileCache()
  clearAuth()
}
