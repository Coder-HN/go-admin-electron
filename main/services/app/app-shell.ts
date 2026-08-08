/**
 * 桌面「壳层」切换：登录成功后进入主窗口 + 悬浮球；登出后回到登录窗。
 * （与 auth-session 的 token 读写、desk-auth 的 HTTP 并列，只管 BrowserWindow + 托盘联动。）
 */
import { syncTrayContextMenu } from '../../tray'
import { scheduleBringWindowToForeground } from '../../utils/window-focus'
import { createChatWindow, destroyChatWindow, getChatWindow } from '../../windows/chat'
import { createLoginWindow, getLoginWindow } from '../../windows/login'
import { createOrbWindow, destroyOrbWindow, getOrbWindow } from '../../windows/orb'

/** 浏览器 Ticket 登录成功后：关闭登录窗并打开主窗口 + 悬浮球 */
export function enterMainShellAfterLogin(): void {
  const loginWin = getLoginWindow()
  if (loginWin && !loginWin.isDestroyed()) {
    loginWin.close()
  }

  const existing = getChatWindow()
  const needNew = !existing || existing.isDestroyed()
  const chat = needNew ? createChatWindow({ stealFocusWhenShown: true }) : existing

  if (!needNew && chat) {
    scheduleBringWindowToForeground(chat)
  }

  const orb = getOrbWindow()
  if (!orb || orb.isDestroyed()) {
    createOrbWindow()
  }
  syncTrayContextMenu()
}

/** 退出登录：关闭主窗口与悬浮球，回到登录页 */
export function returnToLoginShell(): void {
  destroyChatWindow()
  destroyOrbWindow()
  createLoginWindow()
  syncTrayContextMenu()
}
