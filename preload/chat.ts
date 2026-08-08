/**
 * 主窗口 preload：暴露 `window.chatAPI`（类型见 @shared/types/ipc）。
 */
import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS, type ChatAPI, type PendingUpdateInfo } from '@shared/types/ipc'

const chatAPI: ChatAPI = {
  minimizeWindow: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_MINIMIZE),
  maximizeWindow: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_MAXIMIZE),
  closeWindow: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_CLOSE),

  getOrbVisible: () => ipcRenderer.invoke(IPC_CHANNELS.ORB_GET_VISIBLE),
  toggleOrb: () => ipcRenderer.invoke(IPC_CHANNELS.ORB_TOGGLE),

  onOrbVisibilityChange: (callback: (visible: boolean) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, visible: boolean) => callback(visible)
    ipcRenderer.on(IPC_CHANNELS.ORB_VISIBILITY_CHANGED, handler)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.ORB_VISIBILITY_CHANGED, handler)
  },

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

  openExternalUrl: (url: string) => ipcRenderer.invoke('orb:open-external', url),

  onChatSelectNavRequest: (callback: (navId: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, navId: unknown) =>
      callback(String(navId ?? ''))
    ipcRenderer.on(IPC_CHANNELS.CHAT_SELECT_NAV, handler)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.CHAT_SELECT_NAV, handler)
  },

  onUpdateFound: (callback: (info: PendingUpdateInfo) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, info: PendingUpdateInfo) =>
      callback(info)
    ipcRenderer.on(IPC_CHANNELS.APP_UPDATE_FOUND, handler)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.APP_UPDATE_FOUND, handler)
  },
  onUpdateReady: (callback: (info: PendingUpdateInfo) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, info: PendingUpdateInfo) =>
      callback(info)
    ipcRenderer.on(IPC_CHANNELS.APP_UPDATE_READY, handler)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.APP_UPDATE_READY, handler)
  },
  onUpdateProgress: (
    callback: (payload: import('@shared/types/ipc').AppUpdateProgressPayload) => void,
  ) => {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: import('@shared/types/ipc').AppUpdateProgressPayload,
    ) => callback(payload)
    ipcRenderer.on(IPC_CHANNELS.APP_UPDATE_PROGRESS, handler)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.APP_UPDATE_PROGRESS, handler)
  },
  onUpdateStatus: (callback: (payload: import('@shared/types/ipc').AppUpdateStatusPayload) => void) => {
    const handler = (
      _event: Electron.IpcRendererEvent,
      payload: import('@shared/types/ipc').AppUpdateStatusPayload,
    ) => callback(payload)
    ipcRenderer.on(IPC_CHANNELS.APP_UPDATE_STATUS, handler)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.APP_UPDATE_STATUS, handler)
  },
  getUpdateOffer: () => ipcRenderer.invoke(IPC_CHANNELS.APP_UPDATE_GET_OFFER),
  getPendingUpdate: () => ipcRenderer.invoke(IPC_CHANNELS.APP_UPDATE_GET_PENDING),
  checkForUpdates: () => ipcRenderer.invoke(IPC_CHANNELS.APP_UPDATE_CHECK),
  downloadUpdate: () => ipcRenderer.invoke(IPC_CHANNELS.APP_UPDATE_DOWNLOAD),
  installUpdate: () => ipcRenderer.invoke(IPC_CHANNELS.APP_UPDATE_INSTALL),
  getAboutInfo: () => ipcRenderer.invoke(IPC_CHANNELS.APP_ABOUT_INFO),
}

contextBridge.exposeInMainWorld('chatAPI', chatAPI)
