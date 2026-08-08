import { createOrbWindow, getOrbWindow } from '../windows/orb'

/** @returns 切换后悬浮球是否可见 */
export function toggleOrbVisible(): boolean {
  const w = getOrbWindow()
  if (!w || w.isDestroyed()) {
    createOrbWindow()
    return true
  }
  if (w.isVisible()) {
    w.hide()
    return false
  }
  w.show()
  return true
}

export function getOrbVisible(): boolean {
  const w = getOrbWindow()
  return !!(w && !w.isDestroyed() && w.isVisible())
}
