/**
 * 悬浮球 Workbench 独立窗口（与球窗口分离，由球 IPC 控制显隐与位置）
 */
import { BrowserWindow, screen } from 'electron'
import { join } from 'path'
import { APP_CONFIG, orb, PRODUCT_BRAND } from '../../config/default'
import { getWorkbenchPreferredWidth } from '../state/workbench-width'
import { onAuthWindowDidFinishLoad } from '../services/auth/auth-session'
import { clampWindowBoundsToWorkUnion } from '../utils/display-bounds'
import { context } from '../context'
import { isQuittingForUpdate } from '../state/app-quit'
import { isDevRuntime } from '../utils/devtools'

function getInitialWorkbenchBounds(): Electron.Rectangle {
  const cardW = getWorkbenchPreferredWidth()
  const wa = screen.getPrimaryDisplay().workArea
  const x = wa.x + wa.width - cardW
  return clampWindowBoundsToWorkUnion({
    x,
    y: wa.y,
    width: cardW,
    height: wa.height,
  })
}

function shouldOpenOrbDevTools(): boolean {
  const env = process.env.ORB_DEVTOOLS
  if (env === '0') return false
  if (env === '1') return true
  if (isDevRuntime()) return true
  return orb.debug.openDevTools === true
}

function attachWorkbenchDiagnostics(win: BrowserWindow): void {
  const wc = win.webContents
  if (shouldOpenOrbDevTools()) {
    wc.openDevTools({ mode: 'detach' })
  }
  if (orb.debug.logWebContentsErrors !== false) {
    wc.on('preload-error', (_event, preloadPath, error) => {
      console.error('[orb-workbench] preload-error', preloadPath, error)
    })
    wc.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
      console.error('[orb-workbench] did-fail-load', errorCode, errorDescription, validatedURL)
    })
  }
}

export function createOrbWorkbenchWindow(): BrowserWindow {
  const existing = context.orbWorkbenchWindow
  if (existing && !existing.isDestroyed()) {
    return existing
  }

  const initial = getInitialWorkbenchBounds()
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
    show: false,
    title: PRODUCT_BRAND.workbenchWindowTitle,
    webPreferences: {
      preload: join(__dirname, '../preload/orb-workbench.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false,
    },
  })

  context.orbWorkbenchWindow = win
  attachWorkbenchDiagnostics(win)

  win.setMenuBarVisibility(false)
  win.setOpacity(1)
  win.setIgnoreMouseEvents(false)
  win.webContents.once('did-finish-load', () => {
    onAuthWindowDidFinishLoad(win)
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    const devBase = process.env.VITE_DEV_SERVER_URL.replace(/\/$/, '')
    win.loadURL(`${devBase}/orb-workbench.html`)
  } else {
    win.loadFile(join(__dirname, '../orb-workbench.html'))
  }

  win.on('close', (e) => {
    // quitAndInstall 须能真正关闭窗口；否则 Squirrel 会弹「程序仍在运行」并卡死
    if (isQuittingForUpdate()) return
    e.preventDefault()
    win.hide()
  })

  win.on('closed', () => {
    context.orbWorkbenchWindow = null
  })

  return win
}

export function getOrbWorkbenchWindow(): BrowserWindow | null {
  const w = context.orbWorkbenchWindow
  if (w && !w.isDestroyed()) return w
  return null
}

export function destroyOrbWorkbenchWindow(): void {
  const w = context.orbWorkbenchWindow
  if (w && !w.isDestroyed()) {
    w.removeAllListeners('close')
    w.close()
  }
  context.orbWorkbenchWindow = null
}
