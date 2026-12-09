import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.dirname(fileURLToPath(import.meta.url))
const PORT = 4204
const GAME_ID = 'candy-cane-catch'
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff',
}
const MOUNTS = [
  ['/vendor/three/', 'node_modules/three/'],
  ['/fonts/', 'node_modules/@fontsource/'],
  ['/', 'public/'],
]

createServer(async (req, res) => {
  try {
    const url = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    if (url === '/__health') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify({ game: GAME_ID, root }))
      return
    }
    const [prefix, folder] = MOUNTS.find(([p]) => url.startsWith(p))
    const base = path.resolve(root, folder)
    const file = path.join(base, url.slice(prefix.length) || 'index.html')
    if (!file.startsWith(base + path.sep)) throw new Error('outside folder')
    const data = await readFile(file)
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' })
    res.end(data)
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Candy Cane Catch  ->  http://127.0.0.1:${PORT}`))
