export const IPC_CHANNELS = {
  ORB_GET_VISIBLE: 'orb:get-visible',
  ORB_TOGGLE: 'orb:toggle',
  ORB_VISIBILITY_CHANGED: 'orb:visibility-changed',

  ORB_SET_BOUNDS: 'orb:set-bounds',
  ORB_SET_IGNORE_MOUSE: 'orb:set-ignore-mouse',

  AUTH_LOGIN: 'auth:login',
  AUTH_LOGOUT: 'auth:logout',
  AUTH_GET_USER: 'auth:get-user',
  /** 工作台快捷提问 → go-admin agent/chat */
  AUTH_AGENT_CHAT: 'auth:agent-chat',

  /** 登录窗在收到 login-success 后调用：关闭登录页并创建主窗口与悬浮球 */
  APP_LOGIN_COMPLETE: 'app:login-complete',

  WINDOW_MINIMIZE: 'window:minimize',
  WINDOW_MAXIMIZE: 'window:maximize',
  WINDOW_CLOSE: 'window:close',

  /** 悬浮球萌宠样式变更：主窗 / 悬浮球互相同步 */
  ORB_PET_STYLE_CHANGED: 'orb-pet:style-changed',

  /** 主进程 → 主窗口：切换左侧导航 */
  CHAT_SELECT_NAV: 'chat:select-nav',
  /** 悬浮球等 → 主进程：聚焦主窗口并下发 CHAT_SELECT_NAV */
  CHAT_FOCUS_SELECT_NAV: 'chat:focus-select-nav',

  /** 主进程 → 主窗口：检查到新版本（尚未下载，供关于页与左下角气泡） */
  APP_UPDATE_FOUND: 'app-update:found',
  /** 主进程 → 主窗口：新版本下载完成，提示左下角更新就绪条 */
  APP_UPDATE_READY: 'app-update:ready',
  /** 渲染 → 主进程：获取当前更新提示（已发现或已下载，用于左下角气泡） */
  APP_UPDATE_GET_OFFER: 'app-update:get-offer',
  /** 渲染 → 主进程：是否已下载可立即安装（托盘「重启以完成更新」） */
  APP_UPDATE_GET_PENDING: 'app-update:get-pending',
  /** 渲染 → 主进程：手动触发一次检查更新（与托盘菜单同源） */
  APP_UPDATE_CHECK: 'app-update:check',
  /** 渲染 → 主进程：开始下载已发现的新版本 */
  APP_UPDATE_DOWNLOAD: 'app-update:download',
  /** 渲染 → 主进程：立即重启并安装已下载的更新 */
  APP_UPDATE_INSTALL: 'app-update:install',
  /** 主进程 → 主窗口：检查结束（无更新 / 失败） */
  APP_UPDATE_STATUS: 'app-update:status',
  /** 主进程 → 主窗口：下载进度（percent 0–100） */
  APP_UPDATE_PROGRESS: 'app-update:progress',

  /** 渲染 → 主进程：关于页（本机 nupkg 校验码等） */
  APP_ABOUT_INFO: 'app-about:info',
} as const

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS]

export type UpdateKind = 'squirrel' | 'migration' | 'nsis'

/** 自动更新就绪载荷（主进程 → 渲染层） */
export type PendingUpdateInfo = {
  version: string
  kind?: UpdateKind
  releaseNotes?: string
  releaseName?: string
  downloadedAt?: number
  installerUrl?: string
  installerFilename?: string
  installerSizeBytes?: number
}

/** 主进程 → 渲染层：检查更新结果（无新版本 / 下载中 / 错误） */
export type AppUpdateStatusPayload =
  | { phase: 'not-available' }
  | { phase: 'downloading' }
  | { phase: 'error'; message: string }

/** 主进程 → 渲染层：下载进度 */
export type AppUpdateProgressPayload = {
  percent: number
  transferred?: number
  total?: number
}

/** 关于页：版本、发版日期、本机 full.nupkg SHA-1（与 RELEASES 第一列一致） */
export type AboutInfoPayload = {
  version: string
  publishedAt: string
  /** 无 Squirrel packages 目录或未找到当版 nupkg 时为 null */
  packageSha1: string | null
}

export interface ChatAPI {
  minimizeWindow: () => void
  maximizeWindow: () => void
  closeWindow: () => void
  /** 悬浮球是否正在显示 */
  getOrbVisible: () => Promise<boolean>
  /** 切换悬浮球显示并返回切换后是否可见 */
  toggleOrb: () => Promise<boolean>
  /** 主进程（托盘等）切换悬浮球时同步到渲染进程 */
  onOrbVisibilityChange: (callback: (visible: boolean) => void) => () => void

  /** Ticket 登录（主进程 create + 浏览器 + 轮询） */
  startTicketLogin: () => Promise<{ ok?: boolean; message?: string } | null>
  fetchUserProfile: () => Promise<import('./orb-preload').UserProfileResult | null>
  logout: () => Promise<void>
  onLoginSuccess: (callback: (token: string) => void) => () => void
  onLoginLogout: (callback: () => void) => () => void

  /** 通知其他窗口更新悬浮球萌宠样式（携带 styleId，避免跨窗 localStorage 时序问题） */
  notifyOrbPetStyleChanged: (styleId: string) => void
  onOrbPetStyleChanged: (callback: (styleId: string) => void) => () => void

  /**
   * 打开外部 http(s) 链接（桌面端无内置浏览器，引用来源链接需经主进程 shell.openExternal）。
   */
  openExternalUrl: (url: string) => Promise<{ ok?: boolean; message?: string } | null>

  /** 主窗口订阅：悬浮球等请求切换侧栏 navId */
  onChatSelectNavRequest: (callback: (navId: string) => void) => () => void

  /** 监听检查到新版本（尚未下载，左下角气泡与关于页提示） */
  onUpdateFound: (callback: (info: PendingUpdateInfo) => void) => () => void
  /** 监听新版本下载完成（可立即重启安装） */
  onUpdateReady: (callback: (info: PendingUpdateInfo) => void) => () => void
  /** 主窗加载完成时查询：是否有待展示的更新（已发现或已下载） */
  getUpdateOffer: () => Promise<PendingUpdateInfo | null>
  /** 是否已下载完成、可立即安装（托盘菜单） */
  getPendingUpdate: () => Promise<PendingUpdateInfo | null>
  /** 手动检查更新（仅查询版本，不自动下载） */
  checkForUpdates: () => Promise<{ ok: boolean; message?: string }>
  /** 开始下载已发现的新版本 */
  downloadUpdate: () => Promise<{ ok: boolean; message?: string }>
  /** 立即重启并安装已下载的更新 */
  installUpdate: () => Promise<{ ok: boolean; message?: string }>
  /** 监听下载进度 */
  onUpdateProgress: (callback: (payload: AppUpdateProgressPayload) => void) => () => void
  /** 监听检查结束：已是最新 / 下载中 / 出错 */
  onUpdateStatus: (callback: (payload: AppUpdateStatusPayload) => void) => () => void

  /** 关于页：本机已安装 nupkg 的 SHA-1 等 */
  getAboutInfo: () => Promise<AboutInfoPayload>
}

/** 启动登录页 preload 暴露的 API */
export interface LoginAPI {
  startTicketLogin: () => Promise<{ ok?: boolean; message?: string } | null>
  fetchUserProfile: () => Promise<import('./orb-preload').UserProfileResult | null>
  completeLoginShell: () => Promise<{ ok: boolean } | null>
  onLoginSuccess: (callback: (token: string) => void) => () => void
  onLoginLogout: (callback: () => void) => () => void
}
