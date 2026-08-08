/**
 * 悬浮球相关 IPC（与 preload/orb 频道一致）：窗口几何、托盘显隐、工作台、登录等。
 *
 * 登录：实现见 `services/desk-auth` + `ticket-login`；`auth:*` 与遗留 `orb:*` 频道均指向同一逻辑。
 */
import { app, BrowserWindow, dialog, ipcMain, screen, shell } from 'electron'
import { IPC_CHANNELS } from '@shared/types/ipc'
import { getOrbVisible, toggleOrbVisible } from '../state/orb-visibility'
import { startTicketLoginFlow } from '../services/auth/ticket-login'
import { fetchUserProfile, logoutDeskSession } from '../services/auth/desk-auth'
import { clampWindowBoundsToWorkUnion } from '../utils/display-bounds'
import { finishOrbToggle, syncTrayContextMenu } from '../tray'
import { getChatWindow } from '../windows/chat'
import { getOrbWindow } from '../windows/orb'
import {
  createOrbWorkbenchWindow,
  getOrbWorkbenchWindow,
} from '../windows/orb-workbench'
import {
  setOrbHoverInteractionLock,
  setOrbMenuExpanded,
} from '../services/app/orb-hover-tracker'
import {
  getWorkbenchPreferredWidth,
  setWorkbenchPreferredWidth,
} from '../state/workbench-width'

/** 工作台打开时，球窗与面板水平间距（球在面板靠屏缘外侧，不压住内容） */
const ORB_BALL_PANEL_GAP = 10

function orbWin() {
  return getOrbWindow()
}

function wbWin() {
  return getOrbWorkbenchWindow()
}

/** 根据 IPC 发送方判断操作球窗口还是 workbench 窗口 */
function winForSender(sender: Electron.WebContents): BrowserWindow | null {
  const orb = orbWin()
  if (orb && !orb.isDestroyed() && orb.webContents.id === sender.id) return orb
  const wb = wbWin()
  if (wb && !wb.isDestroyed() && wb.webContents.id === sender.id) return wb
  return orb
}

function workAreaForBounds(b: Electron.Rectangle): Electron.Rectangle {
  const display = screen.getDisplayMatching(b)
  return display?.workArea ?? screen.getPrimaryDisplay().workArea
}

/** 在悬浮球当前位置旁打开工作台（不移动球窗） */
function positionWorkbenchNearBall(ball: Electron.Rectangle): Electron.Rectangle {
  const existing = wbWin()
  const cardW =
    existing && !existing.isDestroyed()
      ? existing.getBounds().width
      : getWorkbenchPreferredWidth()
  const wa = workAreaForBounds(ball)
  let x = ball.x - cardW - ORB_BALL_PANEL_GAP
  if (x < wa.x) {
    x = ball.x + ball.width + ORB_BALL_PANEL_GAP
  } else if (x + cardW > wa.x + wa.width) {
    x = ball.x - cardW - ORB_BALL_PANEL_GAP
  }
  x = Math.min(Math.max(x, wa.x), wa.x + wa.width - Math.min(cardW, wa.width))
  return clampWindowBoundsToWorkUnion({
    x: Math.round(x),
    y: wa.y,
    width: Math.min(cardW, wa.width),
    height: wa.height,
  })
}

function raiseOrbAboveWorkbench(): void {
  const ball = orbWin()
  const wb = wbWin()
  if (!ball || ball.isDestroyed()) return
  ball.setAlwaysOnTop(true, 'screen-saver')
  if (wb && !wb.isDestroyed()) {
    wb.setAlwaysOnTop(true, 'floating')
  }
}

function restoreOrbWindowLevel(): void {
  const ball = orbWin()
  const wb = wbWin()
  if (ball && !ball.isDestroyed()) ball.setAlwaysOnTop(true, 'floating')
  if (wb && !wb.isDestroyed()) wb.setAlwaysOnTop(true, 'floating')
}

function notifyChatOrbVisibility(visible: boolean): void {
  const chat = getChatWindow()
  if (chat && !chat.isDestroyed()) {
    chat.webContents.send(IPC_CHANNELS.ORB_VISIBILITY_CHANGED, visible)
  }
}

/** 注册主窗口 / 托盘使用的悬浮球显隐 IPC */
export function registerOrbVisibilityIpc(): void {
  ipcMain.handle(IPC_CHANNELS.ORB_GET_VISIBLE, () => getOrbVisible())

  ipcMain.handle(IPC_CHANNELS.ORB_TOGGLE, () => {
    const next = toggleOrbVisible()
    finishOrbToggle(next)
    return next
  })
}

/** 悬浮球 BrowserWindow 内使用的 IPC（与 ai-win 风格 channel 名一致） */
export function registerOrbWindowIpc(): void {
  ipcMain.handle('orb:set-mouse-forward', (e, forward: boolean) => {
    const win = winForSender(e.sender)
    if (!win || win.isDestroyed()) return { ok: false }
    win.setIgnoreMouseEvents(!!forward, { forward: true })
    return { ok: true }
  })

  ipcMain.handle('orb:set-interaction-lock', (_e, locked: boolean) => {
    setOrbHoverInteractionLock(!!locked)
    return { ok: true }
  })

  ipcMain.handle('orb:set-menu-expanded', (_e, expanded: boolean) => {
    setOrbMenuExpanded(!!expanded)
    return { ok: true }
  })

  ipcMain.handle('get-window-bounds', (e) => {
    const win = winForSender(e.sender)
    if (!win || win.isDestroyed()) return null
    return win.getBounds()
  })

  ipcMain.handle('orb:get-work-area', (e) => {
    const win = winForSender(e.sender)
    if (!win || win.isDestroyed()) return null
    const b = win.getBounds()
    return workAreaForBounds(b)
  })

  ipcMain.handle('set-window-bounds', (e, bounds: Electron.Rectangle) => {
    const win = winForSender(e.sender)
    if (!win || !bounds) return
    const raw = {
      x: Math.round(bounds.x),
      y: Math.round(bounds.y),
      width: Math.round(bounds.width),
      height: Math.round(bounds.height),
    }
    win.setBounds(clampWindowBoundsToWorkUnion(raw))
  })

  /** 拖拽中高频更新位置：须用 setBounds 锁定宽高（Windows 无边框窗 setPosition 会漂移变宽） */
  ipcMain.on('orb:move-window', (e, payload: { x?: number; y?: number; width?: number; height?: number }) => {
    const win = winForSender(e.sender)
    if (!win || win.isDestroyed() || !payload) return
    const b = win.getBounds()
    const x = Math.round(typeof payload.x === 'number' ? payload.x : b.x)
    const y = Math.round(typeof payload.y === 'number' ? payload.y : b.y)
    const width = typeof payload.width === 'number' ? Math.round(payload.width) : b.width
    const height = typeof payload.height === 'number' ? Math.round(payload.height) : b.height
    win.setBounds({ x, y, width, height })
  })

  ipcMain.handle('set-window-opacity', (e, alpha: number) => {
    const win = winForSender(e.sender)
    if (!win) return
    const a = typeof alpha === 'number' && Number.isFinite(alpha) ? alpha : 1
    win.setOpacity(Math.min(1, Math.max(0.2, a)))
  })

  ipcMain.handle('clamp-window-to-display', (e) => {
    const win = winForSender(e.sender)
    if (!win || win.isDestroyed()) return { ok: false }
    const b = win.getBounds()
    const clamped = clampWindowBoundsToWorkUnion(b)
    if (clamped.x !== b.x || clamped.y !== b.y) {
      win.setPosition(clamped.x, clamped.y)
    }
    return { ok: true, x: clamped.x, y: clamped.y }
  })

  ipcMain.handle('orb:set-workbench-width-pref', (_e, width: number) => {
    const w = setWorkbenchPreferredWidth(width)
    const wb = wbWin()
    if (wb && !wb.isDestroyed() && !wb.isVisible()) {
      const b = wb.getBounds()
      if (Math.abs(b.width - w) > 1) {
        wb.setBounds({ ...b, width: w })
      }
    }
    return { ok: true, width: w }
  })

  /** 拖拽拉宽：单向 IPC，松手后再 clamp 位置 */
  ipcMain.on('orb:resize-window', (e, payload: { x?: number; y?: number; width?: number; height?: number }) => {
    const win = winForSender(e.sender)
    if (!win || win.isDestroyed() || !payload) return
    const b = win.getBounds()
    const next = {
      x: Math.round(typeof payload.x === 'number' ? payload.x : b.x),
      y: Math.round(typeof payload.y === 'number' ? payload.y : b.y),
      width: Math.round(typeof payload.width === 'number' ? payload.width : b.width),
      height: Math.round(typeof payload.height === 'number' ? payload.height : b.height),
    }
    win.setBounds(next)
  })

  ipcMain.handle('orb:toggle-workbench', () => {
    const ball = orbWin()
    if (!ball || ball.isDestroyed()) return { ok: false, visible: false }
    let wb = wbWin()
    if (!wb) wb = createOrbWorkbenchWindow()
    if (wb.isVisible()) {
      wb.hide()
      restoreOrbWindowLevel()
      if (!ball.webContents.isDestroyed()) {
        ball.webContents.send('orb:workbench-visibility', { visible: false })
      }
      return { ok: true, visible: false }
    }
    const ballBounds = ball.getBounds()
    const wbBounds = positionWorkbenchNearBall(ballBounds)
    wb.setBounds(wbBounds)
    setOrbMenuExpanded(false)
    wb.show()
    wb.focus()
    raiseOrbAboveWorkbench()
    if (!ball.webContents.isDestroyed()) {
      ball.webContents.send('orb:workbench-visibility', { visible: true })
    }
    return { ok: true, visible: true }
  })

  ipcMain.handle('orb:is-workbench-visible', () => {
    const wb = wbWin()
    return { ok: true, visible: !!(wb && !wb.isDestroyed() && wb.isVisible()) }
  })

  ipcMain.handle('orb:hide', () => {
    const win = orbWin()
    win?.hide()
    wbWin()?.hide()
    syncTrayContextMenu()
    notifyChatOrbVisibility(false)
    return { ok: true }
  })

  ipcMain.handle('orb:open-external', async (_e, url: string) => {
    const u = typeof url === 'string' ? url.trim() : ''
    if (!u.startsWith('http://') && !u.startsWith('https://')) {
      return { ok: false, message: '仅允许 http(s) 链接' }
    }
    try {
      await shell.openExternal(u)
      return { ok: true }
    } catch (e) {
      const err = e as Error
      return { ok: false, message: err?.message || String(e) }
    }
  })

  /** go-admin Ticket：create → 浏览器 auth → 轮询 poll，成功则 services/auth-session.setAuthToken */
  ipcMain.handle('orb:start-ticket-login', () => startTicketLoginFlow())

  /** 与 `auth:get-user` 同源；保留 orb 频道名供旧脚本兼容 */
  ipcMain.handle('orb:fetch-user-profile', () => fetchUserProfile())

  ipcMain.handle('orb:logout', () => {
    logoutDeskSession()
    return { ok: true }
  })

  ipcMain.handle('orb:confirm-quit', async () => {
    const win = orbWin()
    const opts = {
      type: 'question' as const,
      buttons: ['取消', '退出'],
      defaultId: 0,
      cancelId: 0,
      noLink: true,
      title: '退出',
      message: '确定要退出程序吗？',
    }
    const { response } =
      win && !win.isDestroyed()
        ? await dialog.showMessageBox(win, opts)
        : await dialog.showMessageBox(opts)
    if (response === 1) app.quit()
    return { ok: true, quit: response === 1 }
  })

  ipcMain.handle('quit-app', () => {
    app.quit()
  })
}

export function registerOrbIpc(): void {
  registerOrbWindowIpc()
  registerOrbVisibilityIpc()
}
