/** 从主进程 IPC 返回对象中取 `message`，用于列表/操作失败提示 */
export function ipcResultMessage(result: unknown, fallback: string): string {
  if (result && typeof result === 'object' && 'message' in result) {
    const m = (result as { message: unknown }).message
    if (typeof m === 'string') {
      const t = m.trim()
      if (t) return t
    }
  }
  return fallback
}
