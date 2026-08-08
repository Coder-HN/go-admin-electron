import {
  orbWorkbenchCardWidth,
  orbWorkbenchMaxWidth,
  orbWorkbenchMinWidth,
} from '../../config/default'

let preferredWidth = orbWorkbenchCardWidth

export function clampWorkbenchWidth(width: number): number {
  return Math.round(Math.min(orbWorkbenchMaxWidth, Math.max(orbWorkbenchMinWidth, width)))
}

export function getWorkbenchPreferredWidth(): number {
  return preferredWidth
}

/** 记录用户拉宽偏好；窗口隐藏时同步到 BrowserWindow，避免显示后点击时才跳变 */
export function setWorkbenchPreferredWidth(width: number): number {
  preferredWidth = clampWorkbenchWidth(width)
  return preferredWidth
}
