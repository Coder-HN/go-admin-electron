'use strict'

/**
 * 打包后嵌入 exe 图标（不依赖 winCodeSign，避免 Windows 解压符号链接需管理员权限）。
 */
const { existsSync } = require('node:fs')
const path = require('node:path')

module.exports = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return

  const exeName = context.packager.config.win?.executableName || 'ai-win'
  const exePath = path.join(context.appOutDir, `${exeName}.exe`)
  const iconPath = path.join(context.packager.info.buildResourcesDir, 'tray.ico')

  if (!existsSync(exePath)) {
    console.warn(`[after-pack] skip icon: exe not found ${exePath}`)
    return
  }
  if (!existsSync(iconPath)) {
    console.warn(`[after-pack] skip icon: ${iconPath}`)
    return
  }

  const { rcedit } = require('rcedit')
  await rcedit(exePath, { icon: iconPath })
  console.log(`[after-pack] embedded icon -> ${exePath}`)
}
