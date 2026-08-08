/**
 * Electron 自动更新（electron-updater + NSIS generic feed）。
 */
import { app } from 'electron'
import { autoUpdater } from 'electron-updater'
import fs from 'fs'
import path from 'path'
import { UPDATE_CONFIG } from '../../../config/default'
import { isVersionNewer } from '@shared/release/desktop-release'
import {
  IPC_CHANNELS,
  type AppUpdateProgressPayload,
  type AppUpdateStatusPayload,
  type PendingUpdateInfo,
} from '@shared/types/ipc'
import { beginQuittingForUpdate, resetQuittingForUpdate } from '../../state/app-quit'
import { destroyChatWindow } from '../../windows/chat'
import { destroyLoginWindow } from '../../windows/login'
import { destroyOrbWindow } from '../../windows/orb'
import { getChatWindow } from '../../windows/chat'

export type { PendingUpdateInfo }

type UpdateCheckTrigger = 'auto' | 'manual'

let initialized = false
let pendingUpdate: PendingUpdateInfo | null = null
let discoveredUpdate: PendingUpdateInfo | null = null
let checking = false
let recheckTimer: ReturnType<typeof setTimeout> | null = null
let lastCheckTrigger: UpdateCheckTrigger = 'manual'
let onPendingChangedCb: (() => void) | null = null

const FRIENDLY_UPDATE_ERROR = '暂时无法连接更新服务器，请稍后再试。'

export function onAppUpdatePendingChanged(cb: () => void): void {
  onPendingChangedCb = cb
}

function notifyPendingChanged(): void {
  onPendingChangedCb?.()
}

function bugLogFilePath(): string {
  const dir = app.isPackaged ? app.getPath('userData') : process.cwd()
  return path.join(dir, 'bug.log')
}

function appendBugLog(summary: string, detail?: string): void {
  const line = [new Date().toISOString(), 'update', lastCheckTrigger, summary, detail ?? ''].join('\t')
  try {
    const file = bugLogFilePath()
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.appendFileSync(file, `${line}\n`, 'utf8')
  } catch (err) {
    console.warn('[app-updater] appendBugLog failed:', err)
  }
}

export function isAutoUpdateEnabled(): boolean {
  return app.isPackaged && process.platform === 'win32'
}

function sendToChatWindow(channel: string, payload: unknown): void {
  const win = getChatWindow()
  if (!win || win.isDestroyed()) return
  try {
    win.webContents.send(channel, payload)
  } catch (err) {
    console.warn(`[app-updater] send ${channel} failed:`, err)
  }
}

function sendPendingToChatWindow(): void {
  if (!pendingUpdate) return
  sendToChatWindow(IPC_CHANNELS.APP_UPDATE_READY, pendingUpdate)
}

function sendDiscoveredToChatWindow(): void {
  if (!discoveredUpdate) return
  sendToChatWindow(IPC_CHANNELS.APP_UPDATE_FOUND, discoveredUpdate)
}

function sendUpdateOfferToChatWindow(): void {
  if (pendingUpdate) sendPendingToChatWindow()
  else if (discoveredUpdate) sendDiscoveredToChatWindow()
}

function sendUpdateStatusToChatWindow(payload: AppUpdateStatusPayload): void {
  sendToChatWindow(IPC_CHANNELS.APP_UPDATE_STATUS, payload)
}

function sendProgressToChatWindow(payload: AppUpdateProgressPayload): void {
  sendToChatWindow(IPC_CHANNELS.APP_UPDATE_PROGRESS, payload)
}

function offerFromUpdateInfo(info: { version?: string; releaseNotes?: string | null }): PendingUpdateInfo {
  const notes =
    typeof info.releaseNotes === 'string'
      ? info.releaseNotes
      : Array.isArray(info.releaseNotes)
        ? info.releaseNotes.map((n) => n.note).join('\n')
        : undefined
  return {
    kind: 'nsis',
    version: String(info.version ?? '').trim(),
    releaseNotes: notes?.trim() || undefined,
  }
}

function installLateBindHook(): void {
  app.on('browser-window-created', (_event, win) => {
    if (!pendingUpdate && !discoveredUpdate) return
    win.webContents.once('did-finish-load', () => {
      if (win.isDestroyed() || win !== getChatWindow()) return
      sendUpdateOfferToChatWindow()
    })
  })
}

export function getPendingUpdate(): PendingUpdateInfo | null {
  return pendingUpdate
}

export function getUpdateOffer(): PendingUpdateInfo | null {
  return pendingUpdate ?? discoveredUpdate
}

async function runManualUpdateCheck(): Promise<{ ok: boolean; message?: string }> {
  if (pendingUpdate) {
    sendPendingToChatWindow()
    const v = pendingUpdate.version
    return {
      ok: true,
      message: v ? `新版本 ${v} 已下载，可立即安装。` : '新版本已下载，可立即安装。',
    }
  }
  if (discoveredUpdate) {
    const v = discoveredUpdate.version?.trim()
    if (checking) {
      return { ok: true, message: v ? `正在下载新版本 ${v}…` : '正在下载更新…' }
    }
    sendDiscoveredToChatWindow()
    return { ok: true, message: v ? `发现新版本 ${v}` : '发现新版本' }
  }
  if (checking) {
    return { ok: true, message: '正在检查更新，请稍候…' }
  }
  try {
    checking = true
    lastCheckTrigger = 'manual'
    const result = await autoUpdater.checkForUpdates()
    checking = false
    const info = result?.updateInfo
    const latest = info?.version?.trim()
    const current = app.getVersion()
    if (!latest || !isVersionNewer(latest, current)) {
      sendUpdateStatusToChatWindow({ phase: 'not-available' })
      return { ok: true, message: '当前已是最新版本。' }
    }
    discoveredUpdate = offerFromUpdateInfo(info!)
    sendDiscoveredToChatWindow()
    notifyPendingChanged()
    return { ok: true, message: `发现新版本 ${latest}` }
  } catch (err) {
    checking = false
    appendBugLog('nsis_check_failed', (err as Error)?.message ?? String(err))
    sendUpdateStatusToChatWindow({ phase: 'error', message: FRIENDLY_UPDATE_ERROR })
    return { ok: false, message: FRIENDLY_UPDATE_ERROR }
  }
}

async function runAutoUpdateCheck(): Promise<void> {
  if (!isAutoUpdateEnabled() || checking || pendingUpdate || discoveredUpdate) return
  try {
    checking = true
    lastCheckTrigger = 'auto'
    const result = await autoUpdater.checkForUpdates()
    const info = result?.updateInfo
    const latest = info?.version?.trim()
    const current = app.getVersion()
    if (latest && isVersionNewer(latest, current)) {
      void autoUpdater.downloadUpdate()
    }
  } catch (err) {
    appendBugLog('nsis_auto_check_failed', (err as Error)?.message ?? String(err))
  } finally {
    checking = false
  }
}

export function checkForUpdatesManual(): Promise<{ ok: boolean; message?: string }> {
  if (!isAutoUpdateEnabled()) {
    return Promise.resolve({ ok: false, message: '当前环境不支持自动更新' })
  }
  return runManualUpdateCheck()
}

function closeWindowsForUpdateInstall(): void {
  beginQuittingForUpdate()
  destroyOrbWindow()
  destroyChatWindow()
  destroyLoginWindow()
}

export function quitAndInstallUpdate(): { ok: boolean; message?: string } {
  if (!pendingUpdate) {
    return { ok: false, message: '没有可安装的更新' }
  }
  try {
    closeWindowsForUpdateInstall()
    // quitAndInstall 内部：spawn Setup.exe（/S --updated）→ 再 app.quit；须避免 window-all-closed 抢先退出
    autoUpdater.quitAndInstall(true, true)
    return { ok: true }
  } catch (err) {
    resetQuittingForUpdate()
    appendBugLog('nsis_quit_install_failed', (err as Error)?.message ?? String(err))
    return { ok: false, message: (err as Error)?.message ?? '安装失败' }
  }
}

export async function startUpdateDownload(): Promise<{ ok: boolean; message?: string }> {
  if (pendingUpdate) return { ok: true, message: '更新包已下载' }
  if (!discoveredUpdate) return { ok: false, message: '没有可下载的更新' }
  if (checking) return { ok: false, message: '正在下载更新，请稍候…' }
  try {
    checking = true
    sendUpdateStatusToChatWindow({ phase: 'downloading' })
    await autoUpdater.downloadUpdate()
    return { ok: true }
  } catch (err) {
    checking = false
    const msg = (err as Error)?.message ?? FRIENDLY_UPDATE_ERROR
    sendUpdateStatusToChatWindow({ phase: 'error', message: FRIENDLY_UPDATE_ERROR })
    return { ok: false, message: msg }
  }
}

export function installPendingUpdate(): { ok: boolean; message?: string } {
  return quitAndInstallUpdate()
}

export function initAppUpdater(): void {
  if (initialized) return
  if (!isAutoUpdateEnabled()) {
    initialized = true
    return
  }

  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = false
  autoUpdater.disableWebInstaller = true
  autoUpdater.setFeedURL({
    provider: 'generic',
    url: UPDATE_CONFIG.nsisFeedUrl.replace(/\/$/, ''),
  })

  autoUpdater.on('update-available', (info) => {
    const offer = offerFromUpdateInfo(info)
    if (!isVersionNewer(offer.version, app.getVersion())) return
    if (lastCheckTrigger === 'manual') {
      discoveredUpdate = offer
      sendDiscoveredToChatWindow()
      notifyPendingChanged()
      return
    }
    sendUpdateStatusToChatWindow({ phase: 'downloading' })
  })

  autoUpdater.on('update-not-available', () => {
    checking = false
    if (lastCheckTrigger === 'manual' && !discoveredUpdate && !pendingUpdate) {
      sendUpdateStatusToChatWindow({ phase: 'not-available' })
    }
  })

  autoUpdater.on('download-progress', (p) => {
    sendProgressToChatWindow({
      percent: Math.round(p.percent),
      transferred: p.transferred,
      total: p.total,
    })
  })

  autoUpdater.on('update-downloaded', (info) => {
    checking = false
    discoveredUpdate = null
    pendingUpdate = {
      ...offerFromUpdateInfo(info),
      downloadedAt: Date.now(),
    }
    sendProgressToChatWindow({ percent: 100 })
    sendPendingToChatWindow()
    notifyPendingChanged()
  })

  autoUpdater.on('error', (err) => {
    checking = false
    appendBugLog('nsis_error', err?.message ?? String(err))
    if (lastCheckTrigger === 'manual') {
      sendUpdateStatusToChatWindow({ phase: 'error', message: FRIENDLY_UPDATE_ERROR })
    }
  })

  installLateBindHook()
  initialized = true
}

export function scheduleAutoUpdateCheck(): void {
  if (!isAutoUpdateEnabled() || !initialized) return
  setTimeout(() => {
    void runAutoUpdateCheck()
    if (recheckTimer) clearTimeout(recheckTimer)
    recheckTimer = setTimeout(() => {
      void runAutoUpdateCheck()
    }, UPDATE_CONFIG.recheckIntervalMs)
  }, UPDATE_CONFIG.checkDelayMs)
}

export function resetAppUpdaterForTest(): void {
  initialized = false
  pendingUpdate = null
  discoveredUpdate = null
  checking = false
  onPendingChangedCb = null
  if (recheckTimer) clearTimeout(recheckTimer)
  recheckTimer = null
}
