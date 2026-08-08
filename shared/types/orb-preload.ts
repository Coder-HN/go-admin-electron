export type OrbBounds = { x: number; y: number; width: number; height: number }

/** 与 preload/orb.ts 暴露的 orbAPI 一致，供悬浮球渲染进程使用 */
export interface OrbPreloadAPI {
  getWindowBounds: () => Promise<OrbBounds | null>
  getOrbWorkArea: () => Promise<OrbBounds | null>
  setWindowBounds: (bounds: OrbBounds) => Promise<void>
  moveWindow?: (x: number, y: number, width?: number, height?: number) => void
  resizeWindow?: (bounds: OrbBounds) => void
  setWorkbenchWidthPref?: (width: number) => Promise<{ ok?: boolean; width?: number } | null>
  setWindowOpacity: (alpha: number) => Promise<void>
  clampWindowToDisplay: () => Promise<void>
  toggleWorkbench: () => Promise<{ ok?: boolean; visible?: boolean } | null>
  isWorkbenchVisible: () => Promise<{ ok?: boolean; visible?: boolean } | null>
  onWorkbenchVisibility?: (callback: (payload: { visible: boolean }) => void) => () => void
  hideOrb: () => Promise<void>
  quitApplication: () => Promise<void>
  requestQuitConfirmation: () => Promise<void>
  setOrbMouseForward: (forward: boolean) => Promise<void>
  setOrbInteractionLock: (locked: boolean) => Promise<void>
  setOrbMenuExpanded: (expanded: boolean) => Promise<void>
  onOrbHoverChanged: (callback: (payload: { expanded: boolean }) => void) => () => void
  openExternalUrl: (url: string) => Promise<void>
  startTicketLogin: () => Promise<{ ok?: boolean; message?: string } | null>
  fetchUserProfile: () => Promise<UserProfileResult | null>
  logout: () => Promise<void>
  onLoginSuccess: (callback: (token: string) => void) => () => void
  onLoginLogout: (callback: () => void) => () => void
  notifyOrbPetStyleChanged: (styleId: string) => void
  onOrbPetStyleChanged: (callback: (styleId: string) => void) => () => void
  /** 聚焦主窗口并在左侧选中 navId */
  focusMainWindowSelectNav: (
    navId: string,
  ) => Promise<{ ok: true } | { ok: false; message?: string } | null>
}

export interface UserProfileResult {
  loggedIn?: boolean
  ok?: boolean
  name?: string
  avatar?: string
  message?: string
}
