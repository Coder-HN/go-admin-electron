/**
 * 窗口左下角固定槽位内的更新 UI（不可拖动）。
 *
 * - 发现新版本 → 卡片
 * - 点击「更新」→ 同槽位展开下载进度，可收起到紧凑条
 * - 下载完成 → 同槽位「更新已就绪」+ 安装 / 稍后
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  formatByteProgress,
  formatUpdateCardTitle,
  formatUpdateDownloadingMessage,
  formatUpdateDownloadingTitle,
  formatUpdateInstalledReadyMessage,
  formatUpdateInstalledReadyTitle,
  formatUpdateReadyMessage,
  isUpdateReadyToInstall,
} from '@shared/release/desktop-release'
import type { PendingUpdateInfo } from '@shared/types/ipc'
import styles from './update-ready-snackbar.module.css'

type UiPhase = 'discovered' | 'downloading' | 'ready'
type PanelSize = 'expanded' | 'compact'

function phaseFromOffer(offer: PendingUpdateInfo, userDownloading: boolean): UiPhase {
  if (isUpdateReadyToInstall(offer)) return 'ready'
  if (userDownloading) return 'downloading'
  return 'discovered'
}

export function UpdateReadySnackbar() {
  const [offer, setOffer] = useState<PendingUpdateInfo | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [phase, setPhase] = useState<UiPhase>('discovered')
  const [panelSize, setPanelSize] = useState<PanelSize>('expanded')
  const [userDownloading, setUserDownloading] = useState(false)
  const [progressPercent, setProgressPercent] = useState(0)
  const [progressBytes, setProgressBytes] = useState<{ transferred?: number; total?: number }>({})
  const [installing, setInstalling] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const userDownloadingRef = useRef(false)

  const syncOffer = useCallback((info: PendingUpdateInfo) => {
    setOffer(info)
    setDismissed(false)
    setActionError(null)
    setDetailsOpen(false)
    setPhase(phaseFromOffer(info, userDownloadingRef.current))
    if (isUpdateReadyToInstall(info)) {
      userDownloadingRef.current = false
      setUserDownloading(false)
      setPanelSize('expanded')
      setProgressPercent(100)
    }
  }, [])

  useEffect(() => {
    userDownloadingRef.current = userDownloading
  }, [userDownloading])

  useEffect(() => {
    let alive = true
    window.chatAPI?.getUpdateOffer?.()
      .then((info) => {
        if (!alive || !info) return
        setOffer(info)
        setPhase(phaseFromOffer(info, false))
        if (isUpdateReadyToInstall(info)) setProgressPercent(100)
      })
      .catch(() => {
        /* ignore */
      })

    const offFound = window.chatAPI?.onUpdateFound?.((info) => {
      userDownloadingRef.current = false
      setUserDownloading(false)
      setPanelSize('expanded')
      setProgressPercent(0)
      syncOffer(info)
    })
    const offReady = window.chatAPI?.onUpdateReady?.((info) => {
      syncOffer(info)
    })
    const offProgress = window.chatAPI?.onUpdateProgress?.((p) => {
      setProgressPercent(p.percent)
      setProgressBytes({ transferred: p.transferred, total: p.total })
      if (userDownloadingRef.current) setPhase('downloading')
    })
    const offStatus = window.chatAPI?.onUpdateStatus?.((payload) => {
      if (payload.phase === 'downloading' && userDownloadingRef.current) {
        setPhase('downloading')
      }
      if (payload.phase === 'error' && userDownloadingRef.current) {
        userDownloadingRef.current = false
        setUserDownloading(false)
        setPhase('discovered')
        setPanelSize('expanded')
        setActionError(payload.message || '下载失败，请稍后重试')
      }
    })
    return () => {
      alive = false
      offFound?.()
      offReady?.()
      offProgress?.()
      offStatus?.()
    }
  }, [syncOffer])

  if (!offer || dismissed) return null

  const version = offer.version?.trim() ?? ''
  const releaseNotes = offer.releaseNotes?.trim()
  const byteLabel = formatByteProgress(progressBytes.transferred, progressBytes.total)

  const handleStartDownload = async () => {
    if (userDownloading || isUpdateReadyToInstall(offer)) return
    setActionError(null)
    userDownloadingRef.current = true
    setUserDownloading(true)
    setPhase('downloading')
    setPanelSize('expanded')
    setProgressPercent(0)
    try {
      const r = await window.chatAPI?.downloadUpdate?.()
      if (r && r.ok === false) {
        userDownloadingRef.current = false
        setUserDownloading(false)
        setPhase('discovered')
        setActionError(r.message || '下载失败，请稍后重试')
      }
    } catch (err) {
      userDownloadingRef.current = false
      setUserDownloading(false)
      setPhase('discovered')
      setActionError((err as Error)?.message || '下载失败，请稍后重试')
    }
  }

  const handleInstall = async () => {
    if (installing || !isUpdateReadyToInstall(offer)) return
    setInstalling(true)
    setActionError(null)
    try {
      const r = await window.chatAPI?.installUpdate?.()
      if (r && r.ok === false) {
        setInstalling(false)
        setActionError(r.message || '安装失败，请稍后重试')
      }
    } catch (err) {
      setInstalling(false)
      setActionError((err as Error)?.message || '安装失败，请稍后重试')
    }
  }

  const handleDismissDiscovered = () => setDismissed(true)
  const handleDismissReady = () => setDismissed(true)

  if (phase === 'downloading' && panelSize === 'compact') {
    return (
      <div className={styles.dock} aria-live="polite">
        <button
          type="button"
          className={styles.compactBar}
          onClick={() => setPanelSize('expanded')}
          aria-label={`正在下载更新 ${progressPercent}%，点击展开`}
        >
          <span className={styles.compactIcon} aria-hidden>
            ↓
          </span>
          <span className={styles.compactLabel}>下载中 {progressPercent}%</span>
        </button>
      </div>
    )
  }

  let title = formatUpdateCardTitle()
  let message = actionError || formatUpdateReadyMessage(version)
  let primaryLabel = '更新'
  let onPrimary = () => void handleStartDownload()
  let onSecondary = handleDismissDiscovered
  let secondaryLabel = '稍后'
  let primaryDisabled = userDownloading
  let showMinimize = false
  let showProgress = false
  let headerClose: (() => void) | null = handleDismissDiscovered

  if (phase === 'downloading') {
    title = formatUpdateDownloadingTitle()
    message = actionError || formatUpdateDownloadingMessage(version)
    primaryLabel = '下载中…'
    onPrimary = () => {}
    onSecondary = () => setPanelSize('compact')
    secondaryLabel = '收起'
    primaryDisabled = true
    showMinimize = true
    showProgress = true
    headerClose = null
  } else if (phase === 'ready') {
    title = formatUpdateInstalledReadyTitle(version)
    message = actionError || formatUpdateInstalledReadyMessage(version)
    primaryLabel = installing ? '安装中…' : '安装'
    onPrimary = () => void handleInstall()
    onSecondary = handleDismissReady
    secondaryLabel = '稍后'
    primaryDisabled = installing
    headerClose = handleDismissReady
  }

  return (
    <div className={styles.dock} role="dialog" aria-labelledby="update-card-title" aria-live="polite">
      <div className={styles.card}>
        <div className={styles.header}>
          <h2 id="update-card-title" className={styles.cardTitle}>
            {title}
          </h2>
          {headerClose ? (
            <button
              type="button"
              className={styles.btnClose}
              onClick={headerClose}
              aria-label="关闭"
            >
              ×
            </button>
          ) : showMinimize ? (
            <button
              type="button"
              className={styles.btnMinimize}
              onClick={() => setPanelSize('compact')}
              aria-label="收起"
            >
              −
            </button>
          ) : null}
        </div>

        <p className={`${styles.message} ${actionError ? styles.messageError : ''}`}>{message}</p>

        {showProgress ? (
          <div className={styles.progressBlock}>
            <div className={styles.progressTrack}>
              <div
                className={styles.progressFill}
                style={{ width: `${Math.max(0, Math.min(100, progressPercent))}%` }}
              />
            </div>
            <div className={styles.progressMeta}>
              <span>{progressPercent}%</span>
              {byteLabel ? <span>{byteLabel}</span> : null}
            </div>
          </div>
        ) : null}

        {phase === 'discovered' && releaseNotes ? (
          <>
            <button
              type="button"
              className={styles.linkDetails}
              onClick={() => setDetailsOpen((v) => !v)}
            >
              {detailsOpen ? '收起详情' : '查看详情'}
            </button>
            {detailsOpen ? (
              <pre className={styles.releaseNotes}>{releaseNotes}</pre>
            ) : null}
          </>
        ) : null}

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.btnUpdate}
            onClick={onPrimary}
            disabled={primaryDisabled}
          >
            {primaryLabel}
          </button>
          <button type="button" className={styles.btnLater} onClick={onSecondary}>
            {secondaryLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
