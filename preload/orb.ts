/**
 * 悬浮球 preload：暴露 `window.orbAPI`。沙盒内不可直接读配置；几何、登录等同走 IPC。
 */
import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '@shared/types/ipc'

contextBridge.exposeInMainWorld('orbAPI', {
  getWindowBounds: () => ipcRenderer.invoke('get-window-bounds'),
  getOrbWorkArea: () => ipcRenderer.invoke('orb:get-work-area'),
  setWindowBounds: (bounds: Electron.Rectangle) =>
    ipcRenderer.invoke('set-window-bounds', bounds),
  setWindowOpacity: (alpha: number) => ipcRenderer.invoke('set-window-opacity', alpha),
  clampWindowToDisplay: () => ipcRenderer.invoke('clamp-window-to-display'),
  toggleWorkbench: () =>
    ipcRenderer.invoke('orb:toggle-workbench') as Promise<{ ok?: boolean; visible?: boolean } | null>,
  isWorkbenchVisible: () =>
    ipcRenderer.invoke('orb:is-workbench-visible') as Promise<{ ok?: boolean; visible?: boolean } | null>,
  onWorkbenchVisibility: (callback: (payload: { visible: boolean }) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, payload: { visible: boolean }) =>
      callback(payload)
    ipcRenderer.on('orb:workbench-visibility', handler)
    return () => ipcRenderer.removeListener('orb:workbench-visibility', handler)
  },
  hideOrb: () => ipcRenderer.invoke('orb:hide'),
  quitApplication: () => ipcRenderer.invoke('quit-app'),
  requestQuitConfirmation: () => ipcRenderer.invoke('orb:confirm-quit'),
  setOrbMouseForward: (forward: boolean) =>
    ipcRenderer.invoke('orb:set-mouse-forward', forward),
  setOrbInteractionLock: (locked: boolean) =>
    ipcRenderer.invoke('orb:set-interaction-lock', locked),
  setOrbMenuExpanded: (expanded: boolean) =>
    ipcRenderer.invoke('orb:set-menu-expanded', expanded),
  onOrbHoverChanged: (callback: (payload: { expanded: boolean }) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, payload: { expanded: boolean }) =>
      callback(payload)
    ipcRenderer.on('orb:hover-changed', handler)
    return () => ipcRenderer.removeListener('orb:hover-changed', handler)
  },
  openExternalUrl: (url: string) => ipcRenderer.invoke('orb:open-external', url),
  startTicketLogin: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_LOGIN),
  fetchUserProfile: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_GET_USER),
  logout: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_LOGOUT),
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
  notifyOrbPetStyleChanged: (styleId: string) =>
    ipcRenderer.send('orb-pet:notify-style', styleId),
  onOrbPetStyleChanged: (callback: (styleId: string) => void) => {
    const fn = (_event: Electron.IpcRendererEvent, styleId: unknown) =>
      callback(String(styleId ?? ''))
    ipcRenderer.on(IPC_CHANNELS.ORB_PET_STYLE_CHANGED, fn)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.ORB_PET_STYLE_CHANGED, fn)
  },
  focusMainWindowSelectNav: (navId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CHAT_FOCUS_SELECT_NAV, navId) as Promise<
      { ok: true } | { ok: false; message?: string } | null
    >,
})
