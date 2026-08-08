/**
 * 主窗口（chat preload）侧 IPC：窗口壳、导航聚焦、悬浮球萌宠样式同步。
 */
import { BrowserWindow, ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/types/ipc'
import { getChatWindow } from '../windows/chat'
import { getOrbWindow } from '../windows/orb'
import { scheduleBringWindowToForeground } from '../utils/window-focus'

function broadcastOrbPetStyleChanged(sender: Electron.WebContents, styleId: string): void {
  for (const win of [getChatWindow(), getOrbWindow()]) {
    if (!win || win.isDestroyed()) continue
    if (win.webContents === sender) continue
    win.webContents.send(IPC_CHANNELS.ORB_PET_STYLE_CHANGED, styleId)
  }
}

function registerChatShellIpc(): void {
  ipcMain.handle(IPC_CHANNELS.CHAT_FOCUS_SELECT_NAV, (_e, navId?: unknown) => {
    const id = String(navId ?? '').trim()
    if (!id) return { ok: false as const, message: '缺少 navId' }
    const win = getChatWindow()
    if (!win || win.isDestroyed()) return { ok: false as const, message: '主窗口不可用' }
    scheduleBringWindowToForeground(win)
    win.webContents.send(IPC_CHANNELS.CHAT_SELECT_NAV, id)
    return { ok: true as const }
  })

  ipcMain.on(IPC_CHANNELS.WINDOW_MINIMIZE, (event) => {
    BrowserWindow.fromWebContents(event.sender)?.minimize()
  })

  ipcMain.on(IPC_CHANNELS.WINDOW_MAXIMIZE, (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win) return
    if (win.isMaximized()) win.unmaximize()
    else win.maximize()
  })

  ipcMain.on(IPC_CHANNELS.WINDOW_CLOSE, (event) => {
    BrowserWindow.fromWebContents(event.sender)?.close()
  })
}

function registerOrbPetStyleIpc(): void {
  ipcMain.on('orb-pet:notify-style', (event, styleId?: unknown) => {
    const id = typeof styleId === 'string' ? styleId.trim() : ''
    broadcastOrbPetStyleChanged(event.sender, id)
  })
}

export function registerChatIpc(): void {
  registerChatShellIpc()
  registerOrbPetStyleIpc()
}
