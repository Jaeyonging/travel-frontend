// 리디자인 미리보기 서버 — 운영(travel-server:5011)의 dist/ 는 건드리지 않고
// travel-frontend/dist 를 그대로 서빙한다. /api·/img 는 운영 서버로 넘긴다(데이터는 같은 것).
//   PREVIEW_PORT=5012 node scripts/preview-server.mjs
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const PORT = Number(process.env.PREVIEW_PORT || 5012)
const API = { host: '127.0.0.1', port: Number(process.env.API_PORT || 5011) }
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
}

http
  .createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    if (pathname.startsWith('/api/') || pathname === '/img' || pathname.startsWith('/img/')) {
      const upstream = http.request({ ...API, path: req.url, method: req.method, headers: req.headers }, (up) => {
        res.writeHead(up.statusCode || 502, up.headers)
        up.pipe(res)
      })
      upstream.on('error', () => res.writeHead(502).end('upstream error'))
      req.pipe(upstream)
      return
    }
    // 미리보기는 검색에 잡히면 안 된다
    res.setHeader('X-Robots-Tag', 'noindex, nofollow')
    // 디자인 방향 시안 모음 (앱 번들과 무관한 정적 한 장)
    if (pathname === '/options') {
      res.writeHead(200, { 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-cache' })
      return fs.createReadStream(path.join(DIST, '..', 'scripts', 'design-options.html')).pipe(res)
    }
    if (pathname === '/robots.txt') return res.writeHead(200, { 'Content-Type': TYPES['.txt'] }).end('User-agent: *\nDisallow: /\n')
    const file = path.normalize(path.join(DIST, pathname))
    const ok = file.startsWith(DIST) && fs.existsSync(file) && fs.statSync(file).isFile()
    const target = ok ? file : path.join(DIST, 'index.html')
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(target)] || 'application/octet-stream',
      'Cache-Control': target.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache',
    })
    fs.createReadStream(target).pipe(res)
  })
  .listen(PORT, '127.0.0.1', () => console.log(`redesign preview on 127.0.0.1:${PORT} → api ${API.port}`))
