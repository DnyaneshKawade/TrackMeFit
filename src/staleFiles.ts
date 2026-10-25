// A new version can remove files an open page still asks for (T-166). One
// reload fixes it, so that case reloads by itself, once per tab.

const RELOADED = 'tmf.reloadedForUpdate'

/** One automatic reload when a newer version removed a file this page needs. */
export function reloadOnStaleFiles(page: Window = window) {
  page.addEventListener('vite:preloadError', (event) => {
    try {
      if (page.sessionStorage.getItem(RELOADED)) return
      page.sessionStorage.setItem(RELOADED, '1')
    } catch {
      return
    }
    event.preventDefault()
    page.location.reload()
  })
}
