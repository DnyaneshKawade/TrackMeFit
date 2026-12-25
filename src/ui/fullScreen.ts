// Full-screen pages (spec T-284): while one is open, the top bar and tab bar
// hide, like the template. A class on <html> is cheaper than a CSS :has() check.
import { useEffect } from 'react'

let open = 0

export function useFullScreen(active = true) {
  useEffect(() => {
    if (!active) return
    open++
    document.documentElement.classList.add('full-screen')
    return () => {
      open--
      if (open === 0) document.documentElement.classList.remove('full-screen')
    }
  }, [active])
}

let sub = 0

/** A page inside a tab (Settings, Records…): the top bar hides, the tab bar stays, like the template. */
export function useSubPage(active = true) {
  useEffect(() => {
    if (!active) return
    sub++
    document.documentElement.classList.add('sub-page')
    return () => {
      sub--
      if (sub === 0) document.documentElement.classList.remove('sub-page')
    }
  }, [active])
}
