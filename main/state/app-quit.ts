/** 为 Squirrel quitAndInstall 退出：跳过窗口 close 拦截（如 orb-workbench 的 hide-on-close） */
let quittingForUpdate = false

export function isQuittingForUpdate(): boolean {
  return quittingForUpdate
}

export function beginQuittingForUpdate(): void {
  quittingForUpdate = true
}

export function resetQuittingForUpdate(): void {
  quittingForUpdate = false
}
