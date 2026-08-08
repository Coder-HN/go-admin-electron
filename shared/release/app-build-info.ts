/**
 * 关于页元信息（构建时从 package.json + release-build.meta.json 注入）。
 *
 * - 版本：发版号（package.json semver）
 * - 日期：publish:release 写入的 publishedAt（须 version 与 package.json 一致）
 * - 校验码：运行时由主进程对本机 Squirrel full.nupkg 计算 SHA-1（见 getAboutInfo IPC）
 */
export type AppBuildInfo = {
  version: string
  /** ISO 8601；无匹配 meta 时 dev 回退为构建时刻 */
  publishedAt: string
}

declare const __APP_BUILD_INFO__: AppBuildInfo | undefined

const DEV_BUILD_INFO: AppBuildInfo = {
  version: 'dev',
  publishedAt: new Date().toISOString(),
}

export function getAppBuildInfo(): AppBuildInfo {
  if (typeof __APP_BUILD_INFO__ !== 'undefined' && __APP_BUILD_INFO__) {
    return __APP_BUILD_INFO__
  }
  return DEV_BUILD_INFO
}

/** 关于页「日期」行：发版时间的本地展示 YYYY/M/D H:mm:ss */
export function formatPublishedAt(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const y = d.getFullYear()
  const m = d.getMonth() + 1
  const day = d.getDate()
  const h = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  const s = String(d.getSeconds()).padStart(2, '0')
  return `${y}/${m}/${day} ${h}:${min}:${s}`
}

/** @deprecated 使用 formatPublishedAt */
export const formatCommitDateTime = formatPublishedAt
