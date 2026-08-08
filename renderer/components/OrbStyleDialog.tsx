import {
  ORB_PET_PREVIEW_PX,
  ORB_PET_STYLE_OPTIONS,
  OrbPet,
  useOrbPetStyle,
  type OrbPetStyleId,
} from '../orb/OrbPet'
import styles from './orb-style-dialog.module.css'

export interface OrbStyleDialogProps {
  open: boolean
  onClose: () => void
}

export function OrbStyleDialog({ open, onClose }: OrbStyleDialogProps) {
  const { styleId: activeStyleId, setStyleId } = useOrbPetStyle()

  if (!open) return null

  const applyStyle = (styleId: OrbPetStyleId) => {
    if (styleId === activeStyleId) return
    setStyleId(styleId)
  }

  return (
    <div className={styles.backdrop} role="presentation" onClick={onClose}>
      <div
        className={styles.panel}
        role="dialog"
        aria-labelledby="orb-style-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className={styles.btnClose}
          aria-label="关闭"
          onClick={onClose}
        >
          ×
        </button>
        <header className={styles.header}>
          <h2 id="orb-style-title" className={styles.title}>
            悬浮球样式
          </h2>
        </header>
        <div className={styles.grid}>
          {ORB_PET_STYLE_OPTIONS.map((option) => {
            const active = option.id === activeStyleId
            return (
              <article
                key={option.id}
                className={`${styles.card} ${active ? styles.cardActive : ''}`}
                onClick={() => applyStyle(option.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    applyStyle(option.id)
                  }
                }}
                role="button"
                tabIndex={0}
                aria-pressed={active}
                aria-label={`${option.label}${active ? '，当前使用' : ''}`}
              >
                <div className={styles.preview} aria-hidden="true">
                  <OrbPet
                    styleId={option.id}
                    visualState="idle"
                    previewSizePx={ORB_PET_PREVIEW_PX}
                    alt=""
                  />
                </div>
                <div className={styles.cardFooter}>
                  <span className={styles.cardLabel}>{option.label}</span>
                  <button
                    type="button"
                    className={`${styles.btnApply} ${active ? styles.btnApplyActive : ''}`}
                    disabled={active}
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    {active ? '当前' : '选用'}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </div>
  )
}
