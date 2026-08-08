/**
 * 主进程 IPC 聚合注册。
 * - `chat.ipc`：主窗口壳、窗口控制。
 * - `auth` / `orb`：登录与悬浮球。
 */
import { registerAuthIpc } from './auth.ipc'
import { registerOrbIpc } from './orb.ipc'
import { registerChatIpc } from './chat.ipc'
import { registerAboutIpc } from './about.ipc'
import { registerUpdateIpc } from './update.ipc'

export function registerAppIpc(): void {
  registerAuthIpc()
  registerOrbIpc()
  registerChatIpc()
  registerUpdateIpc()
  registerAboutIpc()
}
