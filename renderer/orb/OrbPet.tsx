import { useCallback, useEffect, useRef, useState } from 'react'
import { DotLottie } from '@lottiefiles/dotlottie-web'
import dotlottieWasmUrl from '../../node_modules/@lottiefiles/dotlottie-web/dist/dotlottie-player.wasm?url'
import './styles/orb-pet.css'

// 自托管 WASM，避免默认走 CDN；须在首个 DotLottie 实例前设置
DotLottie.setWasmUrl(dotlottieWasmUrl)

// ── 样式配置（改大小调 zoom；改弹窗预览尺寸调 ORB_PET_PREVIEW_PX）────────────────

export type OrbPetStyleId =
  | 'astronaut-cat'
  | 'white-black-cat'
  | 'black-cat'
  | 'flirting-dog'
  | 'cute-tiger'

const STORAGE_KEY = 'orb-pet-style-v1'
const DEFAULT_STYLE: OrbPetStyleId = 'flirting-dog'
const REF_SIZE = 512

/** 样式选择弹窗里的预览边长（px） */
export const ORB_PET_PREVIEW_PX = 68

export const ORB_PET_STYLE_OPTIONS: ReadonlyArray<{ id: OrbPetStyleId; label: string }> = [
  { id: 'flirting-dog', label: '探头柴犬' },
  { id: 'astronaut-cat', label: '宇航猫咪' },
  { id: 'white-black-cat', label: '比心白猫' },
  { id: 'black-cat', label: '慵懒黑猫' },
  { id: 'cute-tiger', label: '憨憨虎崽' },
]

const LOTTIE_SIZE: Record<OrbPetStyleId, { w: number; h: number }> = {
  'astronaut-cat': { w: 1080, h: 1080 },
  'white-black-cat': { w: 750, h: 750 },
  'black-cat': { w: 280, h: 200 },
  'flirting-dog': { w: 512, h: 512 },
  'cute-tiger': { w: 1400, h: 1400 },
}

const STYLE_TUNE: Record<
  OrbPetStyleId,
  { zoom: number; anchor: 'bottom' | 'center'; fit: 'meet' | 'slice' }
> = {
  'flirting-dog': { zoom: 1, anchor: 'bottom', fit: 'meet' },
  'astronaut-cat': { zoom: 2.1, anchor: 'bottom', fit: 'meet' },
  'white-black-cat': { zoom: 1.2, anchor: 'bottom', fit: 'meet' },
  'black-cat': { zoom: 0.8, anchor: 'bottom', fit: 'meet' },
  'cute-tiger': { zoom: 2.5, anchor: 'bottom', fit: 'meet' },
}

const LOTTIE_LOADERS: Record<OrbPetStyleId, () => Promise<Record<string, unknown>>> = {
  'astronaut-cat': () =>
    import('@assets/orb/pet/astronaut-cat.json').then((m) => m.default as Record<string, unknown>),
  'white-black-cat': () =>
    import('@assets/orb/pet/white-black-cat.json').then((m) => m.default as Record<string, unknown>),
  'black-cat': () =>
    import('@assets/orb/pet/black-cat.json').then((m) => m.default as Record<string, unknown>),
  'flirting-dog': () =>
    import('@assets/orb/pet/flirting-dog.json').then((m) => m.default as Record<string, unknown>),
  'cute-tiger': () =>
    import('@assets/orb/pet/cute-tiger.json').then((m) => m.default as Record<string, unknown>),
}

function readStoredStyle(): OrbPetStyleId {
  try {
    const id = localStorage.getItem(STORAGE_KEY)?.trim() ?? ''
    if (ORB_PET_STYLE_OPTIONS.some((o) => o.id === id)) return id as OrbPetStyleId
  } catch {
    /* ignore */
  }
  return DEFAULT_STYLE
}

function normalizeStyle(raw: unknown): OrbPetStyleId {
  const id = typeof raw === 'string' ? raw.trim() : ''
  if (ORB_PET_STYLE_OPTIONS.some((o) => o.id === id)) return id as OrbPetStyleId
  return DEFAULT_STYLE
}

function displayScale(id: OrbPetStyleId): number {
  const { w, h } = LOTTIE_SIZE[id]
  return (REF_SIZE / Math.max(w, h)) * STYLE_TUNE[id].zoom
}

function dotLottieLayout(id: OrbPetStyleId): {
  fit: 'contain' | 'cover'
  align: [number, number]
} {
  const { anchor, fit } = STYLE_TUNE[id]
  return {
    fit: fit === 'slice' ? 'cover' : 'contain',
    align: anchor === 'center' ? [0.5, 0.5] : [0.5, 1],
  }
}

/** 取布局尺寸（不含 stage scale），透明 Electron 窗里 getBoundingClientRect 常为 0 */
function measureCanvasHost(canvas: HTMLCanvasElement): { w: number; h: number } {
  const viewport = canvas.closest('.orb-pet-viewport') as HTMLElement | null
  const container =
    (canvas.closest('.orb-pet-lottie__container') as HTMLElement | null) ??
    canvas.parentElement

  for (const el of [container, viewport, canvas.parentElement]) {
    if (!el) continue
    const w = el.clientWidth
    const h = el.clientHeight
    if (w >= 2 && h >= 2) return { w, h }
  }

  const rect = canvas.getBoundingClientRect()
  return {
    w: Math.max(1, Math.round(rect.width)),
    h: Math.max(1, Math.round(rect.height)),
  }
}

/** DotLottie 读 canvas 像素缓冲；显示尺寸仍由 CSS 100% 控制 */
function syncCanvasPixels(canvas: HTMLCanvasElement): { w: number; h: number } {
  const { w, h } = measureCanvasHost(canvas)
  const dpr = window.devicePixelRatio || 1
  canvas.width = Math.max(1, Math.round(w * dpr))
  canvas.height = Math.max(1, Math.round(h * dpr))
  return { w, h }
}

function applyOrbPetPlayback(
  player: DotLottie,
  visualState: OrbPetVisualState,
  reduceMotion: boolean,
): void {
  if (reduceMotion) {
    player.setFrame(0)
    player.pause()
    return
  }
  player.setSpeed(LOTTIE_SPEED[visualState])
  player.play()
}

// ── 跨窗口样式同步 ────────────────────────────────────────────────────────────

export function useOrbPetStyle(): {
  styleId: OrbPetStyleId
  setStyleId: (styleId: OrbPetStyleId) => void
} {
  const [styleId, setStyleIdState] = useState<OrbPetStyleId>(readStoredStyle)

  const applyStyleId = useCallback((next: unknown) => {
    setStyleIdState(normalizeStyle(next))
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) applyStyleId(e.newValue)
    }
    const sync = () => applyStyleId(readStoredStyle())
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', sync)
    const offChat = window.chatAPI?.onOrbPetStyleChanged?.((id) => applyStyleId(id))
    const offOrb = window.orbAPI?.onOrbPetStyleChanged?.((id) => applyStyleId(id))
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', sync)
      offChat?.()
      offOrb?.()
    }
  }, [applyStyleId])

  const setStyleId = useCallback((next: OrbPetStyleId) => {
    localStorage.setItem(STORAGE_KEY, next)
    setStyleIdState(next)
    const notify =
      window.chatAPI?.notifyOrbPetStyleChanged ?? window.orbAPI?.notifyOrbPetStyleChanged
    notify?.(next)
  }, [])

  return { styleId, setStyleId }
}

// ── 视觉状态 ──────────────────────────────────────────────────────────────────

export type OrbPetVisualState = 'idle' | 'hover' | 'drag' | 'working'

const LOTTIE_SPEED: Record<OrbPetVisualState, number> = {
  idle: 1,
  hover: 1.15,
  drag: 1.6,
  working: 1.25,
}

export function resolveOrbPetVisualState(input: {
  dragging: boolean
  working: boolean
  hovering: boolean
}): OrbPetVisualState {
  if (input.dragging) return 'drag'
  if (input.working) return 'working'
  if (input.hovering) return 'hover'
  return 'idle'
}

export function useOrbPetWorking(): boolean {
  return false
}

// ── Lottie 渲染 ───────────────────────────────────────────────────────────────

function OrbPetLottie({
  styleId,
  visualState,
}: {
  styleId: OrbPetStyleId
  visualState: OrbPetVisualState
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const playerRef = useRef<DotLottie | null>(null)
  const mountGenRef = useRef(0)
  const tune = STYLE_TUNE[styleId]
  const scale = displayScale(styleId)
  const [bundle, setBundle] = useState<{
    styleId: OrbPetStyleId
    data: Record<string, unknown>
  } | null>(null)
  const animationData = bundle?.styleId === styleId ? bundle.data : null
  const [reduceMotion, setReduceMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReduceMotion(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    let cancelled = false
    const requestStyle = styleId
    setBundle(null)
    void LOTTIE_LOADERS[requestStyle]()
      .then((data) => {
        if (cancelled || requestStyle !== styleId) return
        setBundle({ styleId: requestStyle, data: structuredClone(data) })
      })
      .catch((err) => console.warn('[OrbPet] load failed', requestStyle, err))
    return () => {
      cancelled = true
    }
  }, [styleId])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !animationData) return

    const mountGen = ++mountGenRef.current
    let player: DotLottie | null = null
    let resizeObserver: ResizeObserver | null = null
    let sizeObserver: ResizeObserver | null = null
    let cancelled = false
    let mounted = false

    const mountPlayer = () => {
      if (mounted || cancelled || mountGen !== mountGenRef.current) return
      const { w, h } = measureCanvasHost(canvas)
      if (w < 2 || h < 2) return
      mounted = true
      sizeObserver?.disconnect()
      sizeObserver = null

      syncCanvasPixels(canvas)
      player = new DotLottie({
        canvas,
        data: animationData,
        autoplay: false,
        loop: !reduceMotion,
        layout: dotLottieLayout(styleId),
        backgroundColor: 'transparent',
        renderConfig: {
          autoResize: true,
          // 透明 Electron 窗易被判定为 offscreen，默认 true 会冻住渲染
          freezeOnOffscreen: false,
        },
      })
      playerRef.current = player

      const onLoad = () => {
        if (cancelled || mountGen !== mountGenRef.current || !player) return
        applyOrbPetPlayback(player, visualState, reduceMotion)
      }

      player.addEventListener('load', onLoad)
      player.addEventListener('loadError', (e) =>
        console.warn('[OrbPet] loadError', styleId, e),
      )
      player.addEventListener('renderError', (e) =>
        console.warn('[OrbPet] renderError', styleId, e),
      )
      if (player.isLoaded) onLoad()

      resizeObserver = new ResizeObserver(() => {
        if (cancelled || mountGen !== mountGenRef.current || !player) return
        syncCanvasPixels(canvas)
        player.resize()
      })
      resizeObserver.observe(watchEl)
    }

    const watchEl =
      (canvas.closest('.orb-pet-viewport') as HTMLElement | null) ??
      canvas.parentElement ??
      canvas

    let raf2 = 0
    const raf1 = requestAnimationFrame(() => {
      if (cancelled || mountGen !== mountGenRef.current) return
      mountPlayer()
      if (mounted) return
      raf2 = requestAnimationFrame(() => {
        if (cancelled || mountGen !== mountGenRef.current) return
        mountPlayer()
        if (mounted || cancelled || mountGen !== mountGenRef.current) return
        sizeObserver = new ResizeObserver(() => mountPlayer())
        sizeObserver.observe(watchEl)
      })
    })

    return () => {
      cancelled = true
      cancelAnimationFrame(raf1)
      if (raf2) cancelAnimationFrame(raf2)
      sizeObserver?.disconnect()
      resizeObserver?.disconnect()
      player?.destroy()
      if (mountGen === mountGenRef.current) playerRef.current = null
    }
  }, [styleId, animationData, reduceMotion])

  useEffect(() => {
    const player = playerRef.current
    if (!player || !animationData || !player.isLoaded) return
    applyOrbPetPlayback(player, visualState, reduceMotion)
  }, [styleId, visualState, reduceMotion, animationData])

  return (
    <span
      className="orb-pet-lottie__stage"
      data-orb-pet-anchor={tune.anchor}
      style={{ transform: `scale(${scale})` }}
    >
      <div className="orb-pet-lottie__container">
        <canvas ref={canvasRef} className="orb-pet-lottie__canvas" />
      </div>
    </span>
  )
}

// ── 对外组件 ──────────────────────────────────────────────────────────────────

type OrbPetProps = {
  visualState: OrbPetVisualState
  alt: string
  /** 省略则用当前选中的样式；弹窗预览时传入固定 id */
  styleId?: OrbPetStyleId
  /** 固定像素尺寸（样式选择弹窗预览） */
  previewSizePx?: number
}

export function OrbPet({ visualState, alt, styleId: styleIdProp, previewSizePx }: OrbPetProps) {
  const { styleId: activeStyleId } = useOrbPetStyle()
  const styleId = styleIdProp ?? activeStyleId

  // 样式弹窗预览：与重构前 OrbPetViewport 一致，直接固定尺寸视口，不包 orb-pet 外壳
  if (previewSizePx != null) {
    return (
      <span
        className="orb-pet-viewport"
        style={{ width: previewSizePx, height: previewSizePx }}
        data-orb-pet-style={styleId}
        aria-hidden
      >
        <OrbPetLottie key={styleId} styleId={styleId} visualState={visualState} />
      </span>
    )
  }

  return (
    <span className={`orb-pet orb-pet--${visualState}`} aria-hidden="true">
      <span className="orb-pet-viewport" data-orb-pet-style={styleId}>
        <OrbPetLottie key={styleId} styleId={styleId} visualState={visualState} />
      </span>
      <span className="sr-only">{alt}</span>
    </span>
  )
}
