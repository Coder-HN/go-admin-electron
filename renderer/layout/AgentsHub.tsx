import styles from './agents-hub.module.css'

export interface AgentsHubProps {
  onPickAgent: (navId: string) => void
}

export function AgentsHub({ onPickAgent: _onPickAgent }: AgentsHubProps) {
  return (
    <div className={`${styles.root} app-scroll-area`}>
      <p className={styles.lede}>客户端框架 · 暂无业务模块</p>
      <div className={`${styles.card} ${styles.cardStatic}`}>
        <span className={styles.cardPlaceholderText}>业务模块接入后将在此展示</span>
      </div>
    </div>
  )
}
