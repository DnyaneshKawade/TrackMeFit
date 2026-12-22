// A tappable row with an icon, a title, a short line and an arrow (T-211, T-213).
// Rows sit inside <nav className="menu-card"> or <div className="menu-card">.
import type { ReactNode } from 'react'

export function MenuRow({ title, what, icon, onClick, id }: { title: string; what: string; icon: ReactNode; onClick: () => void; id: string }) {
  return (
    <button className="menu-row" aria-label={title} aria-describedby={`row-${id}`} onClick={onClick}>
      <svg className="menu-row-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {icon}
      </svg>
      <span className="menu-row-text">
        <span className="menu-row-title">{title}</span>
        <span className="menu-row-what" id={`row-${id}`}>{what}</span>
      </span>
      <span className="menu-row-go" aria-hidden="true">›</span>
    </button>
  )
}
