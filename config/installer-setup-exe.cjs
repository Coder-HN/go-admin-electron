const brand = require('./product-brand.json')

/** Squirrel Setup.exe 文件名；{version} 替换为 package.json 的 semver */
function formatInstallerSetupExe(version) {
  const v = String(version ?? '').trim()
  if (!v) {
    throw new Error('formatInstallerSetupExe: version 不能为空')
  }
  const pattern =
    brand.installerSetupExePattern || 'FengouAI_{version}_x64-setup.exe'
  return pattern.replace(/\{version\}/g, v)
}

function formatNsisSetupExe(version) {
  const v = String(version ?? '').trim()
  if (!v) throw new Error('formatNsisSetupExe: version 不能为空')
  const pattern = brand.nsisSetupExePattern || 'FengouAI_{version}_Setup.exe'
  return pattern.replace(/\{version\}/g, v)
}

module.exports = { formatInstallerSetupExe, formatNsisSetupExe }
