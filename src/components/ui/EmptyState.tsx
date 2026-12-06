import type { ReactNode } from 'react'
import Icon from './Icon'
import type { IconName } from './Icon'

type Props = {
  icon: IconName
  title: string
  children?: ReactNode // a small line under the title
}

// "nothing here" message: a big icon, a big title and a small line, all centered
export default function EmptyState({ icon, title, children }: Props) {
  return (
    <div className="empty-state">
      <Icon name={icon} size={80} />
      <h2>{title}</h2>
      {children && <p className="hint">{children}</p>}
    </div>
  )
}
