import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/types/ipc'
import { fetchUserProfile, logoutDeskSession, postAgentChat } from '../services/auth/desk-auth'
import { startTicketLoginFlow } from '../services/auth/ticket-login'
import { enterMainShellAfterLogin, returnToLoginShell } from '../services/app/app-shell'

/** 主窗口、悬浮球与登录窗共用的登录 / 资料 / 登出 IPC */
export function registerAuthIpc(): void {
  ipcMain.handle(IPC_CHANNELS.AUTH_LOGIN, () => startTicketLoginFlow())
  ipcMain.handle(IPC_CHANNELS.AUTH_GET_USER, () => fetchUserProfile())
  ipcMain.handle(IPC_CHANNELS.AUTH_LOGOUT, () => {
    logoutDeskSession()
    returnToLoginShell()
    return { ok: true }
  })
  ipcMain.handle(
    IPC_CHANNELS.AUTH_AGENT_CHAT,
    (_e, payload: { message?: string; session_id?: string } | undefined) =>
      postAgentChat({
        message: String(payload?.message || ''),
        session_id: payload?.session_id,
      }),
  )
  ipcMain.handle(IPC_CHANNELS.APP_LOGIN_COMPLETE, () => {
    enterMainShellAfterLogin()
    return { ok: true }
  })
}
