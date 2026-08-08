/**
 * 关于页 IPC：本机安装包 SHA-1（Squirrel nupkg / NSIS exe）+ 构建期 publishedAt。
 */
import { app, ipcMain } from 'electron'
import { getAppBuildInfo } from '@shared/release/app-build-info'
import { IPC_CHANNELS, type AboutInfoPayload } from '@shared/types/ipc'
import { getInstalledPackageSha1 } from '../services/app/installed-package-info'

export async function getAboutInfoPayload(): Promise<AboutInfoPayload> {
  const build = getAppBuildInfo()
  const version = app.isPackaged ? app.getVersion() : build.version
  const packageSha1 = app.isPackaged ? await getInstalledPackageSha1(app.getVersion()) : null
  return {
    version,
    publishedAt: build.publishedAt,
    packageSha1,
  }
}

export function registerAboutIpc(): void {
  ipcMain.handle(IPC_CHANNELS.APP_ABOUT_INFO, () => getAboutInfoPayload())
}
