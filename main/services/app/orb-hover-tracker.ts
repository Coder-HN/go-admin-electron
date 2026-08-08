/**
 * 主进程轮询光标位置：透明窗默认穿透，仅在萌宠/子球区域捕获鼠标并驱动 hover 展开。
 * 尺寸与 renderer/orb CSS 一致。
 */
import { BrowserWindow, screen } from 'electron'
import { orbLayout } from '../../../config/default'

const POLL_MS = 32

function inPet(localX: number, localY: number): boolean {
  const pad = 6
  const x = (orbLayout.stageW - orbLayout.petW) / 2
  const y = orbLayout.stageH - orbLayout.petBottom - orbLayout.petH
  return (
    localX >= x - pad &&
    localX <= x + orbLayout.petW + pad &&
    localY >= y - pad &&
    localY <= y + orbLayout.petH + pad
  )
}

function inExpandedMenu(localX: number, localY: number): boolean {
  const cx = orbLayout.stageW / 2
  const cy = orbLayout.stageH - orbLayout.petBottom - orbLayout.petH / 2
  const r = orbLayout.fanR + orbLayout.subSize / 2 + orbLayout.menuCapturePad
  const dx = localX - cx
  const dy = localY - cy
  return dx * dx + dy * dy <= r * r
}

let timer: ReturnType<typeof setInterval> | null = null
let targetWin: BrowserWindow | null = null
let menuExpanded = false
let interactionLock = false
let mouseCapture = false

function setMouseCapture(win: BrowserWindow, capture: boolean): void {
  if (win.isDestroyed()) return
  if (mouseCapture === capture) return
  mouseCapture = capture
  win.setIgnoreMouseEvents(!capture, { forward: true })
}

function emitHoverChanged(win: BrowserWindow, expanded: boolean): void {
  if (win.isDestroyed()) return
  win.webContents.send('orb:hover-changed', { expanded })
}

function localCursor(win: BrowserWindow): { x: number; y: number } | null {
  const cursor = screen.getCursorScreenPoint()
  const bounds = win.getBounds()
  return { x: cursor.x - bounds.x, y: cursor.y - bounds.y }
}

function tick(): void {
  const win = targetWin
  if (!win || win.isDestroyed()) {
    stopOrbHoverTracker()
    return
  }

  if (!win.isVisible()) {
    setMouseCapture(win, false)
    return
  }

  const local = localCursor(win)
  if (!local) return

  const overPet = inPet(local.x, local.y)
  const inMenu = overPet || (menuExpanded && inExpandedMenu(local.x, local.y))

  if (interactionLock) {
    setMouseCapture(win, true)
    return
  }

  if (overPet && !menuExpanded) {
    menuExpanded = true
    emitHoverChanged(win, true)
  } else if (menuExpanded && !inMenu) {
    menuExpanded = false
    emitHoverChanged(win, false)
  }

  setMouseCapture(win, menuExpanded ? inMenu : overPet)
}

export function startOrbHoverTracker(win: BrowserWindow): void {
  stopOrbHoverTracker()
  targetWin = win
  menuExpanded = false
  interactionLock = false
  mouseCapture = false
  win.setAlwaysOnTop(true, 'screen-saver')
  timer = setInterval(tick, POLL_MS)
  tick()
}

export function stopOrbHoverTracker(): void {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
  if (targetWin && !targetWin.isDestroyed()) {
    targetWin.setIgnoreMouseEvents(true, { forward: true })
  }
  targetWin = null
  menuExpanded = false
  interactionLock = false
  mouseCapture = false
}

export function setOrbHoverInteractionLock(locked: boolean): void {
  interactionLock = locked
  if (targetWin && !targetWin.isDestroyed()) tick()
}

/** 工作台打开等场景：强制收起子球菜单 */
export function setOrbMenuExpanded(expanded: boolean): void {
  const win = targetWin
  if (!win || win.isDestroyed()) {
    menuExpanded = expanded
    return
  }
  if (menuExpanded === expanded) return
  menuExpanded = expanded
  emitHoverChanged(win, expanded)
  tick()
}
