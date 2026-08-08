/**
 * 登录窗口
 * - 创建：创建窗口并加载登录界面
 * - 关闭：关闭窗口并释放引用
 * - 获取：获取窗口引用
 */
import { BrowserWindow, app } from 'electron'
import { join } from 'path'
import { APP_CONFIG, LOGIN_WINDOW_CONFIG } from '../../config/default'
import { onAuthWindowDidFinishLoad } from '../services/auth/auth-session'
import { getChatWindow } from './chat'
import { attachWindowIconGuard, loadAppIcon } from '../utils/app-icon'
import { shouldOpenDevTools } from '../utils/devtools'

let loginWindow: BrowserWindow | null = null

export function createLoginWindow(): BrowserWindow {
  const existing = loginWindow
  if (existing && !existing.isDestroyed()) {
    existing.show()
    existing.focus()
    return existing
  }

  const win = new BrowserWindow({
    width: LOGIN_WINDOW_CONFIG.width,
    height: LOGIN_WINDOW_CONFIG.height,
    minWidth: LOGIN_WINDOW_CONFIG.minWidth,
    minHeight: LOGIN_WINDOW_CONFIG.minHeight,
    center: true,
    show: false,
    frame: true,
    // 不显示最大化（Windows 上为灰色不可点）；保留最小化与关闭
    maximizable: false,
    minimizable: true,
    closable: true,
    title: APP_CONFIG.displayName || APP_CONFIG.name,
    icon: loadAppIcon(),
    backgroundColor: '#ffffff',
    webPreferences: {
      preload: join(__dirname, '../preload/login.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  win.removeMenu()
  attachWindowIconGuard(win)

  loginWindow = win

  if (shouldOpenDevTools(true)) {
    win.webContents.openDevTools({ mode: 'detach' })
  }

  if (process.env.VITE_DEV_SERVER_URL) {
    const base = process.env.VITE_DEV_SERVER_URL.replace(/\/$/, '')
    void win.loadURL(`${base}/login.html`)
  } else {
    void win.loadFile(join(__dirname, '../login.html'))
  }

  win.once('ready-to-show', () => {
    win.show()
  })

  win.webContents.once('did-finish-load', () => {
    if (win && !win.isDestroyed()) {
      onAuthWindowDidFinishLoad(win)
    }
  })

  win.on('closed', () => {
    loginWindow = null
    const token = globalThis.userToken?.trim()
    const chat = getChatWindow()
    const hasMain = chat && !chat.isDestroyed()
    if (!hasMain && !token) {
      app.quit()
    }
  })

  return win
}

export function getLoginWindow(): BrowserWindow | null {
  return loginWindow
}

export function destroyLoginWindow(): void {
  const w = loginWindow
  if (w && !w.isDestroyed()) {
    w.close()
  }
  loginWindow = null
}
