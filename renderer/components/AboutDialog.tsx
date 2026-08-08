/**
 * 「关于」对话框：版本、提交（RELEASES SHA-1）、发版日期；支持检查更新与安装已下载版本。
 */
import { useCallback, useEffect, useState } from 'react'
import { APP_CONFIG } from '@config/default'
import { PRODUCT_BRAND } from '@config/brand'
import { formatPublishedAt } from '@shared/release/app-build-info'
import { isUpdateReadyToInstall } from '@shared/release/desktop-release'
import type { AboutInfoPayload, PendingUpdateInfo } from '@shared/types/ipc'
import styles from './about-dialog.module.css'

export interface AboutDialogProps {
  open: boolean
  onClose: () => void
}

function formatPackageSha1(sha1: string | null | undefined): string {
  if (!sha1) return '—'
  return sha1
}

function hintFromOffer(offer: PendingUpdateInfo | null, downloading: boolean): string | null {
  if (!offer) return null
  const v = offer.version?.trim()
  if (isUpdateReadyToInstall(offer)) {
    return v ? `新版本 ${v} 已下载，可立即安装。` : '新版本已下载，可立即安装。'
  }
  if (downloading) {
    return v ? `正在下载新版本 ${v}…` : '正在下载更新…'
  }
  return v ? `发现新版本 ${v}` : '发现新版本'
}

export function AboutDialog({ open, onClose }: AboutDialogProps) {
  const [aboutInfo, setAboutInfo] = useState<AboutInfoPayload | null>(null)
  const [pending, setPending] = useState<PendingUpdateInfo | null>(null)
  const [offer, setOffer] = useState<PendingUpdateInfo | null>(null)
  const [downloading, setDownloading] = useState(false)
  const [checkHint, setCheckHint] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const [installing, setInstalling] = useState(false)

  const applyOfferState = useCallback((info: PendingUpdateInfo | null, isDownloading: boolean) => {
    setOffer(info)
    setDownloading(isDownloading)
    if (info) {
      setCheckHint(hintFromOffer(info, isDownloading))
    }
  }, [])

  const refreshAboutInfo = useCallback(async () => {
    try {
      const info = await window.chatAPI?.getAboutInfo?.()
      setAboutInfo(info ?? null)
    } catch {
      setAboutInfo(null)
    }
  }, [])

  const refreshPending = useCallback(async () => {
    try {
      const info = await window.chatAPI?.getPendingUpdate?.()
      setPending(info ?? null)
    } catch {
      setPending(null)
    }
  }, [])

  const refreshOffer = useCallback(async () => {
    try {
      const info = await window.chatAPI?.getUpdateOffer?.()
      if (info) {
        applyOfferState(info, downloading)
      } else {
        setOffer(null)
        setDownloading(false)
      }
    } catch {
      setOffer(null)
    }
  }, [applyOfferState, downloading])

  useEffect(() => {
    if (!open) return
    void refreshAboutInfo()
    void refreshPending()
    void refreshOffer()
    setCheckHint(null)

    const offFound = window.chatAPI?.onUpdateFound?.((info) => {
      setChecking(false)
      applyOfferState(info, false)
    })
    const offReady = window.chatAPI?.onUpdateReady?.((info) => {
      setChecking(false)
      setDownloading(false)
      applyOfferState(info, false)
      void refreshPending()
    })
    const offStatus = window.chatAPI?.onUpdateStatus?.((payload) => {
      if (payload.phase === 'downloading') {
        setDownloading(true)
        setOffer((cur) => {
          if (cur) setCheckHint(hintFromOffer(cur, true))
          return cur
        })
        return
      }
      if (payload.phase === 'not-available') {
        setChecking(false)
        setOffer((cur) => {
          if (cur) return cur
          setCheckHint('当前已是最新版本。')
          return cur
        })
      } else if (payload.phase === 'error') {
        setChecking(false)
        setDownloading(false)
        setCheckHint(payload.message || '检查更新失败')
      }
    })
    return () => {
      offFound?.()
      offReady?.()
      offStatus?.()
    }
  }, [open, refreshAboutInfo, refreshPending, refreshOffer, applyOfferState])

  if (!open) return null

  const version = aboutInfo?.version ?? '—'
  const packageSha1 = aboutInfo?.packageSha1
  const publishedAtLabel = aboutInfo?.publishedAt
    ? formatPublishedAt(aboutInfo.publishedAt)
    : '—'
  const readyToInstall = pending ? isUpdateReadyToInstall(pending) : false

  const handleCheckUpdate = async () => {
    if (checking) return
    setChecking(true)
    if (!offer) setCheckHint(null)
    try {
      const r = await window.chatAPI?.checkForUpdates?.()
      if (!r) {
        setCheckHint('当前环境不支持自动更新（仅 Windows 安装版可用）')
        return
      }
      if (r.message) setCheckHint(r.message)
      else if (!r.ok) setCheckHint('检查更新失败')
      await refreshPending()
      await refreshOffer()
    } catch (err) {
      setCheckHint((err as Error)?.message || '检查更新失败')
    } finally {
      setChecking(false)
    }
  }

  const handleInstall = async () => {
    if (installing || !readyToInstall) return
    setInstalling(true)
    try {
      const r = await window.chatAPI?.installUpdate?.()
      if (r && r.ok === false) {
        setCheckHint(r.message || '安装失败')
        setInstalling(false)
      }
    } catch (err) {
      setCheckHint((err as Error)?.message || '安装失败')
      setInstalling(false)
    }
  }

  return (
    <div
      className={styles.backdrop}
      role="presentation"
      onClick={onClose}
    >
      <div
        className={styles.panel}
        role="dialog"
        aria-labelledby="about-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className={styles.btnClose}
          aria-label="关闭"
          onClick={onClose}
        >
          ×
        </button>

        <div className={styles.brand}>
          <img
            src={PRODUCT_BRAND.logoPublicPath}
            alt=""
            className={styles.logo}
          />
          <h2 id="about-title" className={styles.appName}>
            {APP_CONFIG.displayName}
          </h2>
        </div>

        <dl className={styles.meta}>
          <div className={styles.metaRow}>
            <dt>版本</dt>
            <dd className={styles.metaValue}>
              <span>{version}</span>
              <button
                type="button"
                className={styles.btnCheck}
                onClick={() => void handleCheckUpdate()}
                disabled={checking || downloading}
              >
                {checking ? '检查中…' : downloading ? '下载中…' : '检查更新'}
              </button>
            </dd>
          </div>
          <div className={styles.metaRow}>
            <dt>提交</dt>
            <dd
              className={styles.metaValueMono}
              title={packageSha1 ?? undefined}
            >
              {formatPackageSha1(packageSha1)}
            </dd>
          </div>
          <div className={styles.metaRow}>
            <dt>日期</dt>
            <dd>{publishedAtLabel}</dd>
          </div>
        </dl>

        {readyToInstall ? (
          <div className={styles.pendingBanner}>
            <span>
              新版本 {pending?.version || '已就绪'} 已下载，可立即安装。
            </span>
            <button
              type="button"
              className={styles.btnInstall}
              onClick={() => void handleInstall()}
              disabled={installing}
            >
              {installing ? '安装中…' : '立即更新'}
            </button>
          </div>
        ) : null}

        {checkHint ? <p className={styles.hint}>{checkHint}</p> : null}
      </div>
    </div>
  )
}
