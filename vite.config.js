import { defineConfig } from 'vite'
import { execSync } from 'node:child_process'
// version shown in Ustawienia: build date + git commit
const sha = (() => { try { return execSync('git rev-parse --short HEAD').toString().trim() } catch { return 'dev' } })()
const BUILD = new Date().toISOString().slice(0, 10) + ' · ' + sha
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import { LEGAL, LEGAL_DATE, DOCS, OWNER, EMAIL } from './src/legal.js'

// public pages of the legal texts (the stores need plain links: privacy policy, health-data policy, support):
// privacy.html, healthdata.html, terms.html, health.html and support.html – both languages, no scripts
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const page = (title, body) => `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>${esc(title)} – Inch Up</title><style>body{font:16px/1.55 -apple-system,system-ui,sans-serif;max-width:720px;margin:0 auto;padding:24px 18px 60px;color:#1c1c1e}h1{font-size:28px}h2{font-size:18px;margin:22px 0 4px}nav a{margin-right:14px}hr{margin:40px 0;border:0;border-top:1px solid #ddd}small{color:#666}@media(prefers-color-scheme:dark){body{background:#000;color:#f2f2f7}hr{border-color:#333}a{color:#9d7bff}}</style></head><body><nav>${DOCS.map(d => `<a href="${d}.html">${esc(LEGAL.pl[d].title)}</a>`).join('')}<a href="support.html">Kontakt / Support</a></nav>${body}</body></html>`
const docHtml = d => ['pl', 'en'].map(l => `<section lang="${l}"><h1>${esc(LEGAL[l][d].title)}</h1><small>${l === 'pl' ? 'Wersja z' : 'Version of'} ${LEGAL_DATE}</small>${LEGAL[l][d].parts.map(([h, t]) => `<h2>${esc(h)}</h2><p>${esc(t)}</p>`).join('')}</section>`).join('<hr>')
const legalPages = () => ({
  name: 'inchup-legal-pages', apply: 'build',
  generateBundle() {
    for (const d of DOCS) this.emitFile({ type: 'asset', fileName: d + '.html', source: page(LEGAL.pl[d].title, docHtml(d)) })
    this.emitFile({ type: 'asset', fileName: 'support.html', source: page('Kontakt / Support', `<h1>Kontakt / Support</h1><p>Inch Up – ${esc(OWNER)}. Pytania, błędy, prywatność, usunięcie danych: <a href="mailto:${EMAIL}">${EMAIL}</a>.</p><hr><p lang="en">Inch Up – ${esc(OWNER)}. Questions, bugs, privacy, data deletion: <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>`) })
  }
})

// Content-Security-Policy (only in the built app – the dev server needs its own websocket): scripts only from the
// app itself, no network except the app's own site (update check), no plugins/frames. Everything stays on the phone
// (owner, Dec 16 2026): a page that tries to send data anywhere else is blocked.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-src 'none'"
].join('; ')
const csp = () => ({
  name: 'inchup-csp', apply: 'build',
  transformIndexHtml: html => html.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="${CSP}">`)
})

export default defineConfig({
  define: { __BUILD__: JSON.stringify(BUILD) },
  base: './',
  build: {
    outDir: 'docs', emptyOutDir: true, // GitHub Pages serves main:/docs
    // Ionic's component files register nothing at import time (components are defined only when a Vue wrapper is used),
    // but the package doesn't say so – without this every Ionic component (date picker, select, range…) lands in the start bundle
    rollupOptions: { treeshake: { moduleSideEffects: id => !/@ionic[\\/]core[\\/]components[\\/]/.test(id) } }
  },
  plugins: [
    vue(),
    csp(),
    legalPages(),
    VitePWA({
      strategies: 'injectManifest', srcDir: 'src', filename: 'sw.js',
      injectRegister: false, // registered by src/updater.js (update screen)
      includeAssets: ['icon-180.png'],
      injectManifest: { globPatterns: ['**/*.{js,css,html,png,svg,woff2}'], maximumFileSizeToCacheInBytes: 5 * 1024 * 1024 },
      manifest: {
        name: 'Inch Up', short_name: 'Inch Up', lang: 'pl',
        display: 'standalone', start_url: './', scope: './',
        background_color: '#f2f2f7', theme_color: '#7346f5',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }
        ]
      }
    })
  ]
})
