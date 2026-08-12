import { PRODUCT_BRAND } from './brand'
import pkg from '../package.json'

// 登录页与主界面展示用产品名（展示名与图标见 config/product-brand.json）
export const APP_CONFIG = {
  name: 'ai-win',
  displayName: PRODUCT_BRAND.displayName,
  /** 标题栏等品牌区小图（与 tray.icon 一致） */
  displayIcon: PRODUCT_BRAND.logoAssetPath,
  version: pkg.version,
  /** Windows 任务栏分组与图标关联（需与安装包 AppUserModelId 一致） */
  appUserModelId: 'com.fengou.ai-win',
}

export { PRODUCT_BRAND } from './brand'

// =============================================================================
// 环境（切换 local / prod 只改 ENV）
// =============================================================================
type AppEnv = 'local' | 'prod'

/** 本地联调 | 生产 */
const ENV: AppEnv = 'local'

const ENV_PRESETS = {
  local: {
    baseUrl: 'http://localhost:8000',
    cdnPublic: 'http://l0.fengou206.com',
    cdnLocalRoot: 'C:/usr/local/webdata/cdn',
  },
  prod: {
    baseUrl: 'http://localhost:8000',
    cdnPublic: 'http://l0.fengou206.com',
    cdnLocalRoot: '/usr/local/webdata/cdn',
  },
} as const satisfies Record<AppEnv, { baseUrl: string; cdnPublic: string; cdnLocalRoot: string }>

const env = ENV_PRESETS[ENV]
const DEFAULT_NSIS_FEED_URL = 'http://l0.fengou206.com/desktop/ai-win/releases/win32-nsis'

export const APP_ENV = ENV
export const BASE_URL = env.baseUrl
export const CDN_PUBLIC_BASE = env.cdnPublic
export const CDN_LOCAL_ROOT = env.cdnLocalRoot

// =============================================================================
// 登录（go-admin Ticket SSO）
// =============================================================================
export const loginTicketCreateApi = `${BASE_URL}/api/v1/sso/ticket`
export const loginTicketStatusApi = `${BASE_URL}/api/v1/sso/ticket/poll`
export const loginWebBaseUrl = `${BASE_URL}/api/v1/sso/ticket/auth`
export const loginPollIntervalMs = 2000
export const loginPollTimeoutMs = 300000
export const userInfoApi = `${BASE_URL}/api/v1/getinfo`
export const authTokenPersistDays = 30

/** Agent 快捷提问（经控制面，勿直连 mini-agent） */
export const agentChatApi = `${BASE_URL}/api/v1/agent/chat`
/** Web 会话轨迹页（可选外链；空则 UI 不展示入口） */
export const webSessionTrailBase =
  ENV === 'local'
    ? 'http://localhost:9528/agent/session-trail'
    : ''

export const display = {
  fallback: {
    x: 0,
    y: 0,
    width: 1920,
    height: 1080,
  },
}

/** 悬浮球 Workbench 窗口默认宽度（与 main/windows/orb-workbench 一致） */
export const orbWorkbenchCardWidth = 460
export const orbWorkbenchMinWidth = 360
export const orbWorkbenchMaxWidth = 680

/**
 * 悬浮球舞台与子球布局像素（BrowserWindow bounds、hover-tracker、OrbApp CSS 变量共用；
 * 修改需同步 renderer/orb/styles 中的 fallback 值）。
 */
export const orbLayout = {
  stageW: 168,
  stageH: 180,
  petW: 116,
  petH: 116,
  petBottom: 14,
  fanR: 72,
  subSize: 42,
  menuCapturePad: 14,
} as const

/** 悬浮球调试项（非 UI 尺寸） */
export const orb = {
  debug: {
    openDevTools: false,
    logWebContentsErrors: true,
  },
  layout: orbLayout,
}

export const tray = {
  /** 系统托盘用小图 PNG */
  icon: PRODUCT_BRAND.logoAssetPath,
}

/** 任务栏 / exe 图标（Windows 请用 .ico，相对项目根目录） */
export const appIcon = PRODUCT_BRAND.appIconPath

export const WINDOW_CONFIG = {
  width: 1200,
  height: 800,
  minWidth: 800,
  minHeight: 600,
}

// =============================================================================
// 自动更新（electron-updater + NSIS generic feed）
// =============================================================================
export const UPDATE_CONFIG = {
  /** electron-updater generic provider 根 URL（其下须有 latest.yml） */
  nsisFeedUrl:
    (typeof process !== 'undefined' &&
      process.env?.FENGOU_NSIS_FEED_URL?.trim()) ||
    DEFAULT_NSIS_FEED_URL,
  checkDelayMs: 15_000,
  recheckIntervalMs: 60 * 60 * 1000,
  skipCheckWithinMsAfterInstall: 60 * 60 * 1000,
}

export const LOGIN_WINDOW_CONFIG = {
  width: 448,
  height: 540,
  minWidth: 400,
  minHeight: 480,
}

// =============================================================================
// 聚合导出
// =============================================================================
export const winLegacyConfig = {
  BASE_URL,
  loginTicketCreateApi,
  loginTicketStatusApi,
  loginWebBaseUrl,
  loginPollIntervalMs,
  loginPollTimeoutMs,
  userInfoApi,
  display,
  orb,
  tray,
} as const
