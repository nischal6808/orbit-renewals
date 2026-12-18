// Serve only the built application. No third-party dependencies are needed.
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = fileURLToPath(new URL('./docs/', import.meta.url))
const types = {'.js':'text/javascript', '.html':'text/html', '.json':'application/json',
  '.css':'text/css', '.svg':'image/svg+xml'}
const port = Number(process.env.PORT || 4173)
http.createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
    const file = path.resolve(dir, pathname === '/' ? 'index.html' : pathname.slice(1))
    if (!file.startsWith(dir) || !types[path.extname(file)]) throw Error()
    const content = await readFile(file)
    response.writeHead(200, {'Content-Type':types[path.extname(file)], 'Cache-Control':'no-store'})
    response.end(content)
  } catch {
    response.writeHead(404)
    response.end('File unavailable')
  }
}).listen(port, '127.0.0.1', () => console.log('Orbit at http://127.0.0.1:' + port))

