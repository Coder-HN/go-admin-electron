/**
 * 桌面端发版 / 自动更新纯函数（主进程与发版脚本共用逻辑，便于单测）。
 */
import type { PendingUpdateInfo } from '../types/ipc'

/** Squirrel NuGet 包名前缀（与 forge.config.js maker-squirrel.config.name 一致） */
export const SQUIRREL_PACKAGE_ID = 'ai_win'

/** 当前版本的 full.nupkg 文件名 */
export function buildFullNupkgFilename(version: string): string {
  return `${SQUIRREL_PACKAGE_ID}-${version}-full.nupkg`
}

/** 从 Squirrel nupkg 文件名解析版本（full / delta 等） */
export function extractVersionFromNupkgName(filename: string): string | null {
  const m = String(filename || '').match(/^ai_win-([^-]+)-/i)
  return m ? m[1] : null
}

/** 从 Squirrel full nupkg 文件名解析 semver（如 ai_win-0.1.1-full.nupkg → 0.1.1） */
export function extractFullVersionFromNupkgName(filename: string): string | null {
  const m = String(filename || '').match(/-(\d[^-]*)-full\.nupkg$/i)
  return m ? m[1] : null
}

/** RELEASES 中指定版本相关 nupkg 的字节总和（用于估算下载进度） */
export function sumReleasesBytesForVersion(text: string, version: string): number {
  const v = version.trim()
  if (!v) return 0
  let total = 0
  for (const line of String(text || '').split(/\r?\n/)) {
    const { filename, lengthBytes } = parseReleasesLineParts(line)
    if (extractVersionFromNupkgName(filename) === v && lengthBytes > 0) {
      total += lengthBytes
    }
  }
  return total
}

function parseSemverCoreParts(version: string): number[] {
  const core = String(version || '')
    .trim()
    .split('-')[0]
    .split('+')[0]
  return core.split('.').map((p) => {
    const n = parseInt(p, 10)
    return Number.isFinite(n) ? n : 0
  })
}

/** candidate 是否严格高于 current（仅比较 major.minor.patch 数字段） */
export function isVersionNewer(candidate: string, current: string): boolean {
  const a = parseSemverCoreParts(candidate)
  const b = parseSemverCoreParts(current)
  const len = Math.max(a.length, b.length)
  for (let i = 0; i < len; i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0)
    if (diff > 0) return true
    if (diff < 0) return false
  }
  return false
}

/** 去掉 UTF-8 BOM，避免 RELEASES 首行解析异常 */
export function stripUtf8Bom(text: string): string {
  return String(text || '').replace(/^\uFEFF/, '')
}

/** 从 Squirrel RELEASES 全文解析最高的 full 包版本号 */
export function parseLatestFullVersionFromReleases(text: string): string | null {
  let best: string | null = null
  for (const line of stripUtf8Bom(text).split(/\r?\n/)) {
    const { filename } = parseReleasesLineParts(line)
    const v = extractFullVersionFromNupkgName(filename)
    if (!v) continue
    if (!best || isVersionNewer(v, best)) best = v
  }
  return best
}

/** 更新包是否已下载完成、可 quitAndInstall */
export function isUpdateReadyToInstall(info: PendingUpdateInfo): boolean {
  return typeof info.downloadedAt === 'number' && info.downloadedAt > 0
}

export type ReleasesLineParts = {
  /** SHA-1 hex（Squirrel RELEASES 第一列，通常大写） */
  sha1: string
  filename: string
  lengthBytes: number
}

/** 解析 Squirrel RELEASES 单行：<hash> <filename> <length> */
export function parseReleasesLineParts(line: string): ReleasesLineParts {
  const parts = String(line || '').trim().split(/\s+/)
  return {
    sha1: parts[0] || '',
    filename: parts[1] || '',
    lengthBytes: parts[2] ? Number(parts[2]) : 0,
  }
}

/** SHA-1 digest 转为 RELEASES 常用的大写 hex */
export function formatSha1HexUppercase(digest: Buffer | string): string {
  const hex = typeof digest === 'string' ? digest : digest.toString('hex')
  return hex.toUpperCase()
}

/** Squirrel RELEASES 单行：校验引用的 nupkg 是否存在于本地产物列表 */
export function validateReleasesLine(
  line: string,
  filesInMake: string[],
): { ok: true; nupkg?: string } | { ok: false; error: string } {
  const { filename: name } = parseReleasesLineParts(line)
  if (!name) return { ok: true }
  if (!filesInMake.includes(name)) {
    return { ok: false, error: `RELEASES 引用了未在 out/make 中的包：${name}` }
  }
  return { ok: true, nupkg: name }
}

/**
 * 由 autoUpdater `update-downloaded` 参数构造 pending 载荷。
 * releaseName 为空时不回退当前运行版本（避免 UI 显示旧版号）。
 */
export function buildPendingUpdateFromDownloaded(
  releaseNotes: unknown,
  releaseName: unknown,
  downloadedAt = Date.now(),
): PendingUpdateInfo {
  const version = (typeof releaseName === 'string' ? releaseName : '').trim()
  const notes = (releaseNotes ?? '').toString().trim()
  return {
    version,
    releaseNotes: notes || undefined,
    releaseName: typeof releaseName === 'string' && releaseName ? releaseName : undefined,
    downloadedAt,
  }
}

/** 左下角更新卡片标题（Accio 风格） */
export function formatUpdateCardTitle(): string {
  return '发现新版本'
}

/** 更新卡片正文：版本号 + 操作提示 */
export function formatUpdateReadyMessage(version: string): string {
  const v = version.trim()
  return v ? `版本 ${v} 已发布。立即更新或稍后。` : '新版本已发布。立即更新或稍后。'
}

export function formatUpdateDownloadingTitle(): string {
  return '正在下载更新'
}

export function formatUpdateDownloadingMessage(version: string): string {
  const v = version.trim()
  return v ? `正在下载版本 ${v}，请保持网络连接。` : '正在下载新版本，请保持网络连接。'
}

export function formatUpdateInstalledReadyTitle(version: string): string {
  return formatUpdateReadyTitle(version)
}

export function formatUpdateInstalledReadyMessage(version: string): string {
  const v = version.trim()
  return v ? '立即安装或稍后再说。' : '立即安装或稍后再说。'
}

/** 格式化已传输 / 总大小（字节） */
export function formatByteProgress(transferred?: number, total?: number): string | null {
  if (transferred == null || total == null || total <= 0) return null
  const fmt = (n: number) => {
    if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`
    if (n >= 1024) return `${(n / 1024).toFixed(0)} KB`
    return `${n} B`
  }
  return `${fmt(transferred)} / ${fmt(total)}`
}

/** @deprecated 使用 formatUpdateCardTitle + formatUpdateReadyMessage */
export function formatUpdateReadyTitle(version: string): string {
  const v = version.trim()
  return v ? `新版本 v${v} 已就绪` : '新版本已就绪'
}

/** 托盘菜单：重启以完成更新 */
export function formatTrayRestartLabel(version: string): string {
  const v = version.trim()
  return v ? `重启以完成更新（v${v}）` : '重启以完成更新'
}
