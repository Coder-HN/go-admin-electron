import { AgentsHub } from '../layout/AgentsHub'
import styles from './chat.module.css'

export interface ChatViewProps {
  navId: string
  onNavId?: (id: string) => void
}

export function ChatView({ navId, onNavId }: ChatViewProps) {
  if (navId === 'agents-hub') {
    return (
      <div className={styles.chatView}>
        <AgentsHub onPickAgent={(id) => onNavId?.(id)} />
      </div>
    )
  }

  return (
    <div className={styles.chatView}>
      <div className={`${styles.chatContent} app-scroll-area`}>
        <div className={styles.agentInfo}>
          <p className={styles.agentSubtitle}>客户端框架 / 暂无业务模块</p>
        </div>
      </div>
    </div>
  )
}
