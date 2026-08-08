#!/usr/bin/env node
/**
 * 发版辅助脚本（不替代 Forge，只做编排与校验）
 *
 * 流程：
 *   1. 校验 desktop/package.json `version` 已 bump（与上次 staging 比较，提示）
 *   2. 执行 `npm run make` 生成 Squirrel 产物
 *   3. 整理 out/publish-staging/ 目录：
 *        latest/<FengouAI_{version}_x64-setup.exe>  ← Setup.exe（用于落地页全量下载，见 product-brand.json）
 *        releases/win32/RELEASES               ← Squirrel feed
 *        releases/win32/<*-full.nupkg>         ← 当次全量包
 *        releases/win32/<*-delta.nupkg>（若有） ← 增量包
 *   4. 校验 RELEASES 中列出的 nupkg 在 staging 中均存在；版本号一致
 *   5. 打印 scp/rsync 与 curl 验证命令；不实际上传 CDN（密钥不入仓库）
 *
 * 用法：
 *   node scripts/publish-release.mjs                # 完整流程
 *   node scripts/publish-release.mjs --dry-run      # 仅打印将要做什么，不执行 make/复制
 *   node scripts/publish-release.mjs --skip-make    # 跳过 make，仅整理 staging（已有 out/make）
 */
import { execSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const { formatInstallerSetupExe, formatNsisSetupExe } = require('../config/installer-setup-exe.cjs')

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const RELEASE_BUILD_META = join(ROOT, 'config', 'release-build.meta.json')
const rawArgv = process.argv.slice(2)
const argv = new Set(rawArgv)
const dryRun = argv.has('--dry-run')
const skipMake = argv.has('--skip-make')

function parseTarget() {
  const eq = rawArgv.find((a) => a.startsWith('--target='))
  if (eq) return eq.split('=')[1]
  const idx = rawArgv.indexOf('--target')
  if (idx >= 0 && rawArgv[idx + 1]) return rawArgv[idx + 1]
  return 'nsis'
}
const target = parseTarget()

function log(level, msg) {
  const tag = level === 'err' ? '\u001b[31m[ERR]\u001b[0m' : level === 'warn' ? '\u001b[33m[WARN]\u001b[0m' : '\u001b[36m[INFO]\u001b[0m'
  console.log(`${tag} ${msg}`)
}

function readJson(p) {
  return JSON.parse(readFileSync(p, 'utf8'))
}

function run(cmd) {
  log('info', `$ ${cmd}`)
  if (dryRun) return
  execSync(cmd, { stdio: 'inherit', cwd: ROOT })
}

/** 与 shared/release/desktop-release.ts parseReleasesLineParts 保持一致 */
function parseReleasesLineParts(line) {
  const parts = String(line || '').trim().split(/\s+/)
  return {
    sha1: parts[0] || '',
    filename: parts[1] || '',
    lengthBytes: parts[2] ? Number(parts[2]) : 0,
  }
}

function writeReleaseBuildMeta(version) {
  const meta = { version, publishedAt: new Date().toISOString() }
  log('info', `写入发版元数据：${RELEASE_BUILD_META}`)
  log('info', JSON.stringify(meta))
  if (dryRun) return
  mkdirSync(dirname(RELEASE_BUILD_META), { recursive: true })
  writeFileSync(RELEASE_BUILD_META, `${JSON.stringify(meta, null, 2)}\n`, 'utf8')
}

function publishNsis() {
  const pkg = readJson(join(ROOT, 'package.json'))
  const version = String(pkg.version || '').trim()
  if (!version) {
    log('err', 'package.json 缺少 version')
    process.exit(1)
  }
  log('info', `NSIS 发版 v${version}`)
  writeReleaseBuildMeta(version)
  if (!skipMake) run('npm run make')
  const nsisDir = join(ROOT, 'out', 'make', 'nsis')
  if (!existsSync(nsisDir)) {
    log('err', `未找到 NSIS 产物：${nsisDir}`)
    process.exit(1)
  }
  const files = readdirSync(nsisDir)
  const setupName = formatNsisSetupExe(version)
  const setupExe = files.find((f) => f === setupName) || files.find((f) => /_Setup\.exe$/i.test(f))
  const latestYml = files.find((f) => f === 'latest.yml')
  const blockmap = files.find((f) => f.endsWith('.blockmap'))
  if (!setupExe || !latestYml) {
    log('err', `NSIS 产物不完整：${files.join(', ')}`)
    process.exit(1)
  }
  const staging = join(ROOT, 'out', 'publish-staging')
  const latestDir = join(staging, 'latest')
  const feedDir = join(staging, 'releases', 'win32-nsis')
  const migrationDir = join(feedDir, 'migration')
  if (!dryRun) {
    rmSync(staging, { recursive: true, force: true })
    mkdirSync(latestDir, { recursive: true })
    mkdirSync(feedDir, { recursive: true })
    mkdirSync(migrationDir, { recursive: true })
  }
  copy(join(nsisDir, setupExe), join(latestDir, setupExe))
  copy(join(nsisDir, latestYml), join(feedDir, 'latest.yml'))
  copy(join(nsisDir, setupExe), join(feedDir, setupExe))
  if (blockmap) copy(join(nsisDir, blockmap), join(feedDir, blockmap))
  copy(join(nsisDir, latestYml), join(migrationDir, 'latest.yml'))
  copy(join(nsisDir, setupExe), join(migrationDir, setupExe))
  const cdnBase = 'l1.fengou206.com:/usr/local/webdata/cdn/desktop/ai-win'
  log('info', '---- NSIS staging 完成 ----')
  console.log(`  rsync -avz '${feedDir}/' '${cdnBase}/releases/win32-nsis/'`)
  console.log(`  rsync -avz '${migrationDir}/' '${cdnBase}/releases/win32-nsis/migration/'`)
  console.log(`  rsync -avz '${latestDir}/' '${cdnBase}/latest/'`)
}

function main() {
  if (target === 'nsis') {
    publishNsis()
    return
  }

  const pkg = readJson(join(ROOT, 'package.json'))
  const version = String(pkg.version || '').trim()
  if (!version) {
    log('err', 'desktop/package.json 缺少 version')
    process.exit(1)
  }

  log('info', `当前版本：v${version}`)
  const installerSetupExe = formatInstallerSetupExe(version)
  log('info', `安装包文件名（落地页）：${installerSetupExe}`)
  log('warn', '请确认 desktop/package.json 版本已 bump（必须 > 已发布版本）')
  log('warn', '并同步 web_app/jimucc/Conf/config.php 中 DESKTOP_RELEASE.version / releaseNotes / publishedAt')

  // ---- 0. 发版元数据（供 vite prePackage 注入关于页「日期」） ----
  writeReleaseBuildMeta(version)

  // ---- 1. make ----
  if (!skipMake) {
    if (process.platform !== 'win32') {
      log(
        'warn',
        `当前平台 ${process.platform} 非 win32：electron-forge maker-squirrel 需要 wine 才能产 Squirrel 包；`,
      )
      log('warn', '建议在 Windows 上运行；macOS / Linux 可先用 --skip-make 仅整理已生成的 staging')
    }
    run('npm run make')
  } else {
    log('warn', '--skip-make：跳过 npm run make')
  }

  // ---- 2. 找到 Squirrel 产物目录 ----
  const squirrelDir = join(ROOT, 'out', 'make', 'squirrel.windows', 'x64')
  if (!existsSync(squirrelDir)) {
    log('err', `未找到 Squirrel 产物目录：${squirrelDir}`)
    log('err', '请先执行 npm run make 或检查 forge.config.js 输出路径')
    process.exit(1)
  }

  const filesInMake = readdirSync(squirrelDir)
  log('info', `out/make 产物：${filesInMake.join(', ')}`)

  const setupExeInMake =
    filesInMake.find((f) => f === installerSetupExe) ||
    filesInMake.find((f) => /-setup\.exe$/i.test(f)) ||
    filesInMake.find((f) => /Setup\.exe$/i.test(f))
  const releasesFile = filesInMake.find((f) => f === 'RELEASES')
  const fullNupkg = filesInMake.find((f) => /-full\.nupkg$/i.test(f))
  const deltaNupkg = filesInMake.find((f) => /-delta\.nupkg$/i.test(f))

  if (!setupExeInMake || !releasesFile || !fullNupkg) {
    log('err', `产物不完整：setup=${setupExeInMake} RELEASES=${releasesFile} full=${fullNupkg}`)
    process.exit(1)
  }
  if (setupExeInMake !== installerSetupExe) {
    log(
      'warn',
      `out/make 安装包为 ${setupExeInMake}，staging/latest 将重命名为 ${installerSetupExe}`,
    )
  }

  // ---- 3. 校验 RELEASES 中的 nupkg 与版本号 ----
  const releasesText = readFileSync(join(squirrelDir, releasesFile), 'utf8').trim()
  const releaseLines = releasesText.split(/\r?\n/).filter(Boolean)
  // RELEASES 行格式： <hash> <nupkg-name> <length>
  for (const line of releaseLines) {
    const { filename: name } = parseReleasesLineParts(line)
    if (!name) continue
    if (!filesInMake.includes(name)) {
      log('err', `RELEASES 引用了未在 out/make 中的包：${name}`)
      process.exit(1)
    }
    // full 包版本号校验（正则须与 shared/release/desktop-release.ts extractFullVersionFromNupkgName 一致）
    if (/-full\.nupkg$/i.test(name)) {
      const m = name.match(/-(\d[^-]*)-full\.nupkg$/i)
      if (m && m[1] !== version) {
        log(
          'err',
          `RELEASES 中 full 包版本 ${m[1]} 与 package.json ${version} 不一致；请重新 npm run make 后再 publish`,
        )
        process.exit(1)
      }
    }
  }
  log('info', `RELEASES 校验通过（${releaseLines.length} 行）`)

  // ---- 4. 整理 staging ----
  const staging = join(ROOT, 'out', 'publish-staging')
  const latestDir = join(staging, 'latest')
  const feedDir = join(staging, 'releases', 'win32')
  if (!dryRun) {
    rmSync(staging, { recursive: true, force: true })
    mkdirSync(latestDir, { recursive: true })
    mkdirSync(feedDir, { recursive: true })
  }

  // latest/ 固定为带版本号文件名（与 forge setupExe / 落地页下载一致）
  const latestTarget = join(latestDir, installerSetupExe)
  copy(join(squirrelDir, setupExeInMake), latestTarget)

  // releases/win32/
  copy(join(squirrelDir, releasesFile), join(feedDir, 'RELEASES'))
  copy(join(squirrelDir, fullNupkg), join(feedDir, fullNupkg))
  if (deltaNupkg) {
    copy(join(squirrelDir, deltaNupkg), join(feedDir, deltaNupkg))
  }

  // ---- 5. 打印下一步 ----
  const cdnBase = 'l1.fengou206.com:/usr/local/webdata/cdn/desktop/ai-win'
  log('info', '---- staging 完成 ----')
  log('info', `本地目录：${staging}`)
  log('info', `全量安装包：${join('latest', installerSetupExe)}`)
  log('info', '上传命令（人工执行，按你的服务器权限调整）：')
  console.log(`  rsync -avz --delete '${latestDir}/' '${cdnBase}/latest/'`)
  log(
    'warn',
    'releases/win32/ 勿用 --delete：需保留历史 nupkg 以支持 Squirrel delta 增量更新',
  )
  console.log(`  rsync -avz '${feedDir}/' '${cdnBase}/releases/win32/'`)
  log('info', '上传后冒烟（应返回 200）：')
  console.log(`  curl -I https://l1.fengou206.com/desktop/ai-win/releases/win32/RELEASES`)
  console.log(`  curl -I https://l1.fengou206.com/desktop/ai-win/releases/win32/${fullNupkg}`)
  console.log(
    `  curl -I https://l1.fengou206.com/desktop/ai-win/latest/${installerSetupExe}`,
  )
  log('info', '别忘了同步 web_app/jimucc/Conf/config.php 中 DESKTOP_RELEASE 与 desktop/CHANGELOG（如有）')
}

function copy(from, to) {
  log('info', `cp ${from} -> ${to}`)
  if (dryRun) return
  mkdirSync(dirname(to), { recursive: true })
  copyFileSync(from, to)
}

try {
  main()
} catch (err) {
  log('err', err?.stack || String(err))
  process.exit(1)
}
