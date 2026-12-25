// Writes the privacy policy (spec T-077) as a plain page with no scripts, so
// it opens anywhere, signed in or not. The words live in src/legal/privacy.ts.

import { CONTACT_EMAIL, SECTIONS, UPDATED, contactLines, type Section } from '../src/legal/privacy'
import { DELETE_SECTIONS } from '../src/legal/deleteAccount'
import { TERMS_SECTIONS, TERMS_UPDATED } from '../src/legal/terms'

export const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function linesHtml(lines: string[]): string {
  let out = ''
  let list = false
  for (const line of lines) {
    const item = line.startsWith('- ')
    if (item && !list) out += '<ul>'
    if (!item && list) out += '</ul>'
    list = item
    out += item ? `<li>${escape(line.slice(2))}</li>` : `<p>${escape(line)}</p>`
  }
  return list ? out + '</ul>' : out
}

const sectionsHtml = (sections: Section[]) => sections.map((s) => `<h2>${escape(s.heading)}</h2>${linesHtml(s.lines)}`).join('\n')

/** A plain page with no scripts, so it opens anywhere. */
export function page(title: string, intro: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} · Track Me Fit</title>
<meta name="theme-color" content="#f6f6f4" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0c0c0c" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/icon.svg">
<style>
@font-face { font-family: 'Sora'; src: url(/fonts/sora.woff2) format('woff2'); font-weight: 100 900; font-display: swap; }
@font-face { font-family: 'Inter'; src: url(/fonts/inter.woff2) format('woff2'); font-weight: 100 900; font-display: swap; }
:root { --p: #1f5fad; --ink: #161616; --muted: #595959; --bg: #f6f6f4; --card: #fff; --btn: #161616; --on-btn: #fff; --t1: #dde7f3; }
* { box-sizing: border-box; }
body { margin: 0; font: 16px/1.6 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: var(--ink); background: var(--bg); }
.wrap { max-width: 680px; margin: 0 auto; padding: 12px 16px 32px; }
.bar { display: flex; align-items: center; gap: 10px; padding: 6px 4px 14px; text-decoration: none; color: var(--ink); }
.bar img { width: 36px; height: 36px; border-radius: 11px; }
.bar b { font-family: 'Sora', system-ui, sans-serif; font-size: 18px; letter-spacing: -0.02em; }
.head { background: var(--t1); border-radius: 26px; padding: 24px 20px; margin-bottom: 10px; }
h1 { font-family: 'Sora', system-ui, sans-serif; font-size: 30px; line-height: 1.1; font-weight: 800; letter-spacing: -0.03em; margin: 0 0 8px; }
.head p { margin: 0; }
.card { background: var(--card); border-radius: 26px; padding: 6px 20px 20px; }
h2 { font-family: 'Sora', system-ui, sans-serif; font-size: 18px; letter-spacing: -0.01em; margin: 22px 0 6px; }
a { color: var(--p); }
a:focus-visible { outline: 3px solid var(--p); outline-offset: 3px; }
.muted { color: var(--muted); font-size: 14px; }
.btn { display: inline-flex; align-items: center; min-height: 52px; padding: 0 28px; border-radius: 999px; background: var(--btn); color: var(--on-btn); font-weight: 600; text-decoration: none; margin-top: 18px; }
@media (prefers-color-scheme: dark) {
  :root { --p: #8ab8ff; --ink: #f3f3f3; --muted: #a8a8a8; --bg: #0c0c0c; --card: #1a1a1a; --btn: #f3f3f3; --on-btn: #0c0c0c; --t1: #1a2a40; }
}
</style>
</head>
<body>
<div class="wrap">
<a class="bar" href="/"><img src="/icon.svg" alt="" width="36" height="36"><b>Track Me Fit</b></a>
<header class="head">
<h1>${escape(title)}</h1>
${intro}
</header>
<main class="card">
${body}
</main>
<p><a class="btn" href="/">Open Track Me Fit</a></p>
</div>
</body>
</html>
`
}

/** The privacy policy (T-077). */
export function privacyPage(email = CONTACT_EMAIL): string {
  return page('Privacy policy', `<p class="muted">Updated on ${escape(UPDATED)}.</p>`, sectionsHtml([...SECTIONS, { heading: 'Contact us', lines: contactLines(email) }]) + '\n<p><a href="/terms.html">Read our terms of use</a></p>')
}

/** How to delete an account, with or without the app (T-098). */
export function deletePage(): string {
  return page('Delete your account', '<p>You can delete your Track Me Fit account and all its data at any time.</p>', sectionsHtml(DELETE_SECTIONS) + '\n<p><a href="/privacy.html">Read our privacy policy</a></p>')
}

/** The terms of use (T-168). */
export function termsPage(): string {
  return page('Terms of use', `<p class="muted">Updated on ${escape(TERMS_UPDATED)}.</p>`, sectionsHtml(TERMS_SECTIONS) + '\n<p><a href="/privacy.html">Read our privacy policy</a></p>')
}
