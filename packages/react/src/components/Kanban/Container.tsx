import type { ReactNode } from 'react'

import styles from './Container.module.css'

export interface ContainerProps {
  children?: ReactNode
  className?: string
  gap?: number
}

export function Container({ children, className, gap }: ContainerProps) {
  return <div className={`${styles.container} ${className ?? ''}`} style={{ gap }}>{children}</div>
}
