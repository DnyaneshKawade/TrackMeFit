// The welcome page (spec T-224b) at /welcome.html: one plain, fast page with
// no scripts, for people who have not installed the app yet.

import { WELCOME } from '../src/welcome/words'
import { escape } from './privacyPage'

export function welcomePage(): string {
  const w = WELCOME
  const features = w.features
    .map((f) => `<li><span class="ic" aria-hidden="true">${f.icon}</span><h3>${escape(f.title)}</h3><p>${escape(f.text)}</p></li>`)
    .join('\n')
  const shots = w.shots.map((s) => `<img src="${s.file}" alt="${escape(s.alt)}" width="270" height="480" loading="lazy">`).join('\n')
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(w.title)}: ${escape(w.tagline)}</title>
<meta name="description" content="${escape(w.intro)}">
<meta property="og:title" content="${escape(w.title)}">
<meta property="og:description" content="${escape(w.tagline)}">
<meta property="og:image" content="/store/feature-graphic.png">
<meta name="theme-color" content="#1f5fad">
<link rel="icon" href="/icon.svg">
<link rel="manifest" href="/manifest.webmanifest">
<style>
:root { --p: #1f5fad; --ink: #14213d; --muted: #55627a; --bg: #f4f6f9; --card: #fff; --line: #e2e7ef; }
* { box-sizing: border-box; }
body { margin: 0; font: 16px/1.5 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: var(--ink); background: var(--bg); }
.hero { background: linear-gradient(160deg, #2b74c9, var(--p) 60%, #17497f); color: #fff; padding: 48px 20px 56px; text-align: center; }
.hero img { width: 72px; height: 72px; border-radius: 18px; background: #fff; padding: 8px; }
.hero h1 { font-size: 34px; margin: 12px 0 4px; letter-spacing: -0.02em; }
.hero .tag { font-size: 20px; font-weight: 600; margin: 0 0 8px; }
.hero p { max-width: 460px; margin: 0 auto 24px; opacity: 0.92; }
.btn { display: inline-block; background: #fff; color: var(--p); font-weight: 700; font-size: 18px; padding: 14px 32px; border-radius: 999px; text-decoration: none; box-shadow: 0 6px 20px rgba(0,0,0,0.18); }
main { max-width: 960px; margin: 0 auto; padding: 0 16px 40px; }
.features { list-style: none; padding: 0; margin: -28px 0 32px; display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
.features li { background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 16px; box-shadow: 0 2px 8px rgba(20,33,61,0.06); }
.features h3 { margin: 6px 0 4px; font-size: 18px; }
.features p { margin: 0; color: var(--muted); }
.ic { font-size: 28px; }
.shots { display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 4px 0 12px; justify-content: safe center; }
.shots img { flex: 0 0 auto; width: 220px; height: auto; border-radius: 20px; scroll-snap-align: center; box-shadow: 0 6px 24px rgba(20,33,61,0.16); }
.end { text-align: center; margin: 32px 0 0; }
.end .btn { background: var(--p); color: #fff; }
footer { text-align: center; color: var(--muted); font-size: 14px; padding: 24px 16px; }
footer a { color: var(--muted); }
@media (prefers-color-scheme: dark) {
  :root { --ink: #e7ecf5; --muted: #a3afc4; --bg: #0f1522; --card: #172032; --line: #24314a; }
}
</style>
</head>
<body>
<header class="hero">
<img src="/icon.svg" alt="" width="72" height="72">
<h1>${escape(w.title)}</h1>
<p class="tag">${escape(w.tagline)}</p>
<p>${escape(w.intro)}</p>
<a class="btn" href="/#start">${escape(w.open)}</a>
</header>
<main>
<ul class="features">
${features}
</ul>
<div class="shots">
${shots}
</div>
<p class="end"><a class="btn" href="/#start">${escape(w.open)}</a></p>
</main>
<footer>${escape(w.footer)} · <a href="/privacy.html">Privacy</a> · <a href="/terms.html">Terms</a></footer>
</body>
</html>
`
}
