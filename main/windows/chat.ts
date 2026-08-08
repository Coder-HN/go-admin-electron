/**
 * 对话窗口
 * - 创建：创建窗口并加载主界面
 * - 关闭：关闭窗口并释放引用
 * - 获取：获取窗口引用
 */
import { BrowserWindow } from 'electron'
import { join } from 'path'
import { WINDOW_CONFIG } from '../../config/default'
import { onAuthWindowDidFinishLoad } from '../services/auth/auth-session'
import { scheduleBringWindowToForeground } from '../utils/window-focus'
import { attachWindowIconGuard, loadAppIcon } from '../utils/app-icon'
import { shouldOpenDevTools } from '../utils/devtools'

export type CreateChatWindowOptions = {
  // Ticket 登录完成后显示时，尽量从浏览器抢回焦点
  stealFocusWhenShown?: boolean
}

let chatWindow: BrowserWindow | null = null

export function createChatWindow(opts?: CreateChatWindowOptions): BrowserWindow {
  // 创建窗口并加载主界面
  chatWindow = new BrowserWindow({
    width: WINDOW_CONFIG.width,
    height: WINDOW_CONFIG.height,
    minWidth: WINDOW_CONFIG.minWidth,
    minHeight: WINDOW_CONFIG.minHeight,
    show: false,
    icon: loadAppIcon(),
    frame: false,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#f5f5f5',
      symbolColor: '#444444',
      height: 38,
    },
    backgroundColor: '#f5f5f5',
    webPreferences: {
      preload: join(__dirname, '../preload/chat.js'),
      contextIsolation: true,
      nodeIntegration: false,
      // 工作台缩略图使用 file:// 绝对路径预览（与悬浮球 orb 窗口一致） 
      webSecurity: false,
    },
  })

  attachWindowIconGuard(chatWindow)

  if (shouldOpenDevTools(true)) {
    chatWindow.webContents.openDevTools({ mode: 'detach' })
  }

  if (process.env.VITE_DEV_SERVER_URL) {
    const base = process.env.VITE_DEV_SERVER_URL.replace(/\/$/, '')
    chatWindow.loadURL(`${base}/index.html`)
  } else {
    chatWindow.loadFile(join(__dirname, '../index.html'))
  }

  chatWindow.once('ready-to-show', () => {
    if (!chatWindow || chatWindow.isDestroyed()) return
    chatWindow.show()
    if (opts?.stealFocusWhenShown) {
      scheduleBringWindowToForeground(chatWindow)
    }
  })

  chatWindow.webContents.once('did-finish-load', () => {
    if (chatWindow && !chatWindow.isDestroyed()) {
      onAuthWindowDidFinishLoad(chatWindow)
    }
  })

  chatWindow.on('closed', () => {
    chatWindow = null
  })

  return chatWindow
}

export function destroyChatWindow(): void {
  if (chatWindow && !chatWindow.isDestroyed()) {
    chatWindow.close()
  }
  chatWindow = null
}

export function getChatWindow(): BrowserWindow | null {
  return chatWindow
}
