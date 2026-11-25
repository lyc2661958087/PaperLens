import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { X } from 'lucide-react'

export function IconButton({ label, children, className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" title={label} aria-label={label} className={'icon-btn ' + className} {...props}>{children}</button>
}

export function Empty({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return <div className="empty"><div className="empty-icon">{icon}</div><strong>{title}</strong>{children}</div>
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return <div className="modal-backdrop" onClick={onClose} onKeyDown={e => { if (e.key === 'Escape') onClose() }}>
    <section role="dialog" aria-modal="true" aria-label={title} className="modal" onClick={e => e.stopPropagation()}>
      <header><h2>{title}</h2><IconButton label="关闭" onClick={onClose}><X /></IconButton></header>
      {children}
    </section>
  </div>
}
