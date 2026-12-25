// The welcome page (spec T-224b) at /welcome.html: one plain, fast page with
// no scripts, for people who have not installed the app yet.

import { WELCOME } from '../src/welcome/words'
import { escape } from './privacyPage'

export function welcomePage(): string {
  const w = WELCOME
  const features = w.features
    .map((f) => `<li><span class="ic" aria-hidden="true">${f.icon}</span><h3>${escape(f.title)}</h3><p>${escape(f.text)}</p></li>`)
    .join('\n')
  const shots = w.shots.map((s) => `<img src="${s.file}" alt="${escape(s.alt)}" width="1080" height="1920" loading="lazy">`).join('\n')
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
<meta name="theme-color" content="#f6f6f4" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0c0c0c" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/icon.svg">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="preload" href="/fonts/sora.woff2" as="font" type="font/woff2" crossorigin>
<style>
@font-face { font-family: 'Sora'; src: url(/fonts/sora.woff2) format('woff2'); font-weight: 100 900; font-display: swap; }
@font-face { font-family: 'Inter'; src: url(/fonts/inter.woff2) format('woff2'); font-weight: 100 900; font-display: swap; }
:root { --p: #1f5fad; --ink: #161616; --muted: #595959; --bg: #f6f6f4; --card: #fff; --soft: #efefec; --btn: #161616; --on-btn: #fff; --t1: #dde7f3; --t2: #fdf0d5; --t3: #d9f5f9; --t4: #e2ecfb; --head: 'Sora', system-ui, sans-serif; }
* { box-sizing: border-box; }
body { margin: 0; font: 16px/1.5 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: var(--ink); background: var(--bg); }
h1, h2, h3, .k { font-family: var(--head); }
.wrap { max-width: 960px; margin: 0 auto; padding: 12px 16px 24px; }
.bar { display: flex; align-items: center; gap: 10px; padding: 6px 4px 14px; }
.bar img { width: 40px; height: 40px; border-radius: 12px; }
.bar b { font-family: var(--head); font-size: 20px; letter-spacing: -0.02em; flex: 1; }
.bar .pill { background: var(--btn); color: var(--on-btn); font-weight: 600; font-size: 15px; padding: 10px 18px; border-radius: 999px; text-decoration: none; }
.hero { background: var(--t1); border-radius: 26px; padding: 28px 22px 26px; }
.k { display: block; font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--p); margin: 0 0 8px; }
.hero h1 { font-size: 40px; line-height: 1.05; font-weight: 800; margin: 0 0 12px; letter-spacing: -0.035em; }
.hero p { margin: 0 0 22px; color: var(--muted); max-width: 460px; }
.btn { display: inline-flex; align-items: center; justify-content: center; min-height: 52px; background: var(--btn); color: var(--on-btn); font-weight: 600; font-size: 17px; padding: 0 30px; border-radius: 999px; text-decoration: none; }
.stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 10px 0; }
.stats div { border-radius: 22px; padding: 14px 12px; }
.stats strong { display: block; font-family: var(--head); font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }
.stats span { font-size: 13px; color: var(--muted); }
.s1 { background: var(--t3); } .s2 { background: var(--t2); } .s3 { background: var(--card); }
.features { list-style: none; padding: 0; margin: 0 0 10px; display: grid; gap: 10px; grid-template-columns: 1fr 1fr; }
.features li { background: var(--card); border-radius: 22px; padding: 16px 14px; }
.features li:nth-child(1), .features li:nth-child(4) { background: var(--t4); }
.features li:nth-child(2), .features li:nth-child(5) { background: var(--t2); }
.features li:nth-child(3), .features li:nth-child(6) { background: var(--t3); }
.ic { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 14px; background: var(--card); font-size: 22px; }
.features h3 { margin: 12px 0 4px; font-size: 16px; line-height: 1.25; letter-spacing: -0.01em; }
.features p { margin: 0; font-size: 14px; color: var(--muted); }
h2 { font-size: 22px; letter-spacing: -0.02em; margin: 26px 4px 12px; }
.shots { display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 0 0 8px; justify-content: safe center; }
.shots img { flex: 0 0 auto; width: 200px; height: auto; border-radius: 26px; scroll-snap-align: center; background: var(--card); }
.end { background: var(--btn); color: var(--on-btn); border-radius: 26px; padding: 26px 22px; margin: 18px 0 0; text-align: center; }
.end h2 { margin: 0 0 6px; }
.end p { margin: 0 0 18px; opacity: 0.8; }
.end .btn { background: var(--on-btn); color: var(--btn); }
footer { text-align: center; color: var(--muted); font-size: 14px; padding: 22px 16px 30px; }
footer a { color: var(--muted); }
a:focus-visible { outline: 3px solid var(--p); outline-offset: 3px; }
@media (min-width: 720px) {
  .hero { padding: 48px 40px; }
  .hero h1 { font-size: 56px; }
  .features { grid-template-columns: repeat(3, 1fr); }
}
@media (prefers-color-scheme: dark) {
  :root { --p: #8ab8ff; --ink: #f3f3f3; --muted: #a8a8a8; --bg: #0c0c0c; --card: #1a1a1a; --soft: #242424; --btn: #f3f3f3; --on-btn: #0c0c0c; --t1: #1a2a40; --t2: #34280f; --t3: #10302f; --t4: #182436; }
  .ic { background: rgb(255 255 255 / 0.08); }
}
</style>
</head>
<body>
<div class="wrap">
<nav class="bar" aria-label="Track Me Fit">
<img src="/icon.svg" alt="" width="40" height="40">
<b>${escape(w.title)}</b>
<a class="pill" href="/#start">Sign in</a>
</nav>
<header class="hero">
<span class="k">${escape(w.kicker)}</span>
<h1>${escape(w.tagline)}</h1>
<p>${escape(w.intro)}</p>
<a class="btn" href="/#start">${escape(w.open)}</a>
</header>
<main>
<div class="stats">
${w.stats.map((x, i) => `<div class="s${i + 1}"><strong>${escape(x.big)}</strong><span>${escape(x.small)}</span></div>`).join('\n')}
</div>
<ul class="features">
${features}
</ul>
<h2>${escape(w.shotsTitle)}</h2>
<div class="shots">
${shots}
</div>
<section class="end">
<h2>${escape(w.endTitle)}</h2>
<p>${escape(w.endText)}</p>
<a class="btn" href="/#start">${escape(w.open)}</a>
</section>
</main>
<footer>${escape(w.footer)} · <a href="/privacy.html">Privacy</a> · <a href="/terms.html">Terms</a></footer>
</div>
</body>
</html>
`
}
