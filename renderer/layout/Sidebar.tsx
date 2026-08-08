import { useEffect, useRef, useState } from 'react'
import styles from './sidebar.module.css'
import { getSidebarGroups, isAgentsSectionActive, type NavItem, type NavGroup } from './sidebar-nav'
import { AboutDialog } from '../components/AboutDialog'
import { OrbStyleDialog } from '../components/OrbStyleDialog'

export interface SidebarProps {
  activeId: string
  onSelect: (id: string) => void
}

function NavRow({
  item,
  active,
  dense,
  onSelect,
}: {
  item: NavItem
  active: boolean
  dense?: boolean
  onSelect: (id: string) => void
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      className={`${styles.navItem} ${dense ? styles.navItemDense : ''} ${active ? styles.active : ''}`}
      onClick={() => onSelect(item.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect(item.id)
        }
      }}
    >
      <span className={styles.navIcon}>{item.icon}</span>
      <div className={styles.navItemText}>
        <span className={styles.navLabel}>{item.label}</span>
        {item.subtitle ? <span className={styles.navSubtitle}>{item.subtitle}</span> : null}
      </div>
    </div>
  )
}

function CollapsibleGroup({
  group,
  activeId,
  onSelect,
  open,
  onToggle,
}: {
  group: NavGroup
  activeId: string
  onSelect: (id: string) => void
  open: boolean
  onToggle: () => void
}) {
  return (
    <div className={styles.navBlock}>
      <button
        type="button"
        className={styles.sectionHeaderRow}
        aria-expanded={open}
        onClick={onToggle}
      >
        <span className={styles.navIcon} aria-hidden>
          {group.sectionIcon ?? null}
        </span>
        <span className={styles.sectionHeaderTitle}>{group.title}</span>
        <span
          className={`${styles.toggleIcon} ${open ? styles.toggleIconDown : styles.toggleIconRight}`}
          aria-hidden
        />
      </button>
      {open ? (
        <div className={styles.navNested}>
          {group.items.map((item) => (
            <NavRow
              key={item.id}
              item={item}
              active={activeId === item.id}
              dense={!!item.subtitle}
              onSelect={onSelect}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}

export function Sidebar({ activeId, onSelect }: SidebarProps) {
  const [groups] = useState(getSidebarGroups)
  const [orbOn, setOrbOn] = useState(true)
  const [userLabel, setUserLabel] = useState('登录')
  const [userTitle, setUserTitle] = useState('在浏览器中完成登录')
  const [userWide, setUserWide] = useState(false)
  const [userAvatarUrl, setUserAvatarUrl] = useState<string | null>(null)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [orbStyleOpen, setOrbStyleOpen] = useState(false)
  const userBlockRef = useRef<HTMLDivElement>(null)

  const refreshUserChip = async () => {
    const api = window.chatAPI
    if (!api?.fetchUserProfile) return
    try {
      const p = await api.fetchUserProfile()
      if (!p || !p.loggedIn) {
        setUserLabel('登录')
        setUserTitle('在浏览器中完成登录')
        setUserWide(false)
        setUserAvatarUrl(null)
        return
      }
      const nameStr = p.name && String(p.name).trim()
      const msgStr = p.message && String(p.message).trim()
      const label =
        p.ok === false ? nameStr || msgStr || '账号信息异常' : nameStr || '已登录'
      setUserLabel(label.length > 8 ? `${label.slice(0, 7)}…` : label)
      setUserTitle(
        p.ok === false && msgStr ? msgStr : p.loggedIn ? '点击打开账号菜单' : '在浏览器中完成登录',
      )
      setUserWide(label.length > 8)
      const av = p.avatar && String(p.avatar).trim()
      setUserAvatarUrl(av || null)
    } catch {
      setUserLabel('登录')
      setUserWide(false)
      setUserAvatarUrl(null)
    }
  }

  useEffect(() => {
    const api = window.chatAPI
    if (!api) return undefined
    void refreshUserChip()
    const offOk = api.onLoginSuccess?.(() => void refreshUserChip())
    const offOut = api.onLoginLogout?.(() => void refreshUserChip())
    return () => {
      offOk?.()
      offOut?.()
    }
  }, [])

  useEffect(() => {
    if (!userMenuOpen) return
    const onDown = (e: MouseEvent) => {
      const el = userBlockRef.current
      if (el && !el.contains(e.target as Node)) setUserMenuOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [userMenuOpen])

  const handleLogout = async () => {
    setUserMenuOpen(false)
    const api = window.chatAPI
    if (!api?.logout) return
    if (!window.confirm('退出登录后将关闭主窗口与悬浮球，并返回登录页。确定？')) return
    try {
      await api.logout()
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    const api = window.chatAPI
    if (!api?.getOrbVisible) return undefined

    let cancelled = false
    api.getOrbVisible().then((v) => {
      if (!cancelled) setOrbOn(v)
    })

    const unsub = api.onOrbVisibilityChange?.((v) => setOrbOn(v))
    return () => {
      cancelled = true
      unsub?.()
    }
  }, [])

  const handleOrbToggle = async () => {
    const api = window.chatAPI
    if (!api?.toggleOrb) return
    const next = await api.toggleOrb()
    setOrbOn(next)
  }

  return (
    <aside className={styles.sidebar}>
      <nav className={`${styles.nav} app-scroll-area`}>
        {groups.map((group) => {
          if (!group.collapsible) {
            return (
              <div key={group.key}>
                {group.items.map((item) => (
                  <NavRow
                    key={item.id}
                    item={item}
                    active={
                      item.id === 'agents-hub' ? isAgentsSectionActive(activeId) : activeId === item.id
                    }
                    dense={!!item.subtitle}
                    onSelect={onSelect}
                  />
                ))}
              </div>
            )
          }

          const isOpen = true
          return (
            <CollapsibleGroup
              key={group.key}
              group={group}
              activeId={activeId}
              onSelect={onSelect}
              open={isOpen}
              onToggle={() => {}}
            />
          )
        })}
      </nav>

      <div className={styles.orbRow}>
        <div className={styles.orbLabel}>
          <span className={styles.orbIcon}>◎</span>
          <span>悬浮球</span>
        </div>
        <button
          type="button"
          className={`${styles.orbButton} ${orbOn ? styles.on : styles.off}`}
          onClick={() => void handleOrbToggle()}
        >
          {orbOn ? '关闭' : '开启'}
        </button>
      </div>

      <div className={styles.userBlock} ref={userBlockRef}>
        <button
          type="button"
          className={styles.userArea}
          aria-label={userLabel}
          aria-expanded={userMenuOpen}
          title={userTitle}
          onClick={() => setUserMenuOpen((v) => !v)}
        >
          {userAvatarUrl ? (
            <img src={userAvatarUrl} alt="" className={styles.userAvatarImg} />
          ) : (
            <span className={styles.userAvatar}>{userLabel.charAt(0).toUpperCase()}</span>
          )}
          <span className={`${styles.userName} ${userWide ? styles.userNameWide : ''}`}>
            {userLabel}
          </span>
          <span className={styles.userChevron} aria-hidden>
            {userMenuOpen ? '▲' : '▼'}
          </span>
        </button>
        {userMenuOpen ? (
          <div className={styles.userMenu} role="menu">
            <button
              type="button"
              className={styles.userMenuItem}
              role="menuitem"
              onClick={() => {
                setOrbStyleOpen(true)
                setUserMenuOpen(false)
              }}
            >
              <span className={styles.userMenuItemIcon} aria-hidden>
                ◎
              </span>
              <span>悬浮球样式</span>
            </button>
            <button
              type="button"
              className={styles.userMenuItem}
              role="menuitem"
              onClick={() => {
                setSettingsOpen(true)
                setUserMenuOpen(false)
              }}
            >
              <span className={styles.userMenuItemIcon} aria-hidden>
                ⚙
              </span>
              <span>设置</span>
            </button>
            <button
              type="button"
              className={styles.userMenuItem}
              role="menuitem"
              onClick={() => {
                setAboutOpen(true)
                setUserMenuOpen(false)
              }}
            >
              <span className={styles.userMenuItemIcon} aria-hidden>
                ℹ
              </span>
              <span>关于</span>
            </button>
            <button
              type="button"
              className={`${styles.userMenuItem} ${styles.userMenuDanger}`}
              role="menuitem"
              onClick={() => void handleLogout()}
            >
              <span className={styles.userMenuItemIcon} aria-hidden>
                ↪
              </span>
              <span>退出登录</span>
            </button>
          </div>
        ) : null}
      </div>

      {settingsOpen ? (
        <div
          className={styles.settingsBackdrop}
          role="presentation"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            className={styles.settingsPanel}
            role="dialog"
            aria-labelledby="settings-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="settings-title">设置</h2>
            <p className={styles.settingsPlaceholder}>
              更多设置项即将推出，敬请期待。
            </p>
            <button type="button" className={styles.settingsClose} onClick={() => setSettingsOpen(false)}>
              关闭
            </button>
          </div>
        </div>
      ) : null}

      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <OrbStyleDialog open={orbStyleOpen} onClose={() => setOrbStyleOpen(false)} />
    </aside>
  )
}
