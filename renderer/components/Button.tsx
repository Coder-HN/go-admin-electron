import { type ButtonHTMLAttributes, type CSSProperties } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'icon'
  size?: 'sm' | 'md' | 'lg'
}

const variantStyles: Record<string, CSSProperties> = {
  primary: {
    background: 'var(--color-primary)',
    color: '#fff',
    borderRadius: 'var(--radius-md)',
    fontWeight: 500,
  },
  ghost: {
    background: 'transparent',
    color: 'var(--color-text-secondary)',
    borderRadius: 'var(--radius-sm)',
  },
  icon: {
    background: 'transparent',
    color: 'var(--color-text-secondary)',
    borderRadius: 'var(--radius-full)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
}

const sizeStyles: Record<string, CSSProperties> = {
  sm: { padding: '4px 10px', fontSize: 'var(--font-size-sm)' },
  md: { padding: '8px 16px', fontSize: 'var(--font-size-md)' },
  lg: { padding: '10px 20px', fontSize: 'var(--font-size-lg)' },
}

export function Button({
  variant = 'ghost',
  size = 'md',
  style,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      style={{
        border: 'none',
        cursor: 'pointer',
        transition: 'opacity 150ms ease, background 150ms ease',
        ...variantStyles[variant],
        ...sizeStyles[size],
        ...style,
      }}
      {...props}
    >
      {children}
    </button>
  )
}
