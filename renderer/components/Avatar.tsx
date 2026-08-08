import { type CSSProperties } from 'react'

interface AvatarProps {
  src?: string
  name?: string
  size?: number
  style?: CSSProperties
  className?: string
}

export function Avatar({ src, name, size = 48, style, className }: AvatarProps) {
  const initials = name
    ? name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : '?'

  const baseStyle: CSSProperties = {
    width: size,
    height: size,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
    ...style,
  }

  if (src) {
    return (
      <div className={className} style={baseStyle}>
        <img
          src={src}
          alt={name || 'avatar'}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </div>
    )
  }

  return (
    <div
      className={className}
      style={{
        ...baseStyle,
        background: 'linear-gradient(135deg, #f0c27f, #fc5c7d)',
        color: '#fff',
        fontSize: size * 0.38,
        fontWeight: 600,
      }}
    >
      {initials}
    </div>
  )
}
