/**
 * DevTools 开关（仅开发环境默认开启）
 *
 * 约定：
 * - 开发环境：存在 VITE_DEV_SERVER_URL（vite-plugin-electron dev 模式）或 NODE_ENV=development
 * - 环境变量 ELECTRON_DEVTOOLS=1 强制开启；=0 强制关闭
 */
export function isDevRuntime(): boolean {
  return !!process.env.VITE_DEV_SERVER_URL || process.env.NODE_ENV === 'development'
}

export function shouldOpenDevTools(defaultInDev = true): boolean {
  const env = process.env.ELECTRON_DEVTOOLS
  if (env === '0') return false
  if (env === '1') return true
  return isDevRuntime() ? defaultInDev : false
}

