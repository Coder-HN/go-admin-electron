/**
 * 悬浮球 Workbench 独立窗口（无悬浮球，可拖动）
 */
import { useCallback, useEffect, useRef } from 'react'
import {
  orbWorkbenchCardWidth,
  orbWorkbenchMaxWidth,
  orbWorkbenchMinWidth,
  PRODUCT_BRAND,
} from '@config/default'
import { OrbChat } from '../orb/OrbChat'
import '../orb/styles/shell.css'
import '../orb/styles/orb-tokens.css'
import '../styles/tokens.css'
import '../styles/scrollbar.css'
import '../orb/styles/workbench-card.css'

const DRAG_THRESHOLD = 8
const WB_WIDTH_STORAGE_KEY = 'orb-workbench-width'

function clampWorkbenchWidth(width: number): number {
  return Math.round(Math.min(orbWorkbenchMaxWidth, Math.max(orbWorkbenchMinWidth, width)))
}

function saveWorkbenchWidth(width: number): void {
  const w = clampWorkbenchWidth(width)
  try {
    window.localStorage.setItem(WB_WIDTH_STORAGE_KEY, String(w))
  } catch {
    /* ignore */
  }
  void window.orbAPI?.setWorkbenchWidthPref?.(w)
}

export function WorkbenchApp() {
  const rootRef = useRef<HTMLDivElement>(null)
  const api = window.orbAPI

  const headerDragDown = useRef(false)
  const dragActive = useRef(false)
  const resizeEdge = useRef<'left' | 'right' | null>(null)
  const resizeActive = useRef(false)
  const pressScreen = useRef<{ x: number; y: number } | null>(null)
  const pressWinPos = useRef<{ x: number; y: number } | null>(null)
  const pressWinSize = useRef<{ w: number; h: number } | null>(null)
  const pendingDragPos = useRef<{ x: number; y: number } | null>(null)
  const pendingResize = useRef<{ x: number; y: number; w: number; h: number } | null>(null)
  const dragRaf = useRef(0)
  const resizeRaf = useRef(0)

  const onCloseWorkbench = useCallback(() => {
    void api?.toggleWorkbench?.()
  }, [api])

  useEffect(() => {
    const flushDragMove = () => {
      dragRaf.current = 0
      const pos = pendingDragPos.current
      const size = pressWinSize.current
      if (!pos || !size) return
      pendingDragPos.current = null
      api?.moveWindow?.(pos.x, pos.y, size.w, size.h)
    }

    const flushResize = () => {
      resizeRaf.current = 0
      const bounds = pendingResize.current
      if (!bounds) return
      pendingResize.current = null
      api?.resizeWindow?.({
        x: bounds.x,
        y: bounds.y,
        width: bounds.w,
        height: bounds.h,
      })
    }

    const up = (e: PointerEvent) => {
      if (e.button !== 0) return
      const didDrag = dragActive.current
      const didResize = resizeActive.current
      headerDragDown.current = false
      dragActive.current = false
      resizeEdge.current = null
      resizeActive.current = false
      pressScreen.current = null
      pressWinPos.current = null
      pressWinSize.current = null
      pendingDragPos.current = null
      pendingResize.current = null
      if (dragRaf.current) {
        cancelAnimationFrame(dragRaf.current)
        dragRaf.current = 0
      }
      if (resizeRaf.current) {
        cancelAnimationFrame(resizeRaf.current)
        resizeRaf.current = 0
      }
      rootRef.current?.classList.remove('is-dragging', 'is-resizing')
      if (didDrag || didResize) {
        void (async () => {
          await api?.clampWindowToDisplay?.()
          if (didResize) {
            const b = await api?.getWindowBounds?.()
            if (b?.width) saveWorkbenchWidth(b.width)
          }
        })()
      }
    }

    const move = (e: PointerEvent) => {
      if (e.buttons !== 1 || !pressScreen.current) return

      if (resizeEdge.current) {
        if (!pressWinPos.current || !pressWinSize.current) return
        const dx = Math.abs(e.screenX - pressScreen.current.x)
        const dy = Math.abs(e.screenY - pressScreen.current.y)
        if (!resizeActive.current && dx + dy >= DRAG_THRESHOLD) {
          resizeActive.current = true
          rootRef.current?.classList.add('is-resizing')
        }
        if (!resizeActive.current) return
        const deltaX = e.screenX - pressScreen.current.x
        let newW = pressWinSize.current.w
        let newX = pressWinPos.current.x
        if (resizeEdge.current === 'right') {
          newW = clampWorkbenchWidth(pressWinSize.current.w + deltaX)
        } else {
          newW = clampWorkbenchWidth(pressWinSize.current.w - deltaX)
          newX = pressWinPos.current.x + pressWinSize.current.w - newW
        }
        pendingResize.current = {
          x: newX,
          y: pressWinPos.current.y,
          w: newW,
          h: pressWinSize.current.h,
        }
        if (!resizeRaf.current) {
          resizeRaf.current = requestAnimationFrame(flushResize)
        }
        return
      }

      if (!headerDragDown.current) return
      if (!pressWinPos.current) return
      const dx = Math.abs(e.screenX - pressScreen.current.x)
      const dy = Math.abs(e.screenY - pressScreen.current.y)
      if (!dragActive.current && dx + dy >= DRAG_THRESHOLD) {
        dragActive.current = true
        rootRef.current?.classList.add('is-dragging')
      }
      if (!dragActive.current) return
      const nx = pressWinPos.current.x + (e.screenX - pressScreen.current.x)
      const ny = pressWinPos.current.y + (e.screenY - pressScreen.current.y)
      pendingDragPos.current = { x: nx, y: ny }
      if (!dragRaf.current) {
        dragRaf.current = requestAnimationFrame(flushDragMove)
      }
    }

    window.addEventListener('pointerup', up)
    window.addEventListener('pointermove', move)
    return () => {
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointermove', move)
      if (dragRaf.current) cancelAnimationFrame(dragRaf.current)
      if (resizeRaf.current) cancelAnimationFrame(resizeRaf.current)
    }
  }, [api])

  const captureWinGeometry = useCallback(async () => {
    const b = await api?.getWindowBounds?.()
    if (!b || (!headerDragDown.current && !resizeEdge.current)) return
    pressWinPos.current = { x: b.x, y: b.y }
    pressWinSize.current = { w: b.width, h: b.height }
  }, [api])

  const onHeaderPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0) return
      if ((e.target as HTMLElement).closest('button')) return
      e.currentTarget.setPointerCapture(e.pointerId)
      headerDragDown.current = true
      dragActive.current = false
      pressScreen.current = { x: e.screenX, y: e.screenY }
      void captureWinGeometry()
    },
    [captureWinGeometry],
  )

  const onResizePointerDown = useCallback(
    (edge: 'left' | 'right') => (e: React.PointerEvent) => {
      if (e.button !== 0) return
      e.preventDefault()
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
      resizeEdge.current = edge
      resizeActive.current = false
      pressScreen.current = { x: e.screenX, y: e.screenY }
      void captureWinGeometry()
    },
    [captureWinGeometry],
  )

  return (
    <div ref={rootRef} className="root expanded workbench-window">
      <div
        className="workbench-resize-handle workbench-resize-handle--left orb-interactive"
        aria-hidden="true"
        onPointerDown={onResizePointerDown('left')}
      />
      <div
        className="workbench-resize-handle workbench-resize-handle--right orb-interactive"
        aria-hidden="true"
        onPointerDown={onResizePointerDown('right')}
      />
      <div className="orb-shell">
        <aside
          id="workbench-card"
          className="workbench-card orb-interactive"
          aria-hidden={false}
        >
          <div className="workbench-inner workbench-inner--has-result workbench-inner--fengou-orb">
            <header
              className="workbench-header workbench-header--fengou-orb orb-interactive"
              aria-label={PRODUCT_BRAND.displayName}
              onPointerDown={onHeaderPointerDown}
            >
              <div className="workbench-header-toolbar">
                <div className="workbench-toolbar-nav">
                  <span className="workbench-tab is-active">工作台</span>
                </div>
                <button
                  type="button"
                  className="workbench-header-close-btn orb-interactive"
                  title="关闭工作台"
                  aria-label="关闭工作台"
                  onClick={onCloseWorkbench}
                >
                  ×
                </button>
              </div>
            </header>
            <div className="workbench-viewport">
              <OrbChat />
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
