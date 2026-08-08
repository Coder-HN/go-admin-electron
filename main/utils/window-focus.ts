/**
 * 将 Electron 窗口提到前台并尽量从浏览器等外部窗口夺回焦点（用于 Ticket 登录完成后返回桌面端）。
 */
import { app, BrowserWindow } from 'electron'

export function bringWindowToForeground(win: BrowserWindow): void {
  if (!win || win.isDestroyed()) return
  if (win.isMinimized()) win.restore()
  win.show()
  try {
    win.moveTop()
  } catch {
    /* 个别平台/版本无 moveTop */
  }
  win.focus()
  // Windows：短暂置顶再取消，有助于压过仍置顶的浏览器窗口（系统级行为因版本而异）
  if (process.platform === 'win32') {
    win.setAlwaysOnTop(true)
    win.setAlwaysOnTop(false)
  }
  if (process.platform === 'darwin') {
    app.show()
  }
  try {
    const a = app as typeof app & { focus?: (o?: { steal?: boolean }) => void }
    a.focus?.({ steal: true })
  } catch {
    /* ignore */
  }
}

/** 登录完成等场景下浏览器可能晚于本应用夺回焦点，延后重试几次 */
export function scheduleBringWindowToForeground(win: BrowserWindow, delaysMs = [0, 150, 450]): void {
  for (const ms of delaysMs) {
    if (ms === 0) bringWindowToForeground(win)
    else
      setTimeout(() => {
        if (!win.isDestroyed()) bringWindowToForeground(win)
      }, ms)
  }
}
