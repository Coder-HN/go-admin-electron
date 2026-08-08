/**
 * Ticket 登录（go-admin Ticket SSO）：
 * 创建 ticket → 系统浏览器打开授权页 → 轮询 poll 直至拿到业务 JWT。
 *
 * 契约对齐 go-admin-master `openspec/specs/ticket-sso`：
 * - create: GET/POST /api/v1/sso/ticket → data.ticket_id
 * - auth:   /api/v1/sso/ticket/auth?ticket_id=
 * - poll:   /api/v1/sso/ticket/poll?ticket_id= → success 时 data.token（一次性）
 *
 * @module main/services/auth/ticket-login
 */
import { shell } from 'electron'
import {
  loginPollIntervalMs,
  loginPollTimeoutMs,
  loginTicketCreateApi,
  loginTicketStatusApi,
  loginWebBaseUrl,
} from '../../../config/default'
import { setAuthToken } from './auth-session'
import { prefetchDeskOperatorProfile } from './desk-auth'

let ticketPollTimer: ReturnType<typeof setInterval> | null = null
let activeTicketPoll: { cancelled: boolean } | null = null

export function stopTicketLoginPoll(): void {
  if (activeTicketPoll) {
    activeTicketPoll.cancelled = true
    activeTicketPoll = null
  }
  if (ticketPollTimer !== null) {
    clearInterval(ticketPollTimer)
    ticketPollTimer = null
  }
}

function truncate(s: string, max: number): string {
  const t = s.replace(/\s+/g, ' ').trim()
  return t.length <= max ? t : `${t.slice(0, max)}…`
}

function responseLooksLikeHtml(body: string): boolean {
  const t = body.trimStart()
  return (
    t.startsWith('<!DOCTYPE') ||
    t.startsWith('<!doctype') ||
    t.startsWith('<html') ||
    t.startsWith('<HTML') ||
    (t.startsWith('<?xml') && /<html[\s>]/i.test(t))
  )
}

type GoAdminEnvelope = {
  code?: number
  msg?: string
  data?: {
    ticket_id?: string
    status?: string
    token?: string
  }
}

function parseEnvelope(rawText: string): GoAdminEnvelope {
  return JSON.parse(rawText) as GoAdminEnvelope
}

function isBizOk(j: GoAdminEnvelope): boolean {
  return Number(j.code) === 200
}

/**
 * 发起一次完整 Ticket 登录（幂等：会先 stop 上一轮轮询）。
 * @returns ok:true 表示已打开浏览器并开始轮询；token 到达后异步触发 setAuthToken
 */
export async function startTicketLoginFlow(): Promise<{ ok: boolean; message?: string }> {
  stopTicketLoginPoll()
  const createUrl = (loginTicketCreateApi || '').trim()
  const statusBase = (loginTicketStatusApi || '').trim()
  const webBase = (loginWebBaseUrl || '').trim()
  if (!createUrl || !statusBase || !webBase) {
    return {
      ok: false,
      message:
        '请在 config/default.ts 中配置 loginTicketCreateApi、loginTicketStatusApi、loginWebBaseUrl',
    }
  }

  let ticketId: string
  try {
    const res = await fetch(createUrl, {
      method: 'POST',
      headers: { Accept: 'application/json' },
    })
    const rawText = await res.text()

    if (rawText && responseLooksLikeHtml(rawText)) {
      return {
        ok: false,
        message:
          `创建 ticket 收到的是网页（HTTP ${res.status}），不是接口 JSON。` +
          `请确认 BASE_URL 指向 go-admin（如 http://localhost:8000），并可访问 ${createUrl}。` +
          ` 响应片段：${truncate(rawText, 140)}`,
      }
    }

    let j: GoAdminEnvelope = {}
    if (rawText) {
      try {
        j = parseEnvelope(rawText)
      } catch {
        return {
          ok: false,
          message:
            `创建 ticket 返回非 JSON（HTTP ${res.status}）。请确认 ${createUrl} 可达。` +
            ` 响应片段：${truncate(rawText, 160)}`,
        }
      }
    }

    ticketId =
      (j.data && typeof j.data.ticket_id === 'string' && j.data.ticket_id.trim()) || ''

    if (!isBizOk(j) || !ticketId) {
      const hint = (j && j.msg) || (!Number.isFinite(Number(j.code)) ? '响应中缺少 code 字段' : `code=${j.code}`)
      const httpNote = !res.ok ? ` HTTP ${res.status}` : ''
      return {
        ok: false,
        message: !ticketId && isBizOk(j)
          ? `创建 ticket 失败（响应中无 data.ticket_id）${httpNote}。${hint}`
          : `创建 ticket 失败${httpNote}：${hint}`,
      }
    }
  } catch (e) {
    const err = e as Error
    return {
      ok: false,
      message: `无法请求创建 ticket：${err?.message || String(e)}。请检查 go-admin 是否已启动、BASE_URL 是否正确。`,
    }
  }

  const sep = webBase.includes('?') ? '&' : '?'
  const openUrl = `${webBase}${sep}ticket_id=${encodeURIComponent(ticketId)}`
  try {
    await shell.openExternal(openUrl)
  } catch (e) {
    const err = e as Error
    return { ok: false, message: err?.message || String(e) }
  }

  const intervalMs = Math.max(500, Number(loginPollIntervalMs) || 2000)
  const timeoutMs = Math.max(5000, Number(loginPollTimeoutMs) || 120000)
  const deadline = Date.now() + timeoutMs
  const session = { cancelled: false }
  activeTicketPoll = session

  const tick = async () => {
    if (session.cancelled || activeTicketPoll !== session) {
      if (ticketPollTimer) clearInterval(ticketPollTimer)
      ticketPollTimer = null
      return
    }
    if (Date.now() > deadline) {
      stopTicketLoginPoll()
      return
    }
    try {
      const sepQ = statusBase.includes('?') ? '&' : '?'
      const u = `${statusBase}${sepQ}ticket_id=${encodeURIComponent(ticketId)}`
      const r = await fetch(u, { headers: { Accept: 'application/json' } })
      const rawText = await r.text()
      let body: GoAdminEnvelope = {}
      try {
        body = parseEnvelope(rawText || '{}')
      } catch {
        return
      }
      if (session.cancelled || activeTicketPoll !== session) return

      if (!isBizOk(body)) {
        // go-admin 业务失败仍可能继续（如短暂错误）；仅在明确终态时停止
        const stFail = body.data?.status
        if (stFail === 'expired' || stFail === 'rejected') {
          stopTicketLoginPoll()
        }
        return
      }

      const data =
        body.data && typeof body.data === 'object' && !Array.isArray(body.data)
          ? body.data
          : {}
      const st = data.status
      const tok = data.token
      if (st === 'expired' || st === 'rejected') {
        stopTicketLoginPoll()
        return
      }
      if (st === 'success' && tok && typeof tok === 'string' && tok.trim()) {
        stopTicketLoginPoll()
        setAuthToken(tok.trim())
        prefetchDeskOperatorProfile()
      }
    } catch {
      /* 网络抖动时继续轮询 */
    }
  }

  void tick()
  ticketPollTimer = setInterval(() => void tick(), intervalMs)
  return { ok: true }
}
