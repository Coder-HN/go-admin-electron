/**
 * 登录页 preload：暴露 `window.loginAPI`。
 * Ticket 成功后主进程 `auth-session` 下发 `login-success` / `login-logout`（频道名固定，勿与 IPC_CHANNELS 混淆）。
 */
import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS, type LoginAPI } from '@shared/types/ipc'

const loginAPI: LoginAPI = {
  startTicketLogin: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_LOGIN),
  fetchUserProfile: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_GET_USER),
  completeLoginShell: () => ipcRenderer.invoke(IPC_CHANNELS.APP_LOGIN_COMPLETE),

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
}

contextBridge.exposeInMainWorld('loginAPI', loginAPI)
