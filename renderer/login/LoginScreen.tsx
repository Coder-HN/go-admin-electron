import { useCallback, useEffect, useRef, useState } from 'react'
import { PRODUCT_BRAND } from '@config/brand'
import styles from './login-screen.module.css'

export function LoginScreen() {
  const [busy, setBusy] = useState(false)
  const [hint, setHint] = useState('')
  const hasEnteredRef = useRef(false)

  const enterApp = useCallback(async () => {
    if (hasEnteredRef.current) return
    hasEnteredRef.current = true
    try {
      await window.loginAPI.completeLoginShell()
    } catch {
      hasEnteredRef.current = false
      setHint('无法进入主界面，请稍后重试或重启应用。')
    }
  }, [])

  useEffect(() => {
    const api = window.loginAPI
    const offSuccess = api.onLoginSuccess?.(() => {
      setHint('登录成功，正在打开主窗口…')
      void enterApp()
    })
    const offLogout = api.onLoginLogout?.(() => {
      setHint('')
    })
    let cancelled = false
    void (async () => {
      try {
        const p = await api.fetchUserProfile?.()
        if (cancelled || !p?.loggedIn) return
        await enterApp()
      } catch {
        /* ignore */
      }
    })()
    return () => {
      cancelled = true
      offSuccess?.()
      offLogout?.()
    }
  }, [enterApp])

  const onLoginClick = async () => {
    setHint('已尝试打开浏览器，请在浏览器中完成授权…')
    setBusy(true)
    try {
      const r = await window.loginAPI.startTicketLogin()
      if (r && !r.ok && r.message) {
        setHint(r.message)
      }
    } catch (e) {
      setHint(String((e as Error)?.message ?? e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.loginRoot}>
      <div className={styles.brandMark}>
        <img
          src={PRODUCT_BRAND.logoPublicPath}
          alt={PRODUCT_BRAND.displayName}
          className={styles.brandImg}
          width={200}
          height={80}
          decoding="async"
        />
      </div>
      <button
        type="button"
        className={styles.primaryBtn}
        disabled={busy}
        onClick={() => void onLoginClick()}
      >
        通过浏览器登录
      </button>
      {hint ? (
        <p className={styles.hint} role="status">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
