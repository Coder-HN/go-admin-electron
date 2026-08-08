/**
 * 自动更新 IPC：
 * - `APP_UPDATE_GET_PENDING`：渲染层挂载 / 主窗晚打开时查询是否已就绪，用于恢复左下角条
 * - `APP_UPDATE_CHECK`：手动触发一次检查更新（与托盘菜单同源）
 * - `APP_UPDATE_INSTALL`：立即重启并安装；前置条件 update-downloaded 已触发
 *
 * 主进程 → 渲染层的 `APP_UPDATE_READY` 由 services/app-updater 在 update-downloaded 时直接 send。
 */
import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/types/ipc'
import {
  checkForUpdatesManual,
  getPendingUpdate,
  getUpdateOffer,
  installPendingUpdate,
  startUpdateDownload,
} from '../services/app/app-updater'

export function registerUpdateIpc(): void {
  ipcMain.handle(IPC_CHANNELS.APP_UPDATE_GET_OFFER, () => getUpdateOffer())
  ipcMain.handle(IPC_CHANNELS.APP_UPDATE_GET_PENDING, () => getPendingUpdate())
  ipcMain.handle(IPC_CHANNELS.APP_UPDATE_CHECK, () => checkForUpdatesManual())
  ipcMain.handle(IPC_CHANNELS.APP_UPDATE_DOWNLOAD, () => startUpdateDownload())
  ipcMain.handle(IPC_CHANNELS.APP_UPDATE_INSTALL, () => installPendingUpdate())
}
