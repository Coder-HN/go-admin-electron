/**
 * Workbench 独立窗口 preload：几何、mouse-forward 与壳层 IPC（与球窗口共用主进程 handler，经 sender 区分窗口）
 */
import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '@shared/types/ipc'

contextBridge.exposeInMainWorld('orbAPI', {
  getWindowBounds: () => ipcRenderer.invoke('get-window-bounds'),
  getOrbWorkArea: () => ipcRenderer.invoke('orb:get-work-area'),
  setWindowBounds: (bounds: Electron.Rectangle) =>
    ipcRenderer.invoke('set-window-bounds', bounds),
  moveWindow: (x: number, y: number, width?: number, height?: number) =>
    ipcRenderer.send('orb:move-window', { x, y, width, height }),
  resizeWindow: (bounds: Electron.Rectangle) => ipcRenderer.send('orb:resize-window', bounds),
  setWorkbenchWidthPref: (width: number) =>
    ipcRenderer.invoke('orb:set-workbench-width-pref', width) as Promise<{ ok?: boolean; width?: number } | null>,
  setWindowOpacity: (alpha: number) => ipcRenderer.invoke('set-window-opacity', alpha),
  clampWindowToDisplay: () => ipcRenderer.invoke('clamp-window-to-display'),
  toggleWorkbench: () =>
    ipcRenderer.invoke('orb:toggle-workbench') as Promise<{ ok?: boolean; visible?: boolean } | null>,
  setOrbMouseForward: (forward: boolean) =>
    ipcRenderer.invoke('orb:set-mouse-forward', forward),
  hideOrb: () => ipcRenderer.invoke('orb:hide'),
  quitApplication: () => ipcRenderer.invoke('quit-app'),
  requestQuitConfirmation: () => ipcRenderer.invoke('orb:confirm-quit'),
  openExternalUrl: (url: string) => ipcRenderer.invoke('orb:open-external', url),
  startTicketLogin: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_LOGIN),
  fetchUserProfile: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_GET_USER),
  logout: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_LOGOUT),
  agentChat: (payload: { message: string; session_id?: string }) =>
    ipcRenderer.invoke(IPC_CHANNELS.AUTH_AGENT_CHAT, payload),
  onLoginSuccess: (callback: (token: string) => void) => {
    const fn = (_event: Electron.IpcRendererEvent, token: string) => callback(token)
    ipcRenderer.on('login-success', fn)
    return () => ipcRenderer.removeListener('login-success', fn)
  },
  onLoginLogout: (callback: () => void) => {
    const fn = () => callback()
    ipcRenderer.on('login-logout', fn)
    return () => ipcRenderer.removeListener('login-logout', fn)
  },
  focusMainWindowSelectNav: (navId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CHAT_FOCUS_SELECT_NAV, navId) as Promise<
      { ok: true } | { ok: false; message?: string } | null
    >,
})
