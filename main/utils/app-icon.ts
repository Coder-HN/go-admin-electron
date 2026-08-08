import { app, nativeImage, type BrowserWindow, type WebContents } from 'electron'
import { existsSync, readFileSync } from 'fs'
import { join } from 'path'
import { appIcon as appIconRel, tray as trayCfg } from '../../config/default'

let cachedAppIcon: Electron.NativeImage | null = null

/** 开发态在仓库 assets/；Vite publicDir 复制到 dist/；打包后 extraResources 复制到 resources/ */
const ICO_CANDIDATES = ['assets/tray.ico', 'tray.ico'] as const
const PNG_CANDIDATES = ['assets/tray.png', 'tray.png'] as const

function iconSearchRoots(): string[] {
  const roots: string[] = []
  if (app.isPackaged && process.resourcesPath) {
    roots.push(process.resourcesPath)
  }
  const fromMain = join(__dirname, '..', '..')
  const fromRepo = join(fromMain, '..')
  roots.push(fromRepo, fromMain, app.getAppPath())
  return [...new Set(roots)]
}

function findFirstExistingPath(candidates: readonly string[]): string | null {
  for (const root of iconSearchRoots()) {
    for (const rel of candidates) {
      const p = join(root, rel)
      if (existsSync(p)) return p
    }
  }
  return null
}

function iconRelCandidates(): string[] {
  return process.platform === 'win32'
    ? [appIconRel, ...ICO_CANDIDATES, trayCfg.icon, ...PNG_CANDIDATES]
    : [trayCfg.icon, ...PNG_CANDIDATES, appIconRel, ...ICO_CANDIDATES]
}

/** 任务栏 / BrowserWindow 图标路径 */
export function appIconPath(): string {
  const candidates = iconRelCandidates()
  return findFirstExistingPath(candidates) ?? join(iconSearchRoots()[0], candidates[0])
}

/** 托盘图标路径（Windows 优先 .ico，避免 PNG 在托盘区显示为透明） */
export function trayIconPath(): string {
  return appIconPath()
}

function loadIconFromPath(path: string, label: string): Electron.NativeImage {
  const fromPath = nativeImage.createFromPath(path)
  if (!fromPath.isEmpty()) return fromPath

  try {
    const fromBuffer = nativeImage.createFromBuffer(readFileSync(path))
    if (!fromBuffer.isEmpty()) return fromBuffer
  } catch (err) {
    console.warn(`[app-icon] ${label} read failed:`, path, err)
  }

  console.warn(`[app-icon] ${label} not loaded:`, path)
  return nativeImage.createEmpty()
}

export function loadAppIcon(): Electron.NativeImage {
  if (cachedAppIcon && !cachedAppIcon.isEmpty()) return cachedAppIcon
  const path = findFirstExistingPath(iconRelCandidates())
  if (path) {
    const image = loadIconFromPath(path, 'window icon')
    if (!image.isEmpty()) {
      cachedAppIcon = image
      return cachedAppIcon
    }
  }
  cachedAppIcon = nativeImage.createEmpty()
  return cachedAppIcon
}

export function loadTrayIcon(): Electron.NativeImage {
  const path = trayIconPath()
  const image = loadIconFromPath(path, 'tray icon')
  if (!image.isEmpty()) return image
  const fallback = loadAppIcon()
  return fallback.isEmpty() ? image : fallback
}

export function applyWindowIcon(win: BrowserWindow): void {
  const icon = loadAppIcon()
  if (!icon.isEmpty()) {
    win.setIcon(icon)
  }
}

function devServerBase(): string | null {
  const url = process.env.VITE_DEV_SERVER_URL?.trim()
  if (!url) return null
  return url.replace(/\/$/, '')
}

/** 开发态：移除 Vite/HMR 注入的 favicon，强制使用 /tray.ico */
async function fixDevPageFavicon(wc: WebContents): Promise<void> {
  const base = devServerBase()
  if (!base) return
  const faviconUrl = `${base}/tray.ico`
  try {
    await wc.executeJavaScript(
      `(function () {
        document.querySelectorAll('link[rel*="icon"]').forEach(function (el) { el.remove(); });
        var link = document.createElement('link');
        link.rel = 'icon';
        link.type = 'image/x-icon';
        link.href = ${JSON.stringify(faviconUrl)};
        document.head.appendChild(link);
      })();`,
      true,
    )
  } catch {
    // 页面未就绪时忽略
  }
}

/**
 * 绑定任务栏图标守卫。开发态 loadURL 时页面 favicon 会反复覆盖 setIcon，需监听并回写。
 */
export function attachWindowIconGuard(win: BrowserWindow): void {
  const wc = win.webContents
  const reapply = () => {
    if (win.isDestroyed()) return
    applyWindowIcon(win)
  }

  wc.on('page-favicon-updated', (_event, _favicons) => {
    reapply()
  })
  wc.on('did-finish-load', () => {
    void fixDevPageFavicon(wc).finally(reapply)
  })
  wc.on('did-navigate-in-page', reapply)

  if (devServerBase()) {
    wc.on('dom-ready', () => {
      void fixDevPageFavicon(wc).finally(reapply)
    })
    win.once('ready-to-show', () => {
      for (const ms of [0, 200, 800, 2000]) {
        setTimeout(reapply, ms)
      }
    })
  } else if (app.isPackaged) {
    win.once('ready-to-show', reapply)
  }
}
