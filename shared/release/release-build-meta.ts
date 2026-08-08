/**
 * 发版构建元数据（由 publish-release.mjs 写入，vite 构建时读取）。
 */
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export type ReleaseBuildMeta = {
  version: string
  /** ISO 8601，发版脚本执行时刻 */
  publishedAt: string
}

export const RELEASE_BUILD_META_REL = 'config/release-build.meta.json'

export function parseReleaseBuildMetaJson(raw: string): ReleaseBuildMeta | null {
  try {
    const j = JSON.parse(raw) as ReleaseBuildMeta
    const version = String(j?.version ?? '').trim()
    const publishedAt = String(j?.publishedAt ?? '').trim()
    if (!version || !publishedAt) return null
    return { version, publishedAt }
  } catch {
    return null
  }
}

export function readReleaseBuildMetaFile(metaPath: string): ReleaseBuildMeta | null {
  if (!existsSync(metaPath)) return null
  try {
    return parseReleaseBuildMetaJson(readFileSync(metaPath, 'utf8'))
  } catch {
    return null
  }
}

/** 仅当 meta.version 与当前发版号一致时采用 publishedAt */
export function resolvePublishedAtForVersion(
  version: string,
  metaPath = resolve(process.cwd(), RELEASE_BUILD_META_REL),
): string | null {
  const meta = readReleaseBuildMetaFile(metaPath)
  if (!meta || meta.version !== version) return null
  return meta.publishedAt
}
