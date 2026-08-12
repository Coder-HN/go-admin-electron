/**
 * 桌面 / 悬浮球共用的账号能力：Ticket 登录仍由 ticket-login 触发，此处集中拉取资料与登出。
 * 资料接口：go-admin `GET /api/v1/getinfo`，仅 Bearer（禁止 Query token）。
 * Agent：go-admin `POST /api/v1/agent/chat`，同样仅 Bearer。
 */
import { agentChatApi, userInfoApi } from '../../../config/default'
import { clearAuth, ensureDeskAuthToken } from './auth-session'
import { stopTicketLoginPoll } from './ticket-login'
import type { AgentChatResult, UserProfileResult } from '@shared/types/orb-preload'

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

/** 工作台快捷提问：只打控制面 agent/chat，不直连 mini-agent。 */
export async function postAgentChat(payload: {
  message: string
  session_id?: string
}): Promise<AgentChatResult> {
  const message = String(payload.message || '').trim()
  if (!message) {
    return { ok: false, message: '请输入问题' }
  }
  ensureDeskAuthToken()
  const token = globalThis.userToken
  if (!token || typeof token !== 'string' || !token.trim()) {
    return { ok: false, loggedIn: false, message: '未登录，请先登录后再提问' }
  }
  const apiUrl = (agentChatApi || '').trim()
  if (!apiUrl) {
    return { ok: false, message: '未配置 agentChatApi' }
  }
  const body: Record<string, unknown> = { message }
  const sid = String(payload.session_id || '').trim()
  if (sid) body.session_id = sid

  try {
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token.trim()}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
    const raw = (await res.json().catch(() => ({}))) as {
      code?: number
      msg?: string
      data?: {
        session_id?: string
        reply?: string
        tool_names_called?: string[]
      }
    }
    const code = raw.code !== undefined ? Number(raw.code) : undefined
    if (code === 401 || code === 6401 || res.status === 401) {
      stopTicketLoginPoll()
      clearDeskOperatorProfileCache()
      clearAuth()
      return { ok: false, loggedIn: false, message: raw.msg || '登录已过期，请重新登录' }
    }
    if (!res.ok || code !== 200 || !raw.data) {
      return {
        ok: false,
        loggedIn: true,
        message: raw.msg || `Agent 请求失败（HTTP ${res.status}）`,
      }
    }
    const session_id = String(raw.data.session_id || '').trim()
    const reply = String(raw.data.reply || '').trim()
    if (!session_id || !reply) {
      return { ok: false, message: 'Agent 响应不完整' }
    }
    return {
      ok: true,
      session_id,
      reply,
      tool_names_called: Array.isArray(raw.data.tool_names_called)
        ? raw.data.tool_names_called.map(String)
        : undefined,
    }
  } catch (e) {
    const err = e as Error
    return {
      ok: false,
      message: err?.message || '无法连接控制面 Agent 代理',
    }
  }
}
