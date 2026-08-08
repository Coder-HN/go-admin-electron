/**
 * 主进程登录会话：token 内存与落盘（app-settings）、向各认证窗口广播 login-success / login-logout。
 * desk-auth / ticket-login 仅产出或清空 token；广播与持久化由本模块统一处理。
 */
import { app, BrowserWindow, type WebContents } from 'electron'
import { authTokenPersistDays } from '../../../config/default'
import { loadAppSettings, saveAppSettings } from '../app/app-settings'

const AUTH_TOKEN_PERSIST_MS = authTokenPersistDays * 24 * 60 * 60 * 1000

function isStoredAuthExpired(savedAt: number | null): boolean {
  if (savedAt == null || !Number.isFinite(savedAt) || savedAt <= 0) return true
  return Date.now() - savedAt > AUTH_TOKEN_PERSIST_MS
}

function discardExpiredStoredAuth(reason: string): void {
  console.info(`[auth] 本地自动登录已过期（${authTokenPersistDays} 天），${reason}`)
  clearAuth()
}

/** 轮询已成功但某窗口仍在加载时暂存，待 did-finish-load 后由 tryFlushPending 下发 */
let pendingToken: string | null = null

/**
 * 由 `main/index.ts` 在 app ready 后注入，返回当前需要接收登录事件的 BrowserWindow。
 * 不直接 import `windows/*`，避免与窗口模块循环依赖。
 */
let getAuthWindows: (() => (BrowserWindow | null)[]) | null = null

/** 须在 app ready 后、创建窗口前注册，避免 auth-session 依赖 windows 造成循环引用 */
export function registerAuthWindowProviders(fn: () => (BrowserWindow | null)[]): void {
  getAuthWindows = fn
}

function authWindows(): BrowserWindow[] {
  if (!getAuthWindows) return []
  return getAuthWindows().filter((w): w is BrowserWindow => !!w && !w.isDestroyed())
}

function sendLoginSuccess(wc: WebContents, token: string): void {
  if (!wc.isDestroyed()) wc.send('login-success', token)
}

function sendLoginLogout(wc: WebContents): void {
  if (!wc.isDestroyed()) wc.send('login-logout')
}

/**
 * 将 pendingToken 推送到所有已就绪的认证相关窗口；若仍有窗口在 loading 则保留 pending。
 * 对应 ai-win 中 pushToRenderer 的「窗口未就绪则挂起」语义（本仓库为多窗口版）。
 */
function tryFlushPending(): void {
  if (!pendingToken) return
  const token = pendingToken
  const wins = authWindows()
  if (wins.length === 0) return

  let anyLoading = false
  for (const w of wins) {
    if (w.webContents.isLoading()) {
      anyLoading = true
      continue
    }
    sendLoginSuccess(w.webContents, token)
  }
  if (!anyLoading) pendingToken = null
}

/**
 * 登录成功：写入 globalThis.userToken、落盘 app-settings.json、通知渲染进程（必要时挂起到首屏加载完成）。
 * Ticket 轮询拿到 JWT 后应调用本函数，而非直接改 global。
 *
 * @param token — 后端 pollTicket 返回的用户 JWT
 */
export function setAuthToken(token: string): void {
  const t = token.trim()
  if (!t) return
  globalThis.userToken = t
  try {
    saveAppSettings(app, { authToken: t, authTokenSavedAt: Date.now() })
  } catch (e) {
    console.warn('[auth] 保存 token 失败:', e instanceof Error ? e.message : e)
  }
  pendingToken = t
  tryFlushPending()
}

/** 退出登录：清空内存与磁盘 token，并向各窗口发送 login-logout */
export function clearAuth(): void {
  globalThis.userToken = undefined
  try {
    saveAppSettings(app, { authToken: null, authTokenSavedAt: null })
  } catch {
    /* ignore */
  }
  pendingToken = null
  for (const w of authWindows()) {
    sendLoginLogout(w.webContents)
  }
}

/** 冷启动：从 userData 恢复 authToken 到 global；超过 authTokenPersistDays 则清除 */
export function restoreStoredToken(): void {
  try {
    const s = loadAppSettings(app)
    const token = s.authToken?.trim()
    if (!token) return

    let savedAt = s.authTokenSavedAt
    if (savedAt == null) {
      savedAt = Date.now()
      saveAppSettings(app, { authTokenSavedAt: savedAt })
    }

    if (isStoredAuthExpired(savedAt)) {
      discardExpiredStoredAuth('冷启动')
      return
    }

    globalThis.userToken = token
  } catch (e) {
    console.warn('[auth] 读取本地 token 失败:', e instanceof Error ? e.message : e)
  }
}

/** 内存无 token 时从 app-settings 再读一次（避免渲染热更新后主进程丢 token） */
export function ensureDeskAuthToken(): string {
  const cur = typeof globalThis.userToken === 'string' ? globalThis.userToken.trim() : ''
  if (cur) return cur
  restoreStoredToken()
  return typeof globalThis.userToken === 'string' ? globalThis.userToken.trim() : ''
}

/**
 * 悬浮球 / 主窗口首屏 did-finish-load：
 * - 若有挂起 token：尝试刷到所有窗口；
 * - 若无挂起且磁盘已恢复 token：向**当前窗口**补发 login-success 以刷新 UI。
 *
 * 对应 ai-win `onOrbDidFinishLoad`（ai-win 仅单窗口 mainWindow）。
 */
export function onAuthWindowDidFinishLoad(win: BrowserWindow): void {
  if (!win || win.isDestroyed()) return
  if (pendingToken) {
    tryFlushPending()
    return
  }
  const token = globalThis.userToken?.trim()
  if (!token || win.webContents.isDestroyed()) return
  sendLoginSuccess(win.webContents, token)
}
