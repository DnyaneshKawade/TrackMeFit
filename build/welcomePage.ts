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
:root { --p: #1f5fad; --ink: #161616; --muted: #595959; --bg: #f6f6f4; --card: #fff; --btn: #161616; --on-btn: #fff; --t1: #dde7f3; --t2: #fdf0d5; --t3: #d9f5f9; --t4: #e2ecfb; }
* { box-sizing: border-box; }
body { margin: 0; font: 16px/1.5 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: var(--ink); background: var(--bg); }
.hero { background: var(--t1); color: var(--ink); margin: 12px; border-radius: 28px; padding: 44px 20px 52px; text-align: center; }
.hero img { width: 72px; height: 72px; border-radius: 20px; background: #fff; padding: 8px; }
.hero h1 { font-size: 36px; margin: 12px 0 4px; letter-spacing: -0.03em; }
.hero .tag { font-size: 20px; font-weight: 600; margin: 0 0 8px; color: var(--p); }
.hero p { max-width: 460px; margin: 0 auto 24px; }
.btn { display: inline-block; background: var(--btn); color: var(--on-btn); font-weight: 700; font-size: 18px; padding: 15px 34px; border-radius: 16px; text-decoration: none; }
main { max-width: 960px; margin: 0 auto; padding: 0 12px 40px; }
.features { list-style: none; padding: 0; margin: 0 0 32px; display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
.features li { background: var(--card); border-radius: 24px; padding: 18px; }
.features li:nth-child(4n+1) { background: var(--t2); }
.features li:nth-child(4n+2) { background: var(--t3); }
.features li:nth-child(4n+3) { background: var(--t4); }
.features h3 { margin: 6px 0 4px; font-size: 18px; letter-spacing: -0.01em; }
.features p { margin: 0; color: var(--muted); }
.ic { font-size: 28px; }
.shots { display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 4px 0 12px; justify-content: safe center; }
.shots img { flex: 0 0 auto; width: 220px; height: auto; border-radius: 24px; scroll-snap-align: center; }
.end { text-align: center; margin: 32px 0 0; }
footer { text-align: center; color: var(--muted); font-size: 14px; padding: 24px 16px; }
footer a { color: var(--muted); }
@media (prefers-color-scheme: dark) {
  :root { --p: #8ab8ff; --ink: #f3f3f3; --muted: #a8a8a8; --bg: #0c0c0c; --card: #1a1a1a; --btn: #f3f3f3; --on-btn: #0c0c0c; --t1: #1a2a40; --t2: #34280f; --t3: #10302f; --t4: #182436; }
  .hero img { background: #f3f3f3; }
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
