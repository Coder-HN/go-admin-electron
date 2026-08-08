import type { BrowserWindow } from 'electron'

/** 主进程共享槽，缓解悬浮球 orb 与 IPC 的循环依赖；窗口由 `windows/orb` 在创建/关闭时赋值。 */
export const context = {
  orbWindow: null as BrowserWindow | null,
  orbWorkbenchWindow: null as BrowserWindow | null,
}
