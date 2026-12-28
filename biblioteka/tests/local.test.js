import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { readFileSync } from 'node:fs'
import { root, path } from '../generator/validate.js'

async function server(t, admin) {
  const portCheck = createServer()
  portCheck.listen(0, '127.0.0.1')
  await once(portCheck, 'listening')
  const { port } = portCheck.address()
  await new Promise((resolve) => portCheck.close(resolve))
  const child = spawn(process.execPath, ['../generator/serve.js', ...(admin ? ['--admin'] : [])], {
    cwd: root,
    env: { ...process.env, PORT: String(port) },
  })
  t.after(() => child.kill())
  await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(() => {
      throw Error('Nie udało się uruchomić serwera')
    }),
  ])
  return 'http://127.0.0.1:' + port
}
test('Strona publiczna i npm start nie mają obsługi zapisu', async (t) => {
  const base = await server(t, false)
  const page = await (await fetch(base + '/biblioteka/')).text()
  assert.equal(page, readFileSync(path('index.html'), 'utf8'))
  assert.ok(!page.includes('shooflada-admin'))
  assert.equal((await fetch(base + '/biblioteka/_local/save', { method: 'POST' })).status, 404)
})
test('Edycja działa tylko z bieżącego panelu. Błędne dane nie zmieniają katalogu', async (t) => {
  const base = await server(t, true)
  const response = await fetch(base + '/biblioteka/')
  const meta = (await response.text()).match(/name="shooflada-admin" content="([^"]+)"/)
  assert.ok(meta)
  assert.equal(response.headers.get('access-control-allow-origin'), null)
  const original = readFileSync(path('catalog.json'), 'utf8')
  const post = (origin, token) =>
    fetch(base + '/biblioteka/_local/save', {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json', 'x-shooflada': token },
      body: JSON.stringify({ action: 'create', value: { id: 'błędne ID' } }),
    })
  assert.equal((await post(base, '')).status, 403)
  assert.equal((await post('https://example.org', meta[1])).status, 403)
  assert.equal((await post(base, meta[1])).status, 400)
  assert.equal(readFileSync(path('catalog.json'), 'utf8'), original)
})
