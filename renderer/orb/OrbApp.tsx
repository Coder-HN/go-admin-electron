/**
 * 悬浮球窗口：萌宠主球 + hover 子球；workbench 为独立 BrowserWindow
 * hover 展开/收起由主进程 orb-hover-tracker 按屏幕坐标检测萌宠区域后推送。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './styles/shell.css'
import './styles/orb-tokens.css'
import './styles/orb-components.css'
import './styles/orb-quick-actions.css'
import { PRODUCT_BRAND } from '@config/brand'
import { orbLayout } from '@config/default'
import { OrbIconChat, OrbIconClose } from './OrbMenuIcons'
import { OrbPet, resolveOrbPetVisualState, useOrbPetWorking } from './OrbPet'

const DRAG_THRESHOLD = 8

export function OrbApp() {
  const rootRef = useRef<HTMLDivElement>(null)
  const [quickOpen, setQuickOpen] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const petWorking = useOrbPetWorking()

  const petVisualState = useMemo(
    () =>
      resolveOrbPetVisualState({
        dragging: isDragging,
        working: petWorking,
        hovering: quickOpen,
      }),
    [isDragging, petWorking, quickOpen],
  )

  const mainPointerDown = useRef(false)
  const dragActive = useRef(false)
  const pressScreen = useRef<{ x: number; y: number } | null>(null)
  const pressWinPos = useRef<{ x: number; y: number } | null>(null)
  const pressWinSize = useRef<{ w: number; h: number } | null>(null)
  const ignoreNextMainClick = useRef(false)

  const api = window.orbAPI

  const collapseMenu = useCallback(() => {
    void api?.setOrbMenuExpanded?.(false)
  }, [api])

  const clampBallToDisplay = useCallback(async () => {
    await api?.clampWindowToDisplay?.()
  }, [api])

  const toggleWorkbench = useCallback(async () => {
    collapseMenu()
    await api?.toggleWorkbench?.()
  }, [api, collapseMenu])

  useEffect(() => {
    const offHover = api?.onOrbHoverChanged?.((payload) => {
      setQuickOpen(payload.expanded)
    })
    return () => offHover?.()
  }, [api])

  useEffect(() => {
    const offVis = api?.onWorkbenchVisibility?.((payload) => {
      if (payload.visible) collapseMenu()
    })
    return () => offVis?.()
  }, [api, collapseMenu])

  useEffect(() => {
    void (async () => {
      try {
        await clampBallToDisplay()
        await api?.setWindowOpacity?.(1)
      } catch {
        /* ignore */
      }
    })()
  }, [api, clampBallToDisplay])

  useEffect(() => {
    const up = (e: PointerEvent) => {
      if (e.button !== 0) return
      const didDrag = dragActive.current
      mainPointerDown.current = false
      void api?.setOrbInteractionLock?.(false)
      pressScreen.current = null
      pressWinPos.current = null
      pressWinSize.current = null
      dragActive.current = false
      setIsDragging(false)
      rootRef.current?.classList.remove('is-dragging')
      if (didDrag) ignoreNextMainClick.current = true
      if (didDrag && api) void clampBallToDisplay()
    }

    const move = (e: PointerEvent) => {
      if (!mainPointerDown.current || e.buttons !== 1) return
      if (!pressWinPos.current || !pressScreen.current || !pressWinSize.current) return
      const dx = Math.abs(e.screenX - pressScreen.current.x)
      const dy = Math.abs(e.screenY - pressScreen.current.y)
      if (dx + dy >= DRAG_THRESHOLD) {
        dragActive.current = true
        setIsDragging(true)
        rootRef.current?.classList.add('is-dragging')
      }
      if (!dragActive.current) return
      const nx = pressWinPos.current.x + (e.screenX - pressScreen.current.x)
      const ny = pressWinPos.current.y + (e.screenY - pressScreen.current.y)
      void api?.setWindowBounds?.({
        x: nx,
        y: ny,
        width: pressWinSize.current.w,
        height: pressWinSize.current.h,
      })
    }

    window.addEventListener('pointerup', up)
    window.addEventListener('pointermove', move)
    return () => {
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointermove', move)
    }
  }, [api, clampBallToDisplay])

  const onOrbPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0) return
      e.stopPropagation()
      mainPointerDown.current = true
      dragActive.current = false
      ignoreNextMainClick.current = false
      void api?.setOrbInteractionLock?.(true)
      pressScreen.current = { x: e.screenX, y: e.screenY }
      void (async () => {
        const b = await api?.getWindowBounds?.()
        if (!b || !mainPointerDown.current) return
        pressWinPos.current = { x: b.x, y: b.y }
        pressWinSize.current = { w: b.width, h: b.height }
      })()
    },
    [api],
  )

  const onOrbClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation()
      if (ignoreNextMainClick.current) {
        ignoreNextMainClick.current = false
        return
      }
      void toggleWorkbench()
    },
    [toggleWorkbench],
  )

  const onOrbClose = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      void api?.hideOrb?.()
    },
    [api],
  )

  return (
    <div
      ref={rootRef}
      className={`root collapsed ${quickOpen ? 'orb-quick-active' : ''}`}
      style={
        {
          '--orb-stage-w': `${orbLayout.stageW}px`,
          '--orb-stage-h': `${orbLayout.stageH}px`,
          '--orb-window-w': `${orbLayout.stageW}px`,
          '--orb-pet-w': `${orbLayout.petW}px`,
          '--orb-pet-h': `${orbLayout.petH}px`,
          '--orb-pet-bottom': `${orbLayout.petBottom}px`,
          '--orb-fan-r': `${orbLayout.fanR}px`,
          '--orb-sub-size': `${orbLayout.subSize}px`,
        } as React.CSSProperties
      }
    >
      <div className="orb-shell orb-shell--ball-only">
        <div className="orb-column">
          <div className="orb-row orb-row--main">
            <div className={`orb-cluster orb-interactive ${quickOpen ? 'is-open' : ''}`}>
              <div className="orb-cluster__stage">
                <button
                  type="button"
                  className="orb-sub orb-sub--workbench orb-interactive"
                  title="打开工作台"
                  aria-label="打开工作台"
                  aria-hidden={!quickOpen}
                  tabIndex={quickOpen ? 0 : -1}
                  onClick={(e) => {
                    e.stopPropagation()
                    void toggleWorkbench()
                  }}
                >
                  <OrbIconChat />
                </button>
                <button
                  type="button"
                  className="orb-sub orb-sub--close orb-interactive"
                  id="orb-close"
                  title="关闭（可从托盘再打开）"
                  aria-label="关闭悬浮球"
                  aria-hidden={!quickOpen}
                  tabIndex={quickOpen ? 0 : -1}
                  onClick={onOrbClose}
                >
                  <OrbIconClose />
                </button>
                <div className="orb-cluster__main">
                  <button
                    type="button"
                    className="orb orb-main orb-main--pet"
                    id="orb-main"
                    aria-label={PRODUCT_BRAND.displayName}
                    title="单击打开/关闭工作台 · 拖动移位"
                    onPointerDown={onOrbPointerDown}
                    onClick={onOrbClick}
                  >
                    <OrbPet visualState={petVisualState} alt={PRODUCT_BRAND.displayName} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
