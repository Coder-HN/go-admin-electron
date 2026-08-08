/**
 * 表征测试：锁定 main/services 文件布局与关键导出名。
 */
import { existsSync, readFileSync } from 'fs'
import { resolve } from 'path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '..')
const servicesRoot = resolve(root, 'main/services')

/** 壳层 service 模块 */
const SERVICE_MODULES: Array<{ rel: string; exports: string[] }> = [
  { rel: 'auth/auth-session.ts', exports: ['ensureDeskAuthToken', 'setAuthToken', 'clearAuth'] },
  { rel: 'auth/desk-auth.ts', exports: ['fetchUserProfile', 'logoutDeskSession'] },
  { rel: 'auth/ticket-login.ts', exports: ['startTicketLoginFlow', 'stopTicketLoginPoll'] },
  { rel: 'app/app-shell.ts', exports: ['enterMainShellAfterLogin', 'returnToLoginShell'] },
  { rel: 'app/app-settings.ts', exports: ['loadAppSettings', 'saveAppSettings'] },
  { rel: 'app/app-updater.ts', exports: ['initAppUpdater', 'checkForUpdatesManual'] },
  { rel: 'app/installed-package-info.ts', exports: ['getInstalledPackageSha1'] },
  {
    rel: 'app/orb-hover-tracker.ts',
    exports: ['startOrbHoverTracker', 'stopOrbHoverTracker'],
  },
]

/** 搬家前扁平文件名，搬家后不应再存在于 services 根下 */
const LEGACY_FLAT_FILES = [
  'auth-session.ts',
  'desk-auth.ts',
  'ticket-login.ts',
  'app-shell.ts',
  'app-settings.ts',
  'app-updater.ts',
  'installed-package-info.ts',
  'orb-hover-tracker.ts',
]

function sourceMentionsExport(src: string, name: string): boolean {
  return (
    src.includes(`export function ${name}`) ||
    src.includes(`export async function ${name}`) ||
    src.includes(`export const ${name}`) ||
    src.includes(`export type ${name}`) ||
    src.includes(`export type { ${name}`) ||
    new RegExp(`export\\s+(?:type\\s+)?\\{[^}]*\\b${name}\\b`).test(src)
  )
}

describe('main/services layout (shell only)', () => {
  it('列出的 service 文件均存在于能力子目录', () => {
    for (const mod of SERVICE_MODULES) {
      const abs = resolve(servicesRoot, mod.rel)
      expect(existsSync(abs), `missing ${mod.rel}`).toBe(true)
    }
  })

  it('旧扁平路径已移除', () => {
    for (const name of LEGACY_FLAT_FILES) {
      const abs = resolve(servicesRoot, name)
      expect(existsSync(abs), `legacy flat path still present: ${name}`).toBe(false)
    }
  })

  it('关键导出名仍出现在对应源文件中', () => {
    for (const mod of SERVICE_MODULES) {
      const abs = resolve(servicesRoot, mod.rel)
      const src = readFileSync(abs, 'utf8')
      for (const name of mod.exports) {
        expect(sourceMentionsExport(src, name), `${mod.rel} missing export ${name}`).toBe(true)
      }
    }
  })

  it('业务子目录已移除', () => {
    for (const dir of ['crew', 'fengou', 'meeting', 'capture']) {
      expect(existsSync(resolve(servicesRoot, dir)), `business dir still present: ${dir}`).toBe(false)
    }
  })
})
