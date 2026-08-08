/**
 * Electron 主进程入口：单实例约束、IPC、托盘与各 BrowserWindow 生命周期。
 */
import { app, BrowserWindow, session } from 'electron'

import { APP_CONFIG } from '../config/default'
import { registerAuthWindowProviders, restoreStoredToken } from './services/auth/auth-session'
import {
  initAppUpdater,
  onAppUpdatePendingChanged,
  scheduleAutoUpdateCheck,
} from './services/app/app-updater'
import { getChatWindow } from './windows/chat'
import { createLoginWindow, getLoginWindow } from './windows/login'
import { getOrbWindow } from './windows/orb'
import { registerAppIpc } from './ipc'
import { isQuittingForUpdate } from './state/app-quit'
import { createAppTray, syncTrayContextMenu } from './tray'

// 供 auth-session 枚举「需要接收 login-success / login-logout」的窗口；避免 auth-session 直接 import windows 造成循环依赖
function currentAuthWindows(): BrowserWindow[] {
  return [getLoginWindow(), getChatWindow(), getOrbWindow()].filter(
    (w): w is BrowserWindow => !!w && !w.isDestroyed(),
  )
}

// 用户二次启动 exe 时：聚焦已有主窗口，否则聚焦登录窗口（与新开进程的二实例语义对齐） 
function focusExistingInstance(): void {
  const chat = getChatWindow()
  if (chat && !chat.isDestroyed()) {
    if (chat.isMinimized()) chat.restore()
    chat.focus()
    return
  }
  const login = getLoginWindow()
  if (login && !login.isDestroyed()) {
    login.focus()
  }
}

// app ready 后的初始化顺序敏感：token → 窗口提供者 → IPC → 托盘 → 首屏登录窗口 → 自动更新
function bootstrapMainProcess(): void {
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback, details) => {
    const mediaTypes = details.mediaTypes ?? []
    if (
      permission === 'media' &&
      (mediaTypes.includes('audio') || mediaTypes.length === 0)
    ) {
      callback(true)
      return
    }
    callback(false)
  })

  restoreStoredToken()
  registerAuthWindowProviders(currentAuthWindows)
  registerAppIpc()
  createAppTray()
  // 始终先打开登录窗口；若上一步已恢复 token，登录页内逻辑会跳转主界面
  createLoginWindow()
  // 自动更新置最后：仅 packaged + win32 生效；首启与 firstrun 由内部跳过
  initAppUpdater()
  onAppUpdatePendingChanged(() => syncTrayContextMenu())
  scheduleAutoUpdateCheck()
}

// Windows：任务栏图标与分组 ID（须在创建窗口前设置）
if (process.platform === 'win32') {
  app.setAppUserModelId(APP_CONFIG.appUserModelId)
}

// Windows：系统 Fluent 滚动条忽略 ::-webkit-scrollbar 宽度；关掉后用经典滚动条，自定义细滚动条 CSS 才生效
if (process.platform === 'win32') {
  app.commandLine.appendSwitch(
    'disable-features',
    'FluentOverlayScrollbar,FluentScrollbar,FluentOverlayScrollbars',
  )
}

const gotSingleInstanceLock = app.requestSingleInstanceLock()

if (!gotSingleInstanceLock) {
  app.quit()
} else {
  app.on('second-instance', focusExistingInstance)

  app.whenReady().then(bootstrapMainProcess)

  app.on('window-all-closed', () => {
    // 更新安装：关窗后须等 quitAndInstall spawn 安装包；此处提前 app.quit 会导致安装器起不来（点击安装无反应）
    if (process.platform !== 'darwin' && !isQuittingForUpdate()) {
      app.quit()
    }
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      // macOS：Dock 点击且无窗口时，与冷启动一致回到登录流程
      createLoginWindow()
    }
  })
}
