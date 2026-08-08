import { useCallback, useEffect, useRef, useState } from 'react'

/** 短暂气泡提示默认展示时长（约 1～2s） */
const DEFAULT_TOAST_MS = 1800

export type EphemeralToastKind = 'info' | 'success' | 'danger' | 'warning'

export type EphemeralToastState = {
  message: string
  kind: EphemeralToastKind
}

export function useEphemeralToast(defaultDurationMs = DEFAULT_TOAST_MS) {
  const [toast, setToast] = useState<EphemeralToastState | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const dismissToast = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    setToast(null)
  }, [])

  const showToast = useCallback(
    (text: string, durationMs?: number, kind: EphemeralToastKind = 'danger') => {
      if (timerRef.current) clearTimeout(timerRef.current)
      const t = String(text ?? '').trim()
      if (!t) {
        dismissToast()
        return
      }
      setToast({ message: t, kind })
      timerRef.current = setTimeout(() => {
        setToast(null)
        timerRef.current = null
      }, durationMs ?? defaultDurationMs)
    },
    [defaultDurationMs, dismissToast],
  )

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  return { toast, showToast, dismissToast }
}

export function ephemeralToastBubbleClass(
  styles: Record<string, string>,
  kind: EphemeralToastKind,
  extraClasses?: string | string[],
): string {
  const base = styles.toastBubble
  const variant =
    kind === 'success'
      ? styles.toastBubbleSuccess
      : kind === 'info'
        ? styles.toastBubbleInfo
        : kind === 'warning'
          ? styles.toastBubbleWarning
          : ''
  const extras = Array.isArray(extraClasses)
    ? extraClasses.filter(Boolean).join(' ')
    : (extraClasses ?? '')
  return [base, variant, extras].filter(Boolean).join(' ')
}
