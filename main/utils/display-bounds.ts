/**
 * 多显示器工作区并集、窗口 bounds 钳制。
 */
import { dialog, screen } from 'electron'
import { display as displayConfig } from '../../config/default'

let cachedWorkUnion: Electron.Rectangle | null = null
let displayListenerAttached = false

function attachDisplayListenerOnce(): void {
  if (displayListenerAttached) return
  displayListenerAttached = true
  screen.on('display-metrics-changed', () => {
    cachedWorkUnion = null
  })
}

export function getAllDisplaysWorkAreaUnionRect(): Electron.Rectangle {
  attachDisplayListenerOnce()
  if (cachedWorkUnion) return cachedWorkUnion
  const displays = screen.getAllDisplays()
  if (!displays.length) {
    console.error('[Display] CRITICAL: No displays detected!')
    const { x, y, width, height } = displayConfig.fallback
    dialog.showErrorBox(
      '显示器检测失败',
      `无法检测到任何显示器，将使用默认分辨率 ${width}x${height}。\n某些功能可能无法正常工作。`,
    )
    return { x, y, width, height }
  }
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const d of displays) {
    const w = d.workArea
    minX = Math.min(minX, w.x)
    minY = Math.min(minY, w.y)
    maxX = Math.max(maxX, w.x + w.width)
    maxY = Math.max(maxY, w.y + w.height)
  }
  cachedWorkUnion = { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
  return cachedWorkUnion
}

export function clampWindowBoundsToWorkUnion(
  b: Electron.Rectangle,
): Electron.Rectangle {
  const u = getAllDisplaysWorkAreaUnionRect()
  let nx = b.x
  let ny = b.y
  if (b.width <= u.width) {
    nx = Math.min(Math.max(b.x, u.x), u.x + u.width - b.width)
  } else {
    nx = u.x
  }
  if (b.height <= u.height) {
    ny = Math.min(Math.max(b.y, u.y), u.y + u.height - b.height)
  } else {
    ny = u.y
  }
  return { ...b, x: Math.round(nx), y: Math.round(ny) }
}

