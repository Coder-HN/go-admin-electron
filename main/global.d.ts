/** 
 * global：`globalThis.userToken` 类型（运行时由 auth-session 写入）。`export {}` 便于 `declare global`。 
 */
declare global {
  // eslint-disable-next-line no-var
  var userToken: string | undefined
}

export {}
