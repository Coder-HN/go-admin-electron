import { getChatShellForNavId } from './sidebar-nav'
import styles from './main-header.module.css'

export interface MainHeaderProps {
  navId: string
}

export function MainHeader({ navId }: MainHeaderProps) {
  const shell = getChatShellForNavId(navId)

  return (
    <header className={styles.mainHeader}>
      <div className={styles.breadcrumb} aria-haspopup="listbox" aria-label="当前功能">
        <span className={styles.breadcrumbIcon} aria-hidden>
          {shell.breadcrumbIcon ?? '◆'}
        </span>
        <span className={styles.breadcrumbTitle}>{shell.title}</span>
      </div>
    </header>
  )
}
