/**
 * 悬浮球窗口
 * - 创建：创建窗口并加载悬浮球界面
 * - 关闭：关闭窗口并释放引用
 * - 获取：获取窗口引用
 * - IPC 注册见 main/ipc/orb.ipc.ts；此处仅负责 BrowserWindow 生命周期。
 */
import { BrowserWindow, screen } from 'electron'
import { join } from 'path'
import { APP_CONFIG, orb, orbLayout, PRODUCT_BRAND } from '../../config/default'
import { onAuthWindowDidFinishLoad } from '../services/auth/auth-session'
import { clampWindowBoundsToWorkUnion } from '../utils/display-bounds'
import { context } from '../context'
import { isDevRuntime } from '../utils/devtools'
import {
  createOrbWorkbenchWindow,
  destroyOrbWorkbenchWindow,
  getOrbWorkbenchWindow,
} from './orb-workbench'
import { startOrbHoverTracker, stopOrbHoverTracker } from '../services/app/orb-hover-tracker'

/** 与 renderer/orb CSS 一致，仅用于 BrowserWindow 初始 bounds */
function getInitialOrbBounds(): Electron.Rectangle {
  const width = orbLayout.stageW
  const height = orbLayout.stageH
  const wa = screen.getPrimaryDisplay().workArea
  const x = wa.x + wa.width - width
  const y = wa.y + Math.round((wa.height - height) / 2)
  return clampWindowBoundsToWorkUnion({
    x,
    y,
    width,
    height,
  })
}

/**
 * 悬浮球 DevTools：config orb.debug；环境变量 ORB_DEVTOOLS=1/0 可覆盖。
 */
function shouldOpenOrbDevTools(): boolean {
  const env = process.env.ORB_DEVTOOLS
  if (env === '0') return false
  if (env === '1') return true
  if (isDevRuntime()) return true
  return orb.debug.openDevTools === true
}

function attachOrbWindowDiagnostics(win: BrowserWindow): void {
  const wc = win.webContents
  if (shouldOpenOrbDevTools()) {
    wc.openDevTools({ mode: 'detach' })
  }
  if (orb.debug.logWebContentsErrors !== false) {
    wc.on('preload-error', (_event, preloadPath, error) => {
      console.error('[orb] preload-error', preloadPath, error)
    })
    wc.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
      console.error('[orb] did-fail-load', errorCode, errorDescription, validatedURL)
    })
    wc.on('render-process-gone', (_event, details) => {
      console.error('[orb] render-process-gone', details)
    })
  }
}

export function createOrbWindow(): BrowserWindow {
  const existing = context.orbWindow
  if (existing && !existing.isDestroyed()) {
    existing.show()
    existing.focus()
    return existing
  }

  const initial = getInitialOrbBounds()
  const win = new BrowserWindow({
    width: initial.width,
    height: initial.height,
    x: initial.x,
    y: initial.y,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    hasShadow: false,
    roundedCorners: false,
    title: PRODUCT_BRAND.displayName,
    webPreferences: {
      preload: join(__dirname, '../preload/orb.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false,
      /** 大体积 Lottie 在后台窗体中解析会被节流，导致 DOMLoaded 永不触发 */
      backgroundThrottling: false,
    },
  })

  context.orbWindow = win
  attachOrbWindowDiagnostics(win)

  win.setMenuBarVisibility(false)
  win.setOpacity(1)
  win.webContents.once('did-finish-load', () => {
    onAuthWindowDidFinishLoad(win)
    startOrbHoverTracker(win)
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    const devBase = process.env.VITE_DEV_SERVER_URL.replace(/\/$/, '')
    win.loadURL(`${devBase}/orb.html`)
  } else {
    win.loadFile(join(__dirname, '../orb.html'))
  }

  win.on('closed', () => {
    stopOrbHoverTracker()
    context.orbWindow = null
    destroyOrbWorkbenchWindow()
  })

  createOrbWorkbenchWindow()

  return win
}

export { getOrbWorkbenchWindow } from './orb-workbench'

export function getOrbWindow(): BrowserWindow | null {
  return context.orbWindow
}

export function destroyOrbWindow(): void {
  destroyOrbWorkbenchWindow()
  const w = context.orbWindow
  if (w && !w.isDestroyed()) {
    w.close()
  }
  context.orbWindow = null
}
