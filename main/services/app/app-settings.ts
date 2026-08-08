/**
 * 用户可写配置（存于本地 userData）。
 */
import type { App } from 'electron'
import fs from 'fs'
import path from 'path'

const DEFAULT = {
  wechatCaptureMode: 'auto' as 'auto' | 'manual',
  // 浏览器 OAuth / Ticket 完成后由主进程写入，见 services/auth-session.setAuthToken
  authToken: null as string | null,
  /** 写入 authToken 时的毫秒时间戳，用于本地过期判断 */
  authTokenSavedAt: null as number | null,
}

export type AppSettings = typeof DEFAULT

function settingsPath(app: App): string {
  return path.join(app.getPath('userData'), 'app-settings.json')
}

export function loadAppSettings(app: App): AppSettings {
  const p = settingsPath(app)
  try {
    const raw = fs.readFileSync(p, 'utf8')
    const j = JSON.parse(raw) as Record<string, unknown>
    const mode = j.wechatCaptureMode === 'manual' ? 'manual' : 'auto'
    const authToken =
      j.authToken != null && typeof j.authToken === 'string' && j.authToken.trim()
        ? j.authToken.trim()
        : null
    const rawSavedAt = j.authTokenSavedAt
    const authTokenSavedAt =
      typeof rawSavedAt === 'number' && Number.isFinite(rawSavedAt) && rawSavedAt > 0
        ? rawSavedAt
        : null
    return { ...DEFAULT, ...j, wechatCaptureMode: mode, authToken, authTokenSavedAt }
  } catch {
    return { ...DEFAULT }
  }
}

export function saveAppSettings(app: App, partial: Partial<AppSettings>): AppSettings {
  const cur = loadAppSettings(app)
  const next = { ...cur, ...partial }
  if (next.wechatCaptureMode !== 'manual') {
    next.wechatCaptureMode = 'auto'
  }
  fs.mkdirSync(path.dirname(settingsPath(app)), { recursive: true })
  fs.writeFileSync(settingsPath(app), JSON.stringify(next, null, 2), 'utf8')
  return next
}
