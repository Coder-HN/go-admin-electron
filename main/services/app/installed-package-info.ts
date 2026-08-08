/**
 * 本机已安装 Squirrel full.nupkg 的 SHA-1（与 RELEASES 第一列算法一致）。
 */
import { createHash } from 'node:crypto'
import { createReadStream, existsSync } from 'node:fs'
import path from 'node:path'
import { app } from 'electron'
import {
  buildFullNupkgFilename,
  formatSha1HexUppercase,
  SQUIRREL_PACKAGE_ID,
} from '@shared/release/desktop-release'

export { SQUIRREL_PACKAGE_ID }

/** %LOCALAPPDATA%\ai_win\packages */
export function getSquirrelPackagesDir(): string {
  const localAppData =
    process.env.LOCALAPPDATA ||
    path.join(app.getPath('home'), 'AppData', 'Local')
  return path.join(localAppData, SQUIRREL_PACKAGE_ID, 'packages')
}

export function resolveInstalledFullNupkgPath(version: string): string | null {
  const filePath = path.join(getSquirrelPackagesDir(), buildFullNupkgFilename(version))
  return existsSync(filePath) ? filePath : null
}

function sha1FileHexUppercase(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha1')
    const stream = createReadStream(filePath)
    stream.on('data', (chunk) => hash.update(chunk))
    stream.on('error', reject)
    stream.on('end', () => resolve(formatSha1HexUppercase(hash.digest())))
  })
}

/** Squirrel：exe 在 %LOCALAPPDATA%\\ai_win\\app-x.y.z\\ 且旁有 Update.exe */
function isSquirrelInstall(): boolean {
  try {
    const exe = process.execPath
    const lower = exe.toLowerCase()
    if (!lower.includes('\\ai_win\\')) return false
    if (lower.includes('\\ai_win\\app-')) return true
    const dir = path.dirname(exe)
    return (
      existsSync(path.join(dir, 'Update.exe')) ||
      existsSync(path.join(dir, '..', 'Update.exe'))
    )
  } catch {
    return false
  }
}

/** NSIS / 任意安装：对本机主程序 exe 计算 SHA-1（关于页「提交」） */
function resolveInstalledExePath(): string | null {
  for (const exe of [process.execPath, app.getPath('exe')]) {
    if (exe && existsSync(exe)) return exe
  }
  return null
}

/** 计算本机安装包校验码：Squirrel 用 full.nupkg，NSIS 用主程序 exe */
export async function getInstalledPackageSha1(version: string): Promise<string | null> {
  const filePath = isSquirrelInstall()
    ? (resolveInstalledFullNupkgPath(version) ?? resolveInstalledExePath())
    : resolveInstalledExePath()
  if (!filePath) return null
  try {
    return await sha1FileHexUppercase(filePath)
  } catch (err) {
    console.error('[installed-package-info] sha1 failed:', err)
    return null
  }
}
