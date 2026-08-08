/**
 * 托盘图标与菜单
 * - 未登录时：打开登录窗口、退出
 * - 已登录时：打开主窗口、隐藏悬浮球、退出
 * - 点击托盘图标：打开主窗口或登录窗口
 * - 右键托盘图标：打开托盘菜单
 */
import { app, Menu, nativeImage, Tray } from 'electron'
import { APP_CONFIG } from '../config/default'
import { loadTrayIcon } from './utils/app-icon'
import { IPC_CHANNELS } from '@shared/types/ipc'
import { createChatWindow, getChatWindow } from './windows/chat'
import { createLoginWindow, getLoginWindow } from './windows/login'
import { getOrbVisible, toggleOrbVisible } from './state/orb-visibility'
import { formatTrayRestartLabel } from '@shared/release/desktop-release'
import {
  checkForUpdatesManual,
  getPendingUpdate,
  isAutoUpdateEnabled,
  quitAndInstallUpdate,
} from './services/app/app-updater'

let appTray: Tray | null = null

// 构建托盘菜单(未登录时)
function buildContextMenu(): Menu {
  const loggedIn = !!globalThis.userToken?.trim()
  const chat = getChatWindow()
  const mainReady = chat && !chat.isDestroyed()

  // 自动更新菜单项（仅 packaged + win32 才注入；未登录/未就绪场景下也展示，便于运维侧手动检查）
  const updateItems: Electron.MenuItemConstructorOptions[] = []
  if (isAutoUpdateEnabled()) {
    const pending = getPendingUpdate()
    if (pending) {
      updateItems.push({
        label: formatTrayRestartLabel(pending.version),
        click: () => {
          quitAndInstallUpdate()
        },
      })
    } else {
      updateItems.push({
        label: '检查更新',
        click: () => {
          checkForUpdatesManual()
        },
      })
    }
    updateItems.push({ type: 'separator' })
  }

  if (!loggedIn || !mainReady) {
    return Menu.buildFromTemplate([
      { label: APP_CONFIG.displayName || APP_CONFIG.name, enabled: false },
      { type: 'separator' },
      {
        label: '打开登录窗口',
        click: () => {
          createLoginWindow()
        },
      },
      { type: 'separator' },
      ...updateItems,
      {
        label: '退出',
        click: () => app.quit(),
      },
    ])
  }

  // 构建托盘菜单(已登录时)
  const orbOn = getOrbVisible()
  return Menu.buildFromTemplate([
    { label: APP_CONFIG.displayName || APP_CONFIG.name, enabled: false },
    { type: 'separator' },
    {
      label: '打开主窗口',
      click: () => {
        const w = getChatWindow()
        if (w && !w.isDestroyed()) {
          w.show()
          w.focus()
        } else {
          createChatWindow()
        }
      },
    },
    {
      label: orbOn ? '隐藏悬浮球' : '显示悬浮球',
      click: () => {
        finishOrbToggle(toggleOrbVisible())
      },
    },
    { type: 'separator' },
    ...updateItems,
    {
      label: '退出',
      click: () => app.quit(),
    },
  ])
}

// 同步托盘菜单
export function syncTrayContextMenu(): void {
  if (!appTray) return
  appTray.setContextMenu(buildContextMenu())
}

// 刷新托盘菜单并通知主窗口悬浮球显隐（与 IPC 切换共用） 
export function finishOrbToggle(nextVisible: boolean): void {
  syncTrayContextMenu()
  const w = getChatWindow()
  if (w && !w.isDestroyed()) {
    w.webContents.send(IPC_CHANNELS.ORB_VISIBILITY_CHANGED, nextVisible)
  }
}

// 创建托盘图标
export function createAppTray(): void {
  if (appTray) return

  const image = loadTrayIcon()
  if (image.isEmpty()) {
    console.warn('[tray] icon empty; check assets/tray.ico exists and is packaged under dist/tray.ico')
  }
  appTray = new Tray(image.isEmpty() ? nativeImage.createEmpty() : image)
  appTray.setToolTip(APP_CONFIG.displayName || APP_CONFIG.name)
  syncTrayContextMenu()

  appTray.on('click', () => {
    const loggedIn = !!globalThis.userToken?.trim()
    const w = getChatWindow()
    if (loggedIn && w && !w.isDestroyed()) {
      if (w.isVisible()) w.focus()
      else {
        w.show()
        w.focus()
      }
      return
    }
    const login = getLoginWindow()
    if (login && !login.isDestroyed()) {
      login.show()
      login.focus()
      return
    }
    createLoginWindow()
  })
}
