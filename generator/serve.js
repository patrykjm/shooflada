import http from 'node:http'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { readFile, realpath } from 'node:fs/promises'
import { resolve, extname, sep, relative } from 'node:path'

const root = await realpath(fileURLToPath(new URL('../', import.meta.url)))
const port = Number(process.env.PORT || 4173)
const local = process.argv.includes('--admin')
const token = local ? randomUUID() : ''
const modelEdit = local ? (await import('../biblioteka/generator/admin.js')).applyEdit : null
const itemEdit = local ? (await import('./admin.js')).applyEdit : null
const hosts = new Set(['127.0.0.1:' + port, 'localhost:' + port])
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.glb': 'model/gltf-binary',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
}
let writing = false

async function edit(req, res, handler) {
  function answer(status, body) {
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    })
    res.end(JSON.stringify(body))
  }
  if (!handler) return answer(404, { error: 'Podgląd bez zapisu.' })
  if (
    req.method !== 'POST' ||
    req.headers.origin !== 'http://' + req.headers.host ||
    req.headers['x-shooflada'] !== token ||
    req.headers['content-type'] !== 'application/json'
  )
    return answer(403, { error: 'Odśwież stronę po ponownym uruchomieniu panelu.' })
  const chunks = []
  let length = 0
  for await (const chunk of req) {
    length += chunk.length
    if (length > 8 * 1024 * 1024) return answer(413, { error: 'Limit żądania to 8 MB.' })
    chunks.push(chunk)
  }
  if (writing) return answer(409, { error: 'Trwa inny zapis. Spróbuj ponownie.' })
  writing = true
  try {
    const result = await handler(JSON.parse(Buffer.concat(chunks).toString('utf8')))
    answer(200, result)
  } catch (error) {
    answer(error.status || 400, { error: error.message.slice(0, 420) })
  } finally {
    writing = false
  }
}

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  if (!hosts.has(req.headers.host)) {
    res.writeHead(403)
    res.end()
    return
  }
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname)
    if (path === '/_local/save') return await edit(req, res, itemEdit)
    if (path === '/biblioteka/_local/save') return await edit(req, res, modelEdit)
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405)
      res.end()
      return
    }
    if (path === '/biblioteka') {
      res.writeHead(308, { location: './biblioteka/' })
      return res.end()
    }
    const name = path.slice(1) + (path.endsWith('/') ? 'index.html' : '')
    if (
      !/^(?:biblioteka\/)?(?:index\.html|catalog\.json|config\.json|(?:js|vendor|models|collection|defaults|docs|schemas)\/[a-zA-Z0-9._\/-]+)$/.test(
        name,
      ) ||
      name.split('/').some((part) => part.startsWith('.'))
    )
      throw Error()
    const file = await realpath(resolve(root, name))
    const type = types[extname(file)]
    if (!type || !file.startsWith(root + sep) || relative(root, file).split(sep).join('/') !== name)
      throw Error()
    let data = await readFile(file)
    if (local && (name === 'index.html' || name === 'biblioteka/index.html')) {
      data = data
        .toString('utf8')
        .replace(
          '</head>',
          '<meta name="shooflada-admin" content="' +
            token +
            '"><link rel="stylesheet" href="./js/local.css"></head>',
        )
    }
    res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' })
    res.end(data)
  } catch {
    if (!res.headersSent) res.writeHead(404)
    res.end('Brak pliku')
  }
})
server.on('error', (error) => {
  console.error(
    error.code === 'EADDRINUSE'
      ? 'Port ' + port + ' jest zajęty. Zatrzymaj poprzedni serwer przez Ctrl+C.'
      : error.message,
  )
  process.exitCode = 1
})
server.listen(port, '127.0.0.1', () => {
  const base = 'http://127.0.0.1:' + port + '/'
  console.log(
    'SHOOFLADA • ' +
      (local ? 'Panel lokalny' : 'Podgląd') +
      ' • ' +
      base +
      ' • ' +
      base +
      'biblioteka/',
  )
})
